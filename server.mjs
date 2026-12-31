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
  google_device_client_id: process.env.GOOGLE_DEVICE_CLIENT_ID,
  google_device_client_secret: process.env.GOOGLE_DEVICE_CLIENT_SECRET,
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
    return {
      clientId: getSetting("google_client_id"),
      deviceConfigured: Boolean(
        getSetting("google_device_client_id") && getSetting("google_device_client_secret"),
      ),
    };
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
  async setGoogleDeviceCredentials() {
    return { ok: false, error: "not_owner" };
  },
  async reportGoogleJwks() {
    return { ok: true };
  },
  async googleSignIn({ credential }) {
    const clientId = getSetting("google_client_id");
    if (!clientId) return fail("not_configured");
    const { claims, error } = await verifyGoogleIdToken(credential, clientId);
    if (!claims) return fail(error ?? "invalid_token");
    return signInWithGoogleClaims(claims);
  },
  async startGoogleDeviceSignIn() {
    const failStart = (error) => ({
      ok: false, error, userCode: null, verificationUrl: null,
      expiresIn: null, interval: null, attemptToken: null,
    });
    const clientId = getSetting("google_device_client_id");
    if (!clientId || !getSetting("google_device_client_secret")) return failStart("not_configured");
    let data;
    try {
      const res = await fetch("https://oauth2.googleapis.com/device/code", {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ client_id: clientId, scope: "openid email profile" }),
        signal: AbortSignal.timeout(10000),
      });
      data = await res.json();
      if (!res.ok || !data.device_code || !data.user_code)
        return failStart(data.error ?? `google_${res.status}`);
    } catch {
      return failStart("google_unreachable");
    }
    const attemptToken = randomBytes(32).toString("hex");
    setSetting(
      `google_device_pending:${sha256Hex(attemptToken)}`,
      JSON.stringify({
        deviceCode: data.device_code,
        expiresAt: Date.now() + (data.expires_in ?? 1800) * 1000,
      }),
    );
    return {
      ok: true,
      error: null,
      userCode: data.user_code,
      verificationUrl: data.verification_url ?? "https://www.google.com/device",
      expiresIn: data.expires_in ?? 1800,
      interval: data.interval ?? 5,
      attemptToken,
    };
  },
  async pollGoogleDeviceSignIn({ attemptToken }) {
    const err = (error) => ({ status: "error", error, sessionToken: null, account: null });
    const clientId = getSetting("google_device_client_id");
    const clientSecret = getSetting("google_device_client_secret");
    if (!clientId || !clientSecret) return err("not_configured");
    const pendingKey = `google_device_pending:${sha256Hex(attemptToken)}`;
    const pendingRaw = getSetting(pendingKey);
    if (!pendingRaw) return err("no_pending");
    let pending;
    try {
      pending = JSON.parse(pendingRaw);
    } catch {
      return err("no_pending");
    }
    if (pending.expiresAt <= Date.now()) return err("expired_token");
    let data;
    try {
      const res = await fetch("https://oauth2.googleapis.com/token", {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          client_id: clientId,
          client_secret: clientSecret,
          device_code: pending.deviceCode,
          grant_type: "urn:ietf:params:oauth:grant-type:device_code",
        }),
        signal: AbortSignal.timeout(10000),
      });
      data = await res.json();
    } catch {
      return { status: "pending", error: null, sessionToken: null, account: null };
    }
    if (data.error === "authorization_pending" || data.error === "slow_down")
      return { status: "pending", error: null, sessionToken: null, account: null };
    if (!data.id_token) return err(data.error ?? "no_id_token");
    const { claims, error } = await verifyGoogleIdToken(data.id_token, clientId);
    if (!claims) return err(error ?? "invalid_token");
    db.prepare("DELETE FROM settings WHERE key = ?").run(pendingKey);
    const result = signInWithGoogleClaims(claims);
    if (!result.ok || !result.account) return err(result.error ?? "failed");
    return { status: "done", error: null, sessionToken: result.sessionToken, account: result.account };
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
