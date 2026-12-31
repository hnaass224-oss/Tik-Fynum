import { defineAction, z, type ActionsModule, type Ctx } from "@hatch/space-sdk";
import { eq } from "drizzle-orm";
import * as schema from "./schema";

const accountResponse = z.object({
  ok: z.boolean(),
  error: z.string().nullable(),
  sessionToken: z.string().nullable(),
  account: z
    .object({ id: z.number(), name: z.string(), email: z.string() })
    .nullable(),
});

const dashboardDataSchema = z.object({
  tiktokUsername: z.string().trim().max(60),
  kickUsername: z.string().trim().max(60),
  alerts: z.object({
    enabled: z.boolean(),
    style: z.enum(["neon", "minimal", "gold"]),
    sound: z.boolean(),
    volume: z.number().int().min(0).max(100),
  }),
  overlays: z.object({
    chat: z.boolean(),
    goals: z.boolean(),
    followers: z.boolean(),
    accent: z.enum(["lime", "cyan", "violet", "pink"]),
  }),
  goal: z.object({
    title: z.string().trim().max(80),
    target: z.number().int().min(1).max(1000000),
    current: z.number().int().min(0).max(1000000),
  }),
  commentator: z.object({
    enabled: z.boolean(),
    voice: z.enum(["energetic", "calm", "funny"]),
    frequency: z.number().int().min(1).max(10),
  }),
  actions: z
    .object({
      giftSound: z.boolean(),
      followThanks: z.boolean(),
      likeMilestone: z.boolean(),
    })
    .optional(),
  tts: z
    .object({
      rate: z.number().min(0.5).max(2),
      pitch: z.number().min(0).max(2),
    })
    .optional(),
  chat: z
    .object({
      fontSize: z.number().int().min(12).max(28),
      showNames: z.boolean(),
    })
    .optional(),
  streamlabsUsername: z.string().trim().max(60).optional(),
  events: z
    .array(
      z.object({
        id: z.string().max(40),
        label: z.string().trim().min(1).max(120),
        at: z.number(),
      }),
    )
    .max(20)
    .optional(),
  tools: z
    .record(z.string().max(60), z.boolean())
    .refine((v) => Object.keys(v).length <= 80)
    .optional(),
  toolTexts: z
    .record(z.string().max(60), z.string().max(300))
    .refine((v) => Object.keys(v).length <= 40)
    .optional(),
  bio: z.object({
    username: z.string().trim().max(40),
    displayName: z.string().trim().max(60),
    bio: z.string().trim().max(200),
    links: z
      .array(
        z.object({
          title: z.string().trim().min(1).max(60),
          url: z.string().trim().max(300),
        }),
      )
      .max(8),
  }),
});

async function hashPassword(salt: string, password: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: new TextEncoder().encode(salt),
      iterations: 100_000,
      hash: "SHA-256",
    },
    key,
    256,
  );
  return [...new Uint8Array(bits)]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function newSalt(): string {
  return [...crypto.getRandomValues(new Uint8Array(16))]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

const normalizeEmail = (email: string) => email.trim().toLowerCase();

const GOOGLE_CLIENT_ID_KEY = "google_client_id";
const SITE_ORIGIN_KEY = "site_origin";
const GOOGLE_JWKS_KEY = "google_jwks";
const GOOGLE_DEVICE_CLIENT_ID_KEY = "google_device_client_id";
const GOOGLE_DEVICE_CLIENT_SECRET_KEY = "google_device_client_secret";
const GOOGLE_DEVICE_PENDING_KEY = "google_device_pending";
const CLIENT_ID_PATTERN = /^[\w-]+\.apps\.googleusercontent\.com$/;
const ORIGIN_PATTERN = /^(https:\/\/[a-z0-9.-]+(:\d+)?|http:\/\/localhost(:\d+)?)$/i;

/** Owner, or the owner's own Muse acting on their behalf. */
function isOwnerOrOwnersAgent(ctx: Ctx): boolean {
  const viewer = ctx.viewer as unknown as
    | { isOwner?: boolean; onBehalfOf?: unknown }
    | undefined;
  return Boolean(viewer?.isOwner || viewer?.onBehalfOf);
}

type GoogleClaims = {
  iss: string;
  aud: string;
  sub: string;
  email: string;
  email_verified?: boolean | string;
  name?: string;
  exp: number;
};

function base64UrlToBytes(value: string): Uint8Array {
  const padded = value.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(value.length / 4) * 4, "=");
  return Uint8Array.from(atob(padded), (c) => c.charCodeAt(0));
}

