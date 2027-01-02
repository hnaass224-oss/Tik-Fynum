// Tik Fynum standalone server (Render): static client + POST /actions API.
// Data layer: PostgreSQL when DATABASE_URL is set (persistent, e.g. Neon),
// otherwise a local SQLite file (DB_PATH) for local runs. Tables are
// created automatically on first start in both modes.
import { createHash, pbkdf2Sync, randomBytes } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join } from "node:path";
import { DatabaseSync } from "node:sqlite";

const PORT = process.env.PORT || 3000;
const DATABASE_URL = process.env.DATABASE_URL || "";

let pgPool = null;
let sqlite = null;
if (DATABASE_URL) {
  const { default: pg } = await import("pg");
  pgPool = new pg.Pool({
    connectionString: DATABASE_URL,
    ssl: /sslmode=require|neon\.tech/.test(DATABASE_URL)
      ? { rejectUnauthorized: false }
      : undefined,
    max: 5,
  });
} else {
  sqlite = new DatabaseSync(process.env.DB_PATH || "./data.db");
}

/** Runs SQL with ? placeholders on either backend; returns row objects. */
async function query(sql, params = []) {
  if (pgPool) {
    let i = 0;
    const text = sql.replace(/\?/g, () => `$${++i}`);
    const res = await pgPool.query(text, params);
    return res.rows;
  }
  const stmt = sqlite.prepare(sql);
  if (/^\s*(select|insert)/i.test(sql) && /returning/i.test(sql)) return stmt.all(...params);
  if (/^\s*select/i.test(sql)) return stmt.all(...params);
  stmt.run(...params);
  return [];
}
const one = async (sql, params) => (await query(sql, params))[0] ?? null;
const run = (sql, params) => query(sql, params);

async function initDb() {
  const idCol = pgPool ? "SERIAL PRIMARY KEY" : "INTEGER PRIMARY KEY AUTOINCREMENT";
  const tsCol = pgPool ? "DOUBLE PRECISION" : "INTEGER";
  const statements = [
    `CREATE TABLE IF NOT EXISTS accounts (
      id ${idCol}, name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE, salt TEXT NOT NULL, password_hash TEXT NOT NULL,
      google_sub TEXT UNIQUE, created_at ${tsCol} NOT NULL DEFAULT 0)`,
    `CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)`,
    `CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY, email TEXT NOT NULL,
      created_at ${tsCol} NOT NULL DEFAULT 0, expires_at ${tsCol} NOT NULL)`,
    `CREATE TABLE IF NOT EXISTS dashboard_settings (
      email TEXT PRIMARY KEY, data TEXT NOT NULL, updated_at ${tsCol} NOT NULL DEFAULT 0)`,
    `CREATE TABLE IF NOT EXISTS support_messages (
      id ${idCol}, email TEXT, message TEXT NOT NULL,
      created_at ${tsCol} NOT NULL DEFAULT 0)`,
  ];
  for (const sql of statements) await query(sql);
}
await initDb();
console.log(`Tik Fynum data layer: ${pgPool ? "PostgreSQL (DATABASE_URL)" : "local SQLite"}`);

// Google credentials come from environment variables on the host.
const ENV_SETTINGS = {
  google_client_id: process.env.GOOGLE_CLIENT_ID,
};
const getSetting = async (key) =>
  ENV_SETTINGS[key] ??
  (await one("SELECT value FROM settings WHERE key = ?", [key]))?.value ??
  null;
const setSetting = (key, value) =>
  run(
    "INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
    [key, value],
  );

const normalizeEmail = (email) => String(email).trim().toLowerCase();
const sha256Hex = (v) => createHash("sha256").update(v).digest("hex");
const hashPassword = (salt, password) =>
  pbkdf2Sync(password, salt, 100_000, 32, "sha256").toString("hex");
const newSalt = () => randomBytes(16).toString("hex");

