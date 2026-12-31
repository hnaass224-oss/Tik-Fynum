// Tik Fynum standalone server (Render): static client + POST /actions API.
// Data lives in a local SQLite file (DB_PATH). On Render's free plan the
// filesystem is ephemeral, so accounts/settings reset on redeploy/restart
// unless a persistent disk or external database is attached.
import { createHash, pbkdf2Sync, randomBytes } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join } from "node:path";
import { DatabaseSync } from "node:sqlite";

const PORT = process.env.PORT || 3000;
const db = new DatabaseSync(process.env.DB_PATH || "./data.db");
db.exec(`
CREATE TABLE IF NOT EXISTS accounts (
  id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE, salt TEXT NOT NULL, password_hash TEXT NOT NULL,
  google_sub TEXT UNIQUE, created_at INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY, email TEXT NOT NULL,
  created_at INTEGER NOT NULL DEFAULT 0, expires_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS dashboard_settings (
  email TEXT PRIMARY KEY, data TEXT NOT NULL, updated_at INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS support_messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT, message TEXT NOT NULL,
  created_at INTEGER NOT NULL DEFAULT 0);
`);

// Google credentials come from environment variables on the host.
const ENV_SETTINGS = {
  google_client_id: process.env.GOOGLE_CLIENT_ID,
};
const getSetting = (key) =>
  ENV_SETTINGS[key] ??
  db.prepare("SELECT value FROM settings WHERE key = ?").get(key)?.value ??
  null;
const setSetting = (key, value) =>
  db
    .prepare(
      "INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
    )
    .run(key, value);

const normalizeEmail = (email) => String(email).trim().toLowerCase();
const sha256Hex = (v) => createHash("sha256").update(v).digest("hex");
const hashPassword = (salt, password) =>
  pbkdf2Sync(password, salt, 100_000, 32, "sha256").toString("hex");
const newSalt = () => randomBytes(16).toString("hex");