type VerifyResult =
  | { claims: GoogleClaims; error: null }
  | { claims: null; error: string };

function checkClaims(claims: GoogleClaims, clientId: string): string | null {
  if (claims.aud !== clientId) return "aud_mismatch";
  if (claims.iss !== "accounts.google.com" && claims.iss !== "https://accounts.google.com")
    return "bad_issuer";
  if (!claims.sub || !claims.email) return "missing_claims";
  if (claims.exp * 1000 <= Date.now()) return "expired";
  if (claims.email_verified !== true && claims.email_verified !== "true")
    return "email_unverified";
  return null;
}

/**
 * Verifies a Google ID token. Primary path: RS256 signature against
 * Google's JWKS. If the JWKS cannot be fetched from this runtime, falls
 * back to Google's tokeninfo endpoint (Google validates the signature
 * itself there). Every failure carries a reason code so the UI — and
 * anyone debugging a report — can see exactly which check failed,
 * instead of one generic "sign-in failed".
 */
async function verifyGoogleIdToken(
  token: string,
  clientId: string,
  storedJwks: string | null,
): Promise<VerifyResult> {
  const parts = token.split(".");
  if (parts.length !== 3) return { claims: null, error: "malformed_token" };
  const [headerPart, payloadPart, signaturePart] = parts as [string, string, string];
  let header: { alg?: string; kid?: string };
  let claims: GoogleClaims;
  try {
    header = JSON.parse(new TextDecoder().decode(base64UrlToBytes(headerPart))) as {
      alg?: string;
      kid?: string;
    };
    claims = JSON.parse(new TextDecoder().decode(base64UrlToBytes(payloadPart))) as GoogleClaims;
  } catch {
    return { claims: null, error: "malformed_token" };
  }
  if (header.alg !== "RS256" || !header.kid) return { claims: null, error: "bad_header" };
  const claimError = checkClaims(claims, clientId);
  if (claimError) return { claims: null, error: claimError };

  // Signing keys, in order: fetched live from Google; else the copy the
  // owner's browser last reported (reportGoogleJwks) — this runtime's
  // direct fetch to Google can hang or be refused, which previously left
  // verification with no keys at all. The stored copy only ever comes
  // from the owner, fetched over HTTPS from Google in their browser.
  type Jwk = Record<string, unknown> & { kid?: string };
  let keys: Jwk[] | null = null;
  try {
    const jwksRes = await fetch("https://www.googleapis.com/oauth2/v3/certs", {
      signal: AbortSignal.timeout(6000),
    });
    if (!jwksRes.ok) throw new Error(`jwks_${jwksRes.status}`);
    keys = ((await jwksRes.json()) as { keys: Jwk[] }).keys;
  } catch {
    keys = null;
  }
  if (!keys && storedJwks) {
    try {
      keys = (JSON.parse(storedJwks) as { keys: Jwk[] }).keys;
    } catch {
      keys = null;
    }
  }

  try {
    if (!keys) throw new Error("no_keys");
    const jwk = keys.find((k) => k.kid === header.kid);
    if (!jwk) return { claims: null, error: "unknown_key" };
    const key = await crypto.subtle.importKey(
      "jwk",
      jwk as never,
      { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
      false,
      ["verify"],
    );
    const valid = await crypto.subtle.verify(
      "RSASSA-PKCS1-v1_5",
      key,
      base64UrlToBytes(signaturePart) as never,
      new TextEncoder().encode(`${headerPart}.${payloadPart}`) as never,
    );
    return valid ? { claims, error: null } : { claims: null, error: "bad_signature" };
  } catch {
    // JWKS unreachable from here: ask Google to validate the token.
    try {
      const res = await fetch("https://oauth2.googleapis.com/tokeninfo", {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ id_token: token }),
        signal: AbortSignal.timeout(6000),
      });
      if (!res.ok) return { claims: null, error: "verify_unavailable" };
      const info = (await res.json()) as GoogleClaims & { exp?: string | number };
      const normalized: GoogleClaims = { ...info, exp: Number(info.exp) };
      const infoError = checkClaims(normalized, clientId);
      if (infoError) return { claims: null, error: infoError };
      return { claims: normalized, error: null };
    } catch {
      return { claims: null, error: "verify_unavailable" };
    }
  }
}