async function issueSession(email) {
  const token = randomBytes(32).toString("hex");
  await run(
    "INSERT INTO sessions (token_hash, email, created_at, expires_at) VALUES (?, ?, ?, ?)",
    [sha256Hex(token), normalizeEmail(email), Date.now(), Date.now() + 30 * 24 * 3600 * 1000],
  );
  return token;
}
async function resolveSession(token) {
  if (!token) return null;
  const row = await one("SELECT email, expires_at FROM sessions WHERE token_hash = ?", [
    sha256Hex(token),
  ]);
  if (!row || Number(row.expires_at) <= Date.now()) return null;
  return row.email;
}
const signedIn = async (account) => ({
  ok: true,
  error: null,
  sessionToken: await issueSession(account.email),
  account,
});
const fail = (error) => ({ ok: false, error, sessionToken: null, account: null });

async function verifyGoogleIdToken(token, clientId) {
  try {
    const res = await fetch("https://oauth2.googleapis.com/tokeninfo", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ id_token: token }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return { claims: null, error: "verify_unavailable" };
    const info = await res.json();
    if (info.aud !== clientId) return { claims: null, error: "aud_mismatch" };
    if (info.iss !== "accounts.google.com" && info.iss !== "https://accounts.google.com")
      return { claims: null, error: "bad_issuer" };
    if (!info.sub || !info.email) return { claims: null, error: "missing_claims" };
    if (Number(info.exp) * 1000 <= Date.now()) return { claims: null, error: "expired" };
    if (info.email_verified !== true && info.email_verified !== "true")
      return { claims: null, error: "email_unverified" };
    return { claims: info, error: null };
  } catch {
    return { claims: null, error: "verify_unavailable" };
  }
}

async function signInWithGoogleClaims(claims) {
  const email = normalizeEmail(claims.email);
  const bySub = await one("SELECT * FROM accounts WHERE google_sub = ?", [claims.sub]);
  if (bySub) return signedIn({ id: bySub.id, name: bySub.name, email: bySub.email });
  const byEmail = await one("SELECT * FROM accounts WHERE email = ?", [email]);
  if (byEmail) {
    await run("UPDATE accounts SET google_sub = ? WHERE id = ?", [claims.sub, byEmail.id]);
    return signedIn({ id: byEmail.id, name: byEmail.name, email: byEmail.email });
  }
  const name = (claims.name || "").trim() || email.split("@")[0];
  const inserted = await one(
    "INSERT INTO accounts (name, email, salt, password_hash, google_sub, created_at) VALUES (?, ?, '', '', ?, ?) RETURNING id",
    [name, email, claims.sub, Date.now()],
  );
  return signedIn({ id: inserted.id, name, email });
}