function issueSession(email) {
  const token = randomBytes(32).toString("hex");
  db.prepare(
    "INSERT INTO sessions (token_hash, email, created_at, expires_at) VALUES (?, ?, ?, ?)",
  ).run(sha256Hex(token), normalizeEmail(email), Date.now(), Date.now() + 30 * 24 * 3600 * 1000);
  return token;
}
function resolveSession(token) {
  if (!token) return null;
  const row = db
    .prepare("SELECT email, expires_at FROM sessions WHERE token_hash = ?")
    .get(sha256Hex(token));
  if (!row || row.expires_at <= Date.now()) return null;
  return row.email;
}
const signedIn = (account) => ({
  ok: true,
  error: null,
  sessionToken: issueSession(account.email),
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

function signInWithGoogleClaims(claims) {
  const email = normalizeEmail(claims.email);
  const bySub = db.prepare("SELECT * FROM accounts WHERE google_sub = ?").get(claims.sub);
  if (bySub) return signedIn({ id: bySub.id, name: bySub.name, email: bySub.email });
  const byEmail = db.prepare("SELECT * FROM accounts WHERE email = ?").get(email);
  if (byEmail) {
    db.prepare("UPDATE accounts SET google_sub = ? WHERE id = ?").run(claims.sub, byEmail.id);
    return signedIn({ id: byEmail.id, name: byEmail.name, email: byEmail.email });
  }
  const name = (claims.name || "").trim() || email.split("@")[0];
  const info = db
    .prepare(
      "INSERT INTO accounts (name, email, salt, password_hash, google_sub, created_at) VALUES (?, ?, '', '', ?, ?)",
    )
    .run(name, email, claims.sub, Date.now());
  return signedIn({ id: Number(info.lastInsertRowid), name, email });
}

const actions = {
  async signup({ name, email, password }) {
    email = normalizeEmail(email);
    if (db.prepare("SELECT id FROM accounts WHERE email = ?").get(email))
      return fail("email_taken");
    const salt = newSalt();
    const info = db
      .prepare(
        "INSERT INTO accounts (name, email, salt, password_hash, created_at) VALUES (?, ?, ?, ?, ?)",
      )
      .run(String(name).trim(), email, salt, hashPassword(salt, password), Date.now());
    return signedIn({ id: Number(info.lastInsertRowid), name: String(name).trim(), email });
  },
  async login({ email, password }) {
    const row = db
      .prepare("SELECT * FROM accounts WHERE email = ?")
      .get(normalizeEmail(email));
    if (!row) return fail("not_found");
    if (hashPassword(row.salt, password) !== row.password_hash) return fail("wrong_password");
    return signedIn({ id: row.id, name: row.name, email: row.email });
  },
  async changePassword({ email, currentPassword, newPassword }) {
    const row = db
      .prepare("SELECT * FROM accounts WHERE email = ?")
      .get(normalizeEmail(email));
    if (!row) return fail("not_found");
    if (hashPassword(row.salt, currentPassword) !== row.password_hash)
      return fail("wrong_password");
    const salt = newSalt();
    db.prepare("UPDATE accounts SET salt = ?, password_hash = ? WHERE id = ?").run(
      salt,
      hashPassword(salt, newPassword),
      row.id,
    );
    return signedIn({ id: row.id, name: row.name, email: row.email });
  },
  async getGoogleConfig() {
    return { clientId: getSetting("google_client_id") };
  },
  async reportSiteOrigin({ origin }) {
    if (typeof origin === "string" && /^https:\/\/[a-z0-9.-]+(:\d+)?$/i.test(origin.trim()))
      setSetting("site_origin", origin.trim());
    return { ok: true };
  },
  async getGoogleSetup() {
    return { clientId: getSetting("google_client_id"), siteOrigin: getSetting("site_origin") };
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
      clientIdConfigured: Boolean(getSetting("google_client_id")),
      siteOrigin: getSetting("site_origin"),
      jwksReachable,
      jwksStatus,
      jwksCached: Boolean(getSetting("google_jwks")),
    };
  },
  // Owner-only setup actions are disabled on the public deployment;
  // Google credentials are provided through environment variables instead.
  async setGoogleClientId() {
    return { ok: false, error: "not_owner" };
  },
  async getDashboardSettings({ sessionToken }) {
    const email = resolveSession(sessionToken);
    if (!email) return { data: null, error: "unauthorized" };
    const row = db
      .prepare("SELECT data FROM dashboard_settings WHERE email = ?")
      .get(email);
    if (!row) return { data: null, error: null };
    try {
      return { data: JSON.parse(row.data), error: null };
    } catch {
      return { data: null, error: null };
    }
  },
  async saveDashboardSettings({ sessionToken, data }) {
    const email = resolveSession(sessionToken);
    if (!email) return { ok: false, error: "unauthorized" };
    db.prepare(
      "INSERT INTO dashboard_settings (email, data, updated_at) VALUES (?, ?, ?) ON CONFLICT(email) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at",
    ).run(email, JSON.stringify(data), Date.now());
    return { ok: true, error: null };
  },
  async checkChannels({ sessionToken, tiktokUsername, kickUsername }) {
    const email = resolveSession(sessionToken);
    if (!email) return { error: "unauthorized", kick: null, tiktok: null };
    const valid = (u) => /^[A-Za-z0-9._-]{1,60}$/.test(u);
    let kick = null;
    const kickUser = String(kickUsername ?? "").replace(/^@/, "");
    if (kickUser) {
      if (!valid(kickUser)) {
        kick = { status: "invalid", username: null, followers: null, live: false, viewers: null, title: null };
      } else {
        try {
          const res = await fetch(`https://kick.com/api/v2/channels/${encodeURIComponent(kickUser)}`, {
            headers: { "user-agent": "Mozilla/5.0" },
            signal: AbortSignal.timeout(10000),
          });
          if (res.status === 404) {
            kick = { status: "not_found", username: null, followers: null, live: false, viewers: null, title: null };
          } else if (!res.ok) {
            kick = { status: "error", username: null, followers: null, live: false, viewers: null, title: null };
          } else {
            const d = await res.json();
            kick = {
              status: "ok",
              username: d.user?.username ?? kickUser,
              followers: [d.followers_count, d.followersCount, d.followers, d.user?.followers_count].find((v) => typeof v === "number") ?? null,
              live: Boolean(d.livestream?.is_live),
              viewers: typeof d.livestream?.viewer_count === "number" ? d.livestream.viewer_count : null,
              title: d.livestream?.session_title ?? null,
            };
          }
        } catch {
          kick = { status: "error", username: null, followers: null, live: false, viewers: null, title: null };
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
            tiktok = { status: res.status === 404 ? "not_found" : "error", authorName: null };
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
  async getOverlayToken({ sessionToken }) {
    const email = resolveSession(sessionToken);
    if (!email) return { token: null, error: "unauthorized" };
    const key = `overlay_token:${email}`;
    const existing = getSetting(key);
    if (existing) return { token: existing, error: null };
    const token = randomBytes(16).toString("hex");
    setSetting(key, token);
    return { token, error: null };
  },
  async getOverlayState({ token }) {
    const rows = db.prepare("SELECT key, value FROM settings WHERE key LIKE 'overlay_token:%'").all();
    const owner = rows.find((r) => r.value === token);
    if (!owner) return { error: "not_found", state: null };
    const email = owner.key.slice("overlay_token:".length);
    const row = db.prepare("SELECT data FROM dashboard_settings WHERE email = ?").get(email);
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
          kickLive = {
            live: Boolean(d.livestream?.is_live),
            viewers: typeof d.livestream?.viewer_count === "number" ? d.livestream.viewer_count : null,
          };
        }
      } catch { kickLive = null; }
    }
    return {
      error: null,
      state: {
        kickLive,
        displayName: data?.bio?.displayName ?? "",
        tiktokUsername: data?.tiktokUsername ?? "",
        kickUsername: data?.kickUsername ?? "",
        alerts: { enabled: data?.alerts?.enabled ?? true, style: data?.alerts?.style ?? "neon" },
        overlays: {
          chat: data?.overlays?.chat ?? true,
          goals: data?.overlays?.goals ?? true,
          followers: data?.overlays?.followers ?? false,
          accent: data?.overlays?.accent ?? "lime",
        },
        goal: {
          title: data?.goal?.title ?? "",
          target: data?.goal?.target ?? 100,
          current: data?.goal?.current ?? 0,
        },
      },
    };
  },
  async sendSupportMessage({ email, message }) {
    db.prepare(
      "INSERT INTO support_messages (email, message, created_at) VALUES (?, ?, ?)",
    ).run(email ? normalizeEmail(email) : null, String(message).trim(), Date.now());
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