async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** Issues a server-side session token for an account (30 days). */
async function issueSession(ctx: Ctx, email: string): Promise<string> {
  const token = [...crypto.getRandomValues(new Uint8Array(32))]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  const db = ctx.db<typeof schema>();
  await db.insert(schema.sessions).values({
    tokenHash: await sha256Hex(token),
    email: normalizeEmail(email),
    expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
  });
  return token;
}

/** Resolves a session token to its account email, or null if invalid/expired. */
async function resolveSession(ctx: Ctx, token: string): Promise<string | null> {
  const db = ctx.db<typeof schema>();
  const [row] = await db
    .select()
    .from(schema.sessions)
    .where(eq(schema.sessions.tokenHash, await sha256Hex(token)));
  if (!row || row.expiresAt.getTime() <= Date.now()) return null;
  return row.email;
}

async function signedIn(
  ctx: Ctx,
  account: { id: number; name: string; email: string },
): Promise<z.infer<typeof accountResponse>> {
  return { ok: true, error: null, sessionToken: await issueSession(ctx, account.email), account };
}

/** Creates or links the local account for verified Google claims. */
async function signInWithGoogleClaims(
  ctx: Ctx,
  claims: GoogleClaims,
): Promise<z.infer<typeof accountResponse>> {
  const db = ctx.db<typeof schema>();
  const email = normalizeEmail(claims.email);
  const [bySub] = await db
    .select()
    .from(schema.accounts)
    .where(eq(schema.accounts.googleSub, claims.sub));
  if (bySub) {
    return signedIn(ctx, { id: bySub.id, name: bySub.name, email: bySub.email });
  }
  const [byEmail] = await db
    .select()
    .from(schema.accounts)
    .where(eq(schema.accounts.email, email));
  if (byEmail) {
    await db
      .update(schema.accounts)
      .set({ googleSub: claims.sub })
      .where(eq(schema.accounts.id, byEmail.id));
    ctx.invalidateQueries();
    return signedIn(ctx, { id: byEmail.id, name: byEmail.name, email: byEmail.email });
  }
  const [inserted] = await db
    .insert(schema.accounts)
    .values({
      name: claims.name?.trim() || email.split("@")[0] || email,
      email,
      salt: "",
      passwordHash: "",
      googleSub: claims.sub,
    })
    .returning();
  if (!inserted) return { ok: false, error: "failed", sessionToken: null, account: null };
  ctx.invalidateQueries();
  return signedIn(ctx, { id: inserted.id, name: inserted.name, email: inserted.email });
}