const actions = {
  async signup({ name, email, password }) {
    email = normalizeEmail(email);
    if (await one("SELECT id FROM accounts WHERE email = ?", [email]))
      return fail("email_taken");
    const salt = newSalt();
    const inserted = await one(
      "INSERT INTO accounts (name, email, salt, password_hash, created_at) VALUES (?, ?, ?, ?, ?) RETURNING id",
      [String(name).trim(), email, salt, hashPassword(salt, password), Date.now()],
    );
    return signedIn({ id: inserted.id, name: String(name).trim(), email });
  },
  async login({ email, password }) {
    const row = await one("SELECT * FROM accounts WHERE email = ?", [normalizeEmail(email)]);
    if (!row) return fail("not_found");
    if (hashPassword(row.salt, password) !== row.password_hash) return fail("wrong_password");
    return signedIn({ id: row.id, name: row.name, email: row.email });
  },
  async changePassword({ email, currentPassword, newPassword }) {
    const row = await one("SELECT * FROM accounts WHERE email = ?", [normalizeEmail(email)]);
    if (!row) return fail("not_found");
    if (hashPassword(row.salt, currentPassword) !== row.password_hash)
      return fail("wrong_password");
    const salt = newSalt();
    await run("UPDATE accounts SET salt = ?, password_hash = ? WHERE id = ?", [
      salt,
      hashPassword(salt, newPassword),
      row.id,
    ]);
    return signedIn({ id: row.id, name: row.name, email: row.email });
  },
  async getGoogleConfig() {
    return { clientId: await getSetting("google_client_id") };
  },
  async reportSiteOrigin({ origin }) {
    if (typeof origin === "string" && /^https:\/\/[a-z0-9.-]+(:\d+)?$/i.test(origin.trim()))
      await setSetting("site_origin", origin.trim());
    return { ok: true };
  },
  async getGoogleSetup() {
    return { clientId: await getSetting("google_client_id"), siteOrigin: await getSetting("site_origin") };
  },
  async googleDiagnostics() {
    let jwksReachable = false;
    let jwksStatus = null;
    try {
      const res = await fetch("https://www.googleapis.com/oauth2/v3/certs", {
        signal: AbortSignal.timeout(6000),
      });
      jwksStatus = res.status;
      jwksReachable = res.ok;
    } catch {}
    return {
      clientIdConfigured: Boolean(await getSetting("google_client_id")),
      siteOrigin: await getSetting("site_origin"),
      jwksReachable,
      jwksStatus,
      jwksCached: Boolean(await getSetting("google_jwks")),
      dataLayer: pgPool ? "postgres" : "sqlite",
    };
  },
  // Owner-only setup actions are disabled on the public deployment;
  // Google credentials are provided through environment variables instead.
  async setGoogleClientId() {
    return { ok: false, error: "not_owner" };
  },
  async googleSignIn({ credential }) {
    const clientId = await getSetting("google_client_id");
    if (!clientId) return fail("not_configured");
    const { claims, error } = await verifyGoogleIdToken(credential, clientId);
    if (!claims) return fail(error ?? "invalid_token");
    return signInWithGoogleClaims(claims);
  },
  async reportGoogleJwks() {
    // Token verification here goes through Google's tokeninfo endpoint,
    // so no cached signing keys are needed on the public deployment.
    return { ok: true };
  },
  async googleAccessTokenSignIn({ accessToken }) {
    const clientId = await getSetting("google_client_id");
    if (!clientId) return fail("not_configured");
    try {
      const infoRes = await fetch("https://oauth2.googleapis.com/tokeninfo", {
          method: "POST",
          headers: { "content-type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({ access_token: accessToken }),
          signal: AbortSignal.timeout(8000),
        });
      if (!infoRes.ok) return fail("invalid_token");
      const info = await infoRes.json();
      if ((info.aud ?? info.audience) !== clientId) return fail("aud_mismatch");
      if (info.email_verified !== true && info.email_verified !== "true")
        return fail("email_unverified");
      const userRes = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
        headers: { authorization: `Bearer ${accessToken}` },
        signal: AbortSignal.timeout(8000),
      });
      if (!userRes.ok) return fail("verify_unavailable");
      const user = await userRes.json();
      if (!user.sub || !user.email) return fail("missing_claims");
      if (user.email_verified !== true && user.email_verified !== "true")
        return fail("email_unverified");
      return signInWithGoogleClaims({
        sub: user.sub,
        email: user.email,
        name: user.name,
      });
    } catch {
      return fail("verify_unavailable");
    }
  },
  async getDashboardSettings({ sessionToken }) {
    const email = await resolveSession(sessionToken);
    if (!email) return { data: null, error: "unauthorized" };
    const row = await one("SELECT data FROM dashboard_settings WHERE email = ?", [email]);
    if (!row) return { data: null, error: null };
    try {
      return { data: JSON.parse(row.data), error: null };
    } catch {
      return { data: null, error: null };
    }
  },
  async saveDashboardSettings({ sessionToken, data }) {
    const email = await resolveSession(sessionToken);
    if (!email) return { ok: false, error: "unauthorized" };
    await run(
      "INSERT INTO dashboard_settings (email, data, updated_at) VALUES (?, ?, ?) ON CONFLICT(email) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at",
      [email, JSON.stringify(data), Date.now()],
    );
    return { ok: true, error: null };
  },
  async checkChannels({ sessionToken, tiktokUsername, kickUsername }) {
    const email = await resolveSession(sessionToken);
    if (!email) return { error: "unauthorized", kick: null, tiktok: null };
    const valid = (u) => /^[A-Za-z0-9._-]{1,60}$/.test(u);
    let kick = null;
    const kickUser = String(kickUsername ?? "").replace(/^@/, "");
    if (kickUser) {
      if (!valid(kickUser)) {
        kick = { status: "invalid", username: null, followers: null, live: false, viewers: null, title: null, verified: false, category: null, startedAt: null };
      } else {
        try {
          const res = await fetch(`https://kick.com/api/v2/channels/${encodeURIComponent(kickUser)}`, {
            headers: { "user-agent": "Mozilla/5.0" },
            signal: AbortSignal.timeout(10000),
          });
          if (res.status === 404) {
            kick = { status: "not_found", username: null, followers: null, live: false, viewers: null, title: null, verified: false, category: null, startedAt: null };
          } else if (!res.ok) {
            kick = { status: "error", username: null, followers: null, live: false, viewers: null, title: null, verified: false, category: null, startedAt: null };
          } else {
            const d = await res.json();
            const followersRaw = [d.followers_count, d.followersCount, d.followers, d.user?.followers_count]
              .find((v) => v !== undefined && v !== null && v !== "");
            const followersNum = followersRaw === undefined ? NaN : Number(followersRaw);
            kick = {
              status: "ok",
              username: d.user?.username ?? kickUser,
              followers: Number.isFinite(followersNum) ? followersNum : null,
              live: Boolean(d.livestream?.is_live),
              viewers: typeof d.livestream?.viewer_count === "number" ? d.livestream.viewer_count : null,
              title: d.livestream?.session_title ?? null,
              verified: Boolean(d.verified),
              category: d.livestream?.categories?.[0]?.name ?? d.recent_categories?.[0]?.name ?? null,
              startedAt: d.livestream?.created_at ?? null,
            };
          }
        } catch {
          kick = { status: "error", username: null, followers: null, live: false, viewers: null, title: null, verified: false, category: null, startedAt: null };
        }
      }
    }
    let tiktok = null;
    const ttUser = String(tiktokUsername ?? "").replace(/^@/, "");
    if (ttUser) {
      if (!valid(ttUser)) {
        tiktok = { status: "invalid", authorName: null };
      } else {
        try {
          const res = await fetch(`https://www.tiktok.com/oembed?url=${encodeURIComponent(`https://www.tiktok.com/@${ttUser}`)}`, {
            headers: { "user-agent": "Mozilla/5.0" },
            signal: AbortSignal.timeout(10000),
          });
          if (!res.ok) {
            try {
              const page = await fetch(`https://www.tiktok.com/@${ttUser}`, {
                headers: { "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36" },
                signal: AbortSignal.timeout(10000),
              });
              const html = await page.text();
              const code = html.match(/"statusCode":(\d+)/)?.[1];
              const uid = html.match(/"uniqueId":"([^"]+)"/)?.[1];
              if (code === "0" && uid?.toLowerCase() === ttUser.toLowerCase()) {
                tiktok = { status: "ok", authorName: ttUser };
              } else if (code === "10221") {
                tiktok = { status: "not_found", authorName: null };
              } else {
                tiktok = { status: "error", authorName: null };
              }
            } catch {
              tiktok = { status: "error", authorName: null };
            }
          } else {
            const d = await res.json();
            tiktok = { status: "ok", authorName: d.author_name ?? ttUser };
          }
        } catch {
          tiktok = { status: "error", authorName: null };
        }
      }
    }
    return { error: null, kick, tiktok };
  },
  async youtubeInfo({ sessionToken, videoId }) {
    const email = await resolveSession(sessionToken);
    if (!email) return { error: "unauthorized", title: null, author: null };
    if (!/^[A-Za-z0-9_-]{6,20}$/.test(String(videoId ?? ""))) return { error: "invalid", title: null, author: null };
    try {
      const res = await fetch(
        `https://www.youtube.com/oembed?url=${encodeURIComponent(`https://www.youtube.com/watch?v=${videoId}`)}&format=json`,
        { headers: { "user-agent": "Mozilla/5.0" }, signal: AbortSignal.timeout(10000) },
      );
      if (!res.ok) return { error: "not_found", title: null, author: null };
      const d = await res.json();
      return { error: null, title: d.title ?? null, author: d.author_name ?? null };
    } catch {
      return { error: "fetch_failed", title: null, author: null };
    }
  },
  async youtubeSearch({ sessionToken, query }) {
    const email = await resolveSession(sessionToken);
    if (!email) return { error: "unauthorized", results: [] };
    const q = String(query ?? "").trim().slice(0, 120);
    if (!q) return { error: "invalid", results: [] };
    try {
      const res = await fetch(
        `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`,
        { headers: { "user-agent": "Mozilla/5.0", "accept-language": "ar,en" }, signal: AbortSignal.timeout(12000) },
      );
      if (!res.ok) return { error: "fetch_failed", results: [] };
      const html = await res.text();
      const seen = new Set();
      const results = [];
      const re = /"videoRenderer":\{"videoId":"([A-Za-z0-9_-]{11})"[\s\S]{0,1200}?"title":\{"runs":\[\{"text":"((?:[^"\\]|\\.)*)"/g;
      let m;
      while ((m = re.exec(html)) !== null && results.length < 8) {
        if (seen.has(m[1])) continue;
        seen.add(m[1]);
        let title = m[2];
        try { title = JSON.parse(`"${title}"`); } catch { /* keep raw */ }
        results.push({ videoId: m[1], title: title.slice(0, 140) });
      }
      return { error: results.length ? null : "no_results", results };
    } catch {
      return { error: "fetch_failed", results: [] };
    }
  },
  async getOverlayToken({ sessionToken }) {
    const email = await resolveSession(sessionToken);
    if (!email) return { token: null, error: "unauthorized" };
    const key = `overlay_token:${email}`;
    const existing = await getSetting(key);
    if (existing) return { token: existing, error: null };
    const token = randomBytes(16).toString("hex");
    await setSetting(key, token);
    return { token, error: null };
  },
  async getOverlayState({ token }) {
    const rows = await query("SELECT key, value FROM settings WHERE key LIKE 'overlay_token:%'");
    const owner = rows.find((r) => r.value === token);
    if (!owner) return { error: "not_found", state: null };
    const email = owner.key.slice("overlay_token:".length);
    const row = await one("SELECT data FROM dashboard_settings WHERE email = ?", [email]);
    let data = null;
    if (row) {
      try { data = JSON.parse(row.data); } catch { data = null; }
    }
    let kickLive = null;
    const kickUser = String(data?.kickUsername ?? "").replace(/^@/, "");
    if (/^[A-Za-z0-9._-]{1,60}$/.test(kickUser)) {
      try {
        const res = await fetch(`https://kick.com/api/v2/channels/${encodeURIComponent(kickUser)}`, {
          headers: { "user-agent": "Mozilla/5.0" },
          signal: AbortSignal.timeout(8000),
        });
        if (res.ok) {
          const d = await res.json();
          const followersNum = Number(d.followers_count);
          kickLive = {
            live: Boolean(d.livestream?.is_live),
            viewers: typeof d.livestream?.viewer_count === "number" ? d.livestream.viewer_count : null,
            title: d.livestream?.session_title ?? null,
            followers: Number.isFinite(followersNum) ? followersNum : null,
            username: d.user?.username ?? kickUser,
            category: d.livestream?.categories?.[0]?.name ?? d.recent_categories?.[0]?.name ?? null,
            verified: Boolean(d.verified),
          };
        }
      } catch { kickLive = null; }
    }
    return {
      error: null,
      state: {
        kickLive,
        social: data?.social ?? null,
        displayName: data?.bio?.displayName ?? "",
        tiktokUsername: data?.tiktokUsername ?? "",
        kickUsername: data?.kickUsername ?? "",
        alerts: { enabled: data?.alerts?.enabled ?? true, style: data?.alerts?.style ?? "neon", template: data?.alerts?.template ?? null },
        overlays: {
          chat: data?.overlays?.chat ?? true,
          goals: data?.overlays?.goals ?? true,
          followers: data?.overlays?.followers ?? false,
          accent: data?.overlays?.accent ?? "lime",
          design: data?.overlays?.design ?? null,
          color: data?.overlays?.color ?? null,
          size: data?.overlays?.size ?? 100,
          position: data?.overlays?.position ?? "bottom",
        },
        goalList: data?.goalList ?? [],
        goal: {
          title: data?.goal?.title ?? "",
          target: data?.goal?.target ?? 100,
          current: data?.goal?.current ?? 0,
        },
        events: Array.isArray(data?.events) ? data.events.map((e) => ({ label: String(e.label ?? ""), at: Number(e.at ?? 0) })) : [],
        overlaySettings: Object.fromEntries(Object.entries(data?.toolTexts ?? {}).filter(([k]) => k.startsWith("ovset:"))),
        sectionSettings: Object.fromEntries(Object.entries(data?.toolTexts ?? {}).filter(([k]) => k.startsWith("sec:"))),
      },
    };
  },
  async renewOverlayToken({ sessionToken }) {
    const email = await resolveSession(sessionToken);
    if (!email) return { token: null, error: "unauthorized" };
    const token = randomBytes(16).toString("hex");
    await setSetting(`overlay_token:${email}`, token);
    return { token, error: null };
  },
  async updateAccountName({ sessionToken, name }) {
    const email = await resolveSession(sessionToken);
    if (!email) return { ok: false, error: "unauthorized", name: "" };
    const clean = String(name ?? "").trim().slice(0, 80);
    if (!clean) return { ok: false, error: "invalid_name", name: "" };
    await run("UPDATE accounts SET name = ? WHERE email = ?", [clean, email]);
    return { ok: true, error: null, name: clean };
  },
  async platformStats({ sessionToken }) {
    const email = await resolveSession(sessionToken);
    if (!email) return { error: "unauthorized", accounts: 0, dashboards: 0, supportMessages: 0, dailySignups: [], recent: [], creators: [], signupsToday: 0, eventsLastHour: 0, googleAccounts: 0, localAccounts: 0, recentEvents: [] };
    const accountRows = await query("SELECT name, email, google_sub, created_at FROM accounts");
    const dashboardRows = await query("SELECT email, data FROM dashboard_settings");
    const supportRows = await query("SELECT email, created_at FROM support_messages");
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const key = new Date(Date.now() - i * 86400000).toISOString().slice(0, 10);
      days.push({ day: key, count: accountRows.filter((a) => new Date(Number(a.created_at)).toISOString().slice(0, 10) === key).length });
    }
    const mask = (name) => (name.length > 2 ? name.slice(0, 2) + "\u2022\u2022\u2022" : name);
    const recent = [...accountRows]
      .sort((a, b) => Number(b.created_at) - Number(a.created_at))
      .slice(0, 6)
      .map((a) => ({ name: mask(a.name), at: Number(a.created_at) }));
    const now = Date.now();
    const todayKey = new Date(now).toISOString().slice(0, 10);
    const recentEvents = [
      ...accountRows.map((a) => ({ kind: "signup", name: mask(a.name), at: Number(a.created_at) })),
      ...supportRows.map((s) => ({ kind: "support", name: s.email ? mask(String(s.email).split("@")[0] ?? "") : "\u2022\u2022\u2022", at: Number(s.created_at) })),
    ].sort((a, b) => b.at - a.at).slice(0, 6);
    const dashByEmail = new Map(dashboardRows.map((d) => [d.email, d.data]));
    const creators = accountRows
      .map((a) => {
        let tiktok = "", kick = "", events = 0, visible = true;
        try {
          const d = JSON.parse(dashByEmail.get(a.email) ?? "{}");
          tiktok = d.tiktokUsername ?? "";
          kick = d.kickUsername ?? "";
          events = Array.isArray(d.events) ? d.events.length : 0;
          const c = d.toolTexts?.["sec:creators"];
          if (c) visible = JSON.parse(c).visible !== false;
        } catch { /* keep defaults */ }
        return { name: a.name, at: Number(a.created_at), tiktok, kick, events, isMe: a.email === email, visible };
      })
      .filter((c) => c.visible || c.isMe)
      .map(({ visible, ...c }) => c);
    return {
      error: null,
      creators,
      accounts: accountRows.length,
      dashboards: dashboardRows.length,
      supportMessages: supportRows.length,
      dailySignups: days,
      recent,
      signupsToday: accountRows.filter((a) => new Date(Number(a.created_at)).toISOString().slice(0, 10) === todayKey).length,
      eventsLastHour:
        accountRows.filter((a) => now - Number(a.created_at) < 3600000).length +
        supportRows.filter((s) => now - Number(s.created_at) < 3600000).length,
      googleAccounts: accountRows.filter((a) => a.google_sub).length,
      localAccounts: accountRows.filter((a) => !a.google_sub).length,
      recentEvents,
    };
  },
  async platformActivity({ sessionToken }) {
    const email = await resolveSession(sessionToken);
    if (!email) return { error: "unauthorized", accounts: 0, kickLinked: 0, signupsToday: 0, eventsLastHour: 0, dailySignups: [] };
    const accountRows = await query("SELECT created_at FROM accounts");
    const dashboardRows = await query("SELECT data FROM dashboard_settings");
    const supportRows = await query("SELECT created_at FROM support_messages");
    const now = Date.now();
    const ts = (v) => (typeof v === "number" ? v : new Date(v).getTime());
    const dayKey = (t) => new Date(t).toISOString().slice(0, 10);
    const dailySignups = [];
    for (let i = 6; i >= 0; i--) {
      const key = dayKey(now - i * 24 * 60 * 60 * 1000);
      dailySignups.push({ day: key, count: accountRows.filter((a) => dayKey(ts(a.created_at)) === key).length });
    }
    let kickLinked = 0;
    for (const row of dashboardRows) {
      try {
        const d = JSON.parse(row.data);
        if (String(d.kickUsername ?? "").trim()) kickLinked++;
      } catch { /* ignore malformed settings */ }
    }
    return {
      error: null,
      accounts: accountRows.length,
      kickLinked,
      signupsToday: accountRows.filter((a) => dayKey(ts(a.created_at)) === dayKey(now)).length,
      eventsLastHour:
        accountRows.filter((a) => now - ts(a.created_at) < 3600000).length +
        supportRows.filter((r) => now - ts(r.created_at) < 3600000).length,
      dailySignups,
    };
  },
  async sendSupportMessage({ email, message }) {
    await run(
      "INSERT INTO support_messages (email, message, created_at) VALUES (?, ?, ?)",
      [email ? normalizeEmail(email) : null, String(message).trim(), Date.now()],
    );
    return { ok: true };
  },
};

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".jpg": "image/jpeg",
  ".png": "image/png",
  ".svg": "image/svg+xml",
};

createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");
  if (req.method === "POST" && url.pathname === "/actions") {
    let body = "";
    for await (const chunk of req) body += chunk;
    try {
      const { action, args } = JSON.parse(body);
      const handler = actions[action];
      if (!handler) throw new Error("unknown action");
      const result = await handler(args ?? {});
      res.writeHead(200, { "content-type": "application/json" });
      res.end(JSON.stringify(result));
    } catch (e) {
      res.writeHead(400, { "content-type": "application/json" });
      res.end(JSON.stringify({ error: String(e?.message ?? e) }));
    }
    return;
  }
  const path = url.pathname === "/" ? "/index.html" : url.pathname;
  const file = join(process.cwd(), "dist", path);
  if (existsSync(file)) {
    res.writeHead(200, { "content-type": MIME[extname(file)] ?? "application/octet-stream" });
    res.end(readFileSync(file));
    return;
  }
  const index = join(process.cwd(), "dist", "index.html");
  if (existsSync(index)) {
    res.writeHead(200, { "content-type": MIME[".html"] });
    res.end(readFileSync(index));
    return;
  }
  res.writeHead(404);
  res.end("not found");
}).listen(PORT, () => console.log(`Tik Fynum listening on ${PORT}`));