export const Actions = {
  signup: defineAction({
    description: "Creates a local account with name, email and password.",
    request: z.object({
      name: z.string().trim().min(1).max(80),
      email: z.string().trim().email().max(160),
      password: z.string().min(6).max(128),
    }),
    response: accountResponse,
    async handler(ctx, args): Promise<z.infer<typeof accountResponse>> {
      const db = ctx.db<typeof schema>();
      const email = normalizeEmail(args.email);
      const existing = await db
        .select()
        .from(schema.accounts)
        .where(eq(schema.accounts.email, email));
      if (existing.length > 0) {
        return { ok: false, error: "email_taken", sessionToken: null, account: null };
      }
      const salt = newSalt();
      const passwordHash = await hashPassword(salt, args.password);
      const [inserted] = await db
        .insert(schema.accounts)
        .values({ name: args.name.trim(), email, salt, passwordHash })
        .returning();
      if (!inserted) return { ok: false, error: "failed", sessionToken: null, account: null };
      ctx.invalidateQueries();
      return signedIn(ctx, { id: inserted.id, name: inserted.name, email: inserted.email });
    },
  }),

  login: defineAction({
    description: "Signs in with email and password against local accounts.",
    request: z.object({
      email: z.string().trim().email().max(160),
      password: z.string().min(1).max(128),
    }),
    response: accountResponse,
    async handler(ctx, args): Promise<z.infer<typeof accountResponse>> {
      const db = ctx.db<typeof schema>();
      const email = normalizeEmail(args.email);
      const [row] = await db
        .select()
        .from(schema.accounts)
        .where(eq(schema.accounts.email, email));
      if (!row) return { ok: false, error: "not_found", sessionToken: null, account: null };
      const hash = await hashPassword(row.salt, args.password);
      if (hash !== row.passwordHash) {
        return { ok: false, error: "wrong_password", sessionToken: null, account: null };
      }
      return signedIn(ctx, { id: row.id, name: row.name, email: row.email });
    },
  }),

  changePassword: defineAction({
    description:
      "Changes an account's password after verifying the current password.",
    request: z.object({
      email: z.string().trim().email().max(160),
      currentPassword: z.string().min(1).max(128),
      newPassword: z.string().min(6).max(128),
    }),
    response: accountResponse,
    async handler(ctx, args): Promise<z.infer<typeof accountResponse>> {
      const db = ctx.db<typeof schema>();
      const email = normalizeEmail(args.email);
      const [row] = await db
        .select()
        .from(schema.accounts)
        .where(eq(schema.accounts.email, email));
      if (!row) return { ok: false, error: "not_found", sessionToken: null, account: null };
      const currentHash = await hashPassword(row.salt, args.currentPassword);
      if (currentHash !== row.passwordHash) {
        return { ok: false, error: "wrong_password", sessionToken: null, account: null };
      }
      const salt = newSalt();
      const passwordHash = await hashPassword(salt, args.newPassword);
      await db
        .update(schema.accounts)
        .set({ salt, passwordHash })
        .where(eq(schema.accounts.id, row.id));
      ctx.invalidateQueries();
      return signedIn(ctx, { id: row.id, name: row.name, email: row.email });
    },
  }),

  getGoogleConfig: defineAction({
    description: "Returns the configured Google OAuth client ID (null if not connected) and whether code-based Google sign-in is configured.",
    request: z.object({}),
    response: z.object({
      clientId: z.string().nullable(),
      deviceConfigured: z.boolean(),
    }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      const rows = await db.select().from(schema.settings);
      const byKey = new Map(rows.map((r) => [r.key, r.value]));
      return {
        clientId: byKey.get(GOOGLE_CLIENT_ID_KEY) ?? null,
        deviceConfigured: Boolean(
          byKey.get(GOOGLE_DEVICE_CLIENT_ID_KEY) &&
            byKey.get(GOOGLE_DEVICE_CLIENT_SECRET_KEY),
        ),
      };
    },
  }),

  reportSiteOrigin: defineAction({
    description:
      "Records the site's own origin (owner only) so the Google OAuth client can be created with the exact authorized JavaScript origin, with nothing for the owner to copy.",
    request: z.object({ origin: z.string().trim().min(8).max(200) }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      if (!isOwnerOrOwnersAgent(ctx)) return { ok: false };
      const origin = args.origin.trim();
      if (!ORIGIN_PATTERN.test(origin)) return { ok: false };
      const db = ctx.db<typeof schema>();
      const [row] = await db
        .select()
        .from(schema.settings)
        .where(eq(schema.settings.key, SITE_ORIGIN_KEY));
      if (row?.value === origin) return { ok: true };
      await db
        .insert(schema.settings)
        .values({ key: SITE_ORIGIN_KEY, value: origin })
        .onConflictDoUpdate({ target: schema.settings.key, set: { value: origin } });
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  getGoogleSetup: defineAction({
    description:
      "Returns Google sign-in setup state: the saved client ID (null until connected) and the site origin to add under Authorized JavaScript origins in Google Cloud Console.",
    request: z.object({}),
    response: z.object({
      clientId: z.string().nullable(),
      siteOrigin: z.string().nullable(),
    }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      const rows = await db.select().from(schema.settings);
      const byKey = new Map(rows.map((r) => [r.key, r.value]));
      return {
        clientId: byKey.get(GOOGLE_CLIENT_ID_KEY) ?? null,
        siteOrigin: byKey.get(SITE_ORIGIN_KEY) ?? null,
      };
    },
  }),

  googleDiagnostics: defineAction({
    description:
      "Checks Google sign-in health from the server: whether a client ID is saved, the recorded site origin, and whether Google's signing keys are reachable for token verification.",
    request: z.object({}),
    response: z.object({
      clientIdConfigured: z.boolean(),
      siteOrigin: z.string().nullable(),
      jwksReachable: z.boolean(),
      jwksStatus: z.number().nullable(),
      jwksCached: z.boolean(),
    }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      const rows = await db.select().from(schema.settings);
      const byKey = new Map(rows.map((r) => [r.key, r.value]));
      let jwksReachable = false;
      let jwksStatus: number | null = null;
      try {
        const res = await fetch("https://www.googleapis.com/oauth2/v3/certs", {
          signal: AbortSignal.timeout(6000),
        });
        jwksStatus = res.status;
        jwksReachable = res.ok;
      } catch {
        jwksReachable = false;
      }
      return {
        clientIdConfigured: Boolean(byKey.get(GOOGLE_CLIENT_ID_KEY)),
        siteOrigin: byKey.get(SITE_ORIGIN_KEY) ?? null,
        jwksReachable,
        jwksStatus,
        jwksCached: Boolean(byKey.get(GOOGLE_JWKS_KEY)),
      };
    },
  }),

  setGoogleClientId: defineAction({
    description: "Saves the owner's Google OAuth client ID so the Google sign-in button can connect.",
    request: z.object({ clientId: z.string().trim().min(10).max(200) }),
    response: z.object({ ok: z.boolean(), error: z.string().nullable() }),
    async handler(ctx, args) {
      if (!isOwnerOrOwnersAgent(ctx)) return { ok: false, error: "not_owner" };
      const clientId = args.clientId.trim();
      if (!CLIENT_ID_PATTERN.test(clientId)) return { ok: false, error: "invalid_client_id" };
      const db = ctx.db<typeof schema>();
      await db
        .insert(schema.settings)
        .values({ key: GOOGLE_CLIENT_ID_KEY, value: clientId })
        .onConflictDoUpdate({ target: schema.settings.key, set: { value: clientId } });
      ctx.invalidateQueries();
      return { ok: true, error: null };
    },
  }),

  reportGoogleJwks: defineAction({
    description:
      "Stores Google's public signing keys (owner only), fetched by the owner's browser from Google, so token verification still works when this runtime cannot fetch them directly.",
    request: z.object({ jwks: z.string().min(50).max(20000) }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      if (!isOwnerOrOwnersAgent(ctx)) return { ok: false };
      let parsed: { keys?: unknown };
      try {
        parsed = JSON.parse(args.jwks) as { keys?: unknown };
      } catch {
        return { ok: false };
      }
      if (!Array.isArray(parsed.keys) || parsed.keys.length === 0 || parsed.keys.length > 20) {
        return { ok: false };
      }
      const keys: Record<string, string>[] = [];
      for (const raw of parsed.keys as Record<string, unknown>[]) {
        const { kid, kty, alg, use, n, e } = raw;
        if (
          typeof kid !== "string" || typeof n !== "string" || typeof e !== "string" ||
          kty !== "RSA" || kid.length > 100 || n.length > 2000 || e.length > 100
        ) {
          return { ok: false };
        }
        keys.push({
          kid,
          kty,
          alg: typeof alg === "string" ? alg : "RS256",
          use: typeof use === "string" ? use : "sig",
          n,
          e,
        });
      }
      const value = JSON.stringify({ keys });
      const db = ctx.db<typeof schema>();
      const [row] = await db
        .select()
        .from(schema.settings)
        .where(eq(schema.settings.key, GOOGLE_JWKS_KEY));
      if (row?.value === value) return { ok: true };
      await db
        .insert(schema.settings)
        .values({ key: GOOGLE_JWKS_KEY, value })
        .onConflictDoUpdate({ target: schema.settings.key, set: { value } });
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  googleSignIn: defineAction({
    description: "Signs in with a Google ID token, creating or linking the local account.",
    request: z.object({ credential: z.string().min(10).max(8192) }),
    response: accountResponse,
    async handler(ctx, args): Promise<z.infer<typeof accountResponse>> {
      const db = ctx.db<typeof schema>();
      const rows = await db.select().from(schema.settings);
      const byKey = new Map(rows.map((r) => [r.key, r.value]));
      const clientId = byKey.get(GOOGLE_CLIENT_ID_KEY);
      if (!clientId) return { ok: false, error: "not_configured", sessionToken: null, account: null };
      const { claims, error } = await verifyGoogleIdToken(
        args.credential,
        clientId,
        byKey.get(GOOGLE_JWKS_KEY) ?? null,
      );
      if (!claims) return { ok: false, error: error ?? "invalid_token", sessionToken: null, account: null };
      return signInWithGoogleClaims(ctx, claims);
    },
  }),

  setGoogleDeviceCredentials: defineAction({
    description:
      "Saves the owner's Google OAuth client for code-based sign-in (TVs and Limited Input devices type; owner only). The secret is stored server-side and never returned to the client.",
    request: z.object({
      clientId: z.string().trim().min(10).max(200),
      clientSecret: z.string().trim().min(10).max(200),
    }),
    response: z.object({ ok: z.boolean(), error: z.string().nullable() }),
    async handler(ctx, args) {
      if (!isOwnerOrOwnersAgent(ctx)) return { ok: false, error: "not_owner" };
      const clientId = args.clientId.trim();
      if (!CLIENT_ID_PATTERN.test(clientId)) return { ok: false, error: "invalid_client_id" };
      const db = ctx.db<typeof schema>();
      await db.batch([
        db
          .insert(schema.settings)
          .values({ key: GOOGLE_DEVICE_CLIENT_ID_KEY, value: clientId })
          .onConflictDoUpdate({ target: schema.settings.key, set: { value: clientId } }),
        db
          .insert(schema.settings)
          .values({ key: GOOGLE_DEVICE_CLIENT_SECRET_KEY, value: args.clientSecret.trim() })
          .onConflictDoUpdate({
            target: schema.settings.key,
            set: { value: args.clientSecret.trim() },
          }),
      ]);
      ctx.invalidateQueries();
      return { ok: true, error: null };
    },
  }),

  startGoogleDeviceSignIn: defineAction({
    description:
      "Starts code-based Google sign-in: asks Google for a short user code the person approves at google.com/device. Works where Google's sign-in script cannot load (embedded app frames).",
    request: z.object({}),
    response: z.object({
      ok: z.boolean(),
      error: z.string().nullable(),
      userCode: z.string().nullable(),
      verificationUrl: z.string().nullable(),
      expiresIn: z.number().nullable(),
      interval: z.number().nullable(),
      attemptToken: z.string().nullable(),
    }),
    async handler(ctx) {
      const fail = (error: string) => ({
        ok: false,
        error,
        userCode: null,
        verificationUrl: null,
        expiresIn: null,
        interval: null,
        attemptToken: null,
      });
      const db = ctx.db<typeof schema>();
      const rows = await db.select().from(schema.settings);
      const byKey = new Map(rows.map((r) => [r.key, r.value]));
      const clientId = byKey.get(GOOGLE_DEVICE_CLIENT_ID_KEY);
      if (!clientId || !byKey.get(GOOGLE_DEVICE_CLIENT_SECRET_KEY)) {
        return fail("not_configured");
      }
      let data: {
        device_code?: string;
        user_code?: string;
        verification_url?: string;
        expires_in?: number;
        interval?: number;
        error?: string;
      };
      try {
        const res = await fetch("https://oauth2.googleapis.com/device/code", {
          method: "POST",
          headers: { "content-type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({ client_id: clientId, scope: "openid email profile" }),
          signal: AbortSignal.timeout(10000),
        });
        data = (await res.json()) as typeof data;
        if (!res.ok || !data.device_code || !data.user_code) {
          return fail(data.error ?? `google_${res.status}`);
        }
      } catch {
        return fail("google_unreachable");
      }
      // Bind this attempt to an unguessable token returned only to the
      // browser that started it; polling requires it, and each attempt
      // gets its own row so nobody can overwrite or claim another's.
      const attemptToken = [...crypto.getRandomValues(new Uint8Array(32))]
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");
      const pendingKey = `${GOOGLE_DEVICE_PENDING_KEY}:${await sha256Hex(attemptToken)}`;
      const pending = JSON.stringify({
        deviceCode: data.device_code,
        expiresAt: Date.now() + (data.expires_in ?? 1800) * 1000,
      });
      await db
        .insert(schema.settings)
        .values({ key: pendingKey, value: pending })
        .onConflictDoUpdate({ target: schema.settings.key, set: { value: pending } });
      ctx.invalidateQueries();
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
  }),

  pollGoogleDeviceSignIn: defineAction({
    description:
      "Checks whether the person approved the Google sign-in code yet; on approval verifies the Google ID token and signs them in (creating or linking the account).",
    request: z.object({ attemptToken: z.string().min(32).max(128) }),
    response: z.object({
      status: z.string(),
      error: z.string().nullable(),
      sessionToken: z.string().nullable(),
      account: z
        .object({ id: z.number(), name: z.string(), email: z.string() })
        .nullable(),
    }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const rows = await db.select().from(schema.settings);
      const byKey = new Map(rows.map((r) => [r.key, r.value]));
      const clientId = byKey.get(GOOGLE_DEVICE_CLIENT_ID_KEY);
      const clientSecret = byKey.get(GOOGLE_DEVICE_CLIENT_SECRET_KEY);
      const pendingKey = `${GOOGLE_DEVICE_PENDING_KEY}:${await sha256Hex(args.attemptToken)}`;
      const pendingRaw = byKey.get(pendingKey);
      if (!clientId || !clientSecret) return { status: "error", error: "not_configured", sessionToken: null, account: null };
      if (!pendingRaw) return { status: "error", error: "no_pending", sessionToken: null, account: null };
      let pending: { deviceCode: string; expiresAt: number };
      try {
        pending = JSON.parse(pendingRaw) as { deviceCode: string; expiresAt: number };
      } catch {
        return { status: "error", error: "no_pending", sessionToken: null, account: null };
      }
      if (pending.expiresAt <= Date.now()) {
        return { status: "error", error: "expired_token", sessionToken: null, account: null };
      }
      let data: { id_token?: string; error?: string };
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
        data = (await res.json()) as typeof data;
      } catch {
        return { status: "pending", error: null, sessionToken: null, account: null };
      }
      if (data.error === "authorization_pending" || data.error === "slow_down") {
        return { status: "pending", error: null, sessionToken: null, account: null };
      }
      if (!data.id_token) {
        return { status: "error", error: data.error ?? "no_id_token", sessionToken: null, account: null };
      }
      const { claims, error } = await verifyGoogleIdToken(
        data.id_token,
        clientId,
        byKey.get(GOOGLE_JWKS_KEY) ?? null,
      );
      if (!claims) return { status: "error", error: error ?? "invalid_token", sessionToken: null, account: null };
      await db.delete(schema.settings).where(eq(schema.settings.key, pendingKey));
      const result = await signInWithGoogleClaims(ctx, claims);
      if (!result.ok || !result.account) {
        return { status: "error", error: result.error ?? "failed", sessionToken: null, account: null };
      }
      return { status: "done", error: null, sessionToken: result.sessionToken, account: result.account };
    },
  }),

  getDashboardSettings: defineAction({
    description: "Returns the signed-in account's saved dashboard tool settings, or null if none saved yet.",
    request: z.object({ sessionToken: z.string().min(32).max(128) }),
    response: z.object({ data: dashboardDataSchema.nullable(), error: z.string().nullable() }),
    async handler(ctx, args) {
      const email = await resolveSession(ctx, args.sessionToken);
      if (!email) return { data: null, error: "unauthorized" };
      const db = ctx.db<typeof schema>();
      const [row] = await db
        .select()
        .from(schema.dashboardSettings)
        .where(eq(schema.dashboardSettings.email, email));
      if (!row) return { data: null, error: null };
      try {
        return { data: dashboardDataSchema.parse(JSON.parse(row.data)), error: null };
      } catch {
        return { data: null, error: null };
      }
    },
  }),

  saveDashboardSettings: defineAction({
    description: "Saves the signed-in account's dashboard tool settings (alerts, overlays, goal, AI commentator, link-in-bio, channel usernames).",
    request: z.object({
      sessionToken: z.string().min(32).max(128),
      data: dashboardDataSchema,
    }),
    response: z.object({ ok: z.boolean(), error: z.string().nullable() }),
    async handler(ctx, args) {
      const email = await resolveSession(ctx, args.sessionToken);
      if (!email) return { ok: false, error: "unauthorized" };
      const db = ctx.db<typeof schema>();
      const value = JSON.stringify(args.data);
      await db
        .insert(schema.dashboardSettings)
        .values({ email, data: value, updatedAt: new Date() })
        .onConflictDoUpdate({
          target: schema.dashboardSettings.email,
          set: { data: value, updatedAt: new Date() },
        });
      ctx.invalidateQueries();
      return { ok: true, error: null };
    },
  }),

  sendSupportMessage: defineAction({
    description: "Saves a support chat message from the login screen.",
    request: z.object({
      email: z.string().trim().max(160).optional(),
      message: z.string().trim().min(1).max(2000),
    }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      await db.insert(schema.supportMessages).values({
        email: args.email ? normalizeEmail(args.email) : null,
        message: args.message.trim(),
      });
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),
} satisfies ActionsModule;
