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
    template: z.string().max(60).optional(),
    favorites: z.array(z.string().max(60)).max(200).optional(),
    library: z.array(z.string().max(60)).max(200).optional(),
  }),
  overlays: z.object({
    chat: z.boolean(),
    goals: z.boolean(),
    followers: z.boolean(),
    accent: z.enum(["lime", "cyan", "violet", "pink"]),
    design: z.string().max(60).optional(),
    favorites: z.array(z.string().max(60)).max(200).optional(),
    color: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
    size: z.number().int().min(60).max(140).optional(),
    position: z.enum(["top", "bottom", "start", "end"]).optional(),
  }),
  goalList: z
    .array(
      z.object({
        id: z.string().max(40),
        type: z.enum(["followers", "gifts", "likes", "viewers", "subs", "custom"]),
        title: z.string().trim().max(80),
        current: z.number().int().min(0).max(10000000),
        target: z.number().int().min(1).max(10000000),
        style: z.enum(["neon", "striped", "glow", "minimal"]),
        color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
      }),
    )
    .max(12)
    .optional(),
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
  social: z
    .object({
      design: z.enum(["spin", "halo", "fire"]),
      fontSize: z.number().int().min(13).max(26),
      speed: z.number().int().min(2).max(12),
      style: z.enum(["glass", "dark", "light", "neon"]),
      bgColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
      borderColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
      textColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
      accounts: z
        .record(
          z.string().max(30),
          z.object({
            username: z.string().trim().max(60),
            enabled: z.boolean(),
          }),
        )
        .refine((v) => Object.keys(v).length <= 12),
    })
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
    description: "Returns the configured Google OAuth client ID (null if not connected).",
    request: z.object({}),
    response: z.object({
      clientId: z.string().nullable(),
    }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      const rows = await db.select().from(schema.settings);
      const byKey = new Map(rows.map((r) => [r.key, r.value]));
      return {
        clientId: byKey.get(GOOGLE_CLIENT_ID_KEY) ?? null,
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
      dataLayer: z.string(),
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
        dataLayer: "artifact",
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

  googleAccessTokenSignIn: defineAction({
    description:
      "Signs in after the custom Google button's account picker: verifies the OAuth access token was issued for this app's client ID (Google tokeninfo), reads the verified profile (userinfo), and creates or links the local account.",
    request: z.object({ accessToken: z.string().min(10).max(4096) }),
    response: accountResponse,
    async handler(ctx, args): Promise<z.infer<typeof accountResponse>> {
      const db = ctx.db<typeof schema>();
      const rows = await db.select().from(schema.settings);
      const byKey = new Map(rows.map((r) => [r.key, r.value]));
      const clientId = byKey.get(GOOGLE_CLIENT_ID_KEY);
      if (!clientId) return { ok: false, error: "not_configured", sessionToken: null, account: null };
      try {
        const infoRes = await fetch("https://oauth2.googleapis.com/tokeninfo", {
            method: "POST",
            headers: { "content-type": "application/x-www-form-urlencoded" },
            body: new URLSearchParams({ access_token: args.accessToken }),
            signal: AbortSignal.timeout(8000),
          });
        if (!infoRes.ok) return { ok: false, error: "invalid_token", sessionToken: null, account: null };
        const info = (await infoRes.json()) as {
          aud?: string;
          audience?: string;
          email?: string;
          email_verified?: boolean | string;
          expires_in?: number | string;
        };
        if ((info.aud ?? info.audience) !== clientId)
          return { ok: false, error: "aud_mismatch", sessionToken: null, account: null };
        if (info.email_verified !== true && info.email_verified !== "true")
          return { ok: false, error: "email_unverified", sessionToken: null, account: null };
        const userRes = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
          headers: { authorization: `Bearer ${args.accessToken}` },
          signal: AbortSignal.timeout(8000),
        });
        if (!userRes.ok) return { ok: false, error: "verify_unavailable", sessionToken: null, account: null };
        const user = (await userRes.json()) as {
          sub?: string;
          email?: string;
          email_verified?: boolean | string;
          name?: string;
        };
        if (!user.sub || !user.email)
          return { ok: false, error: "missing_claims", sessionToken: null, account: null };
        if (user.email_verified !== true && user.email_verified !== "true")
          return { ok: false, error: "email_unverified", sessionToken: null, account: null };
        return signInWithGoogleClaims(ctx, {
          iss: "https://accounts.google.com",
          aud: clientId,
          sub: user.sub,
          email: user.email,
          email_verified: true,
          name: user.name,
          exp: Math.floor(Date.now() / 1000) + 3600,
        });
      } catch {
        return { ok: false, error: "verify_unavailable", sessionToken: null, account: null };
      }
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

  checkChannels: defineAction({
    description:
      "Checks the signed-in account's TikTok and Kick channels live: Kick live status, viewers and followers from Kick's public API; TikTok account existence and display name from TikTok oEmbed.",
    request: z.object({
      sessionToken: z.string().min(32).max(128),
      tiktokUsername: z.string().trim().max(60),
      kickUsername: z.string().trim().max(60),
    }),
    response: z.object({
      error: z.string().nullable(),
      kick: z
        .object({
          status: z.string(),
          username: z.string().nullable(),
          followers: z.number().nullable(),
          live: z.boolean(),
          viewers: z.number().nullable(),
          title: z.string().nullable(),
        })
        .nullable(),
      tiktok: z
        .object({ status: z.string(), authorName: z.string().nullable() })
        .nullable(),
    }),
    async handler(ctx, args) {
      const email = await resolveSession(ctx, args.sessionToken);
      if (!email) return { error: "unauthorized", kick: null, tiktok: null };
      const valid = (u: string) => /^[A-Za-z0-9._-]{1,60}$/.test(u);
      let kick = null;
      const kickUser = args.kickUsername.replace(/^@/, "");
      if (kickUser) {
        if (!valid(kickUser)) {
          kick = { status: "invalid", username: null, followers: null, live: false, viewers: null, title: null };
        } else {
          try {
            const res = await fetch(
              `https://kick.com/api/v2/channels/${encodeURIComponent(kickUser)}`,
              { headers: { "user-agent": "Mozilla/5.0" }, signal: AbortSignal.timeout(10000) },
            );
            if (res.status === 404) {
              kick = { status: "not_found", username: null, followers: null, live: false, viewers: null, title: null };
            } else if (!res.ok) {
              kick = { status: "error", username: null, followers: null, live: false, viewers: null, title: null };
            } else {
              const d = (await res.json()) as {
                followers_count?: number;
                followersCount?: number;
                user?: { username?: string; followers_count?: number };
                followers?: number;
                livestream?: { is_live?: boolean; viewer_count?: number; session_title?: string } | null;
              };
              kick = {
                status: "ok",
                username: d.user?.username ?? kickUser,
                followers:
                  [d.followers_count, d.followersCount, d.followers, d.user?.followers_count].find(
                    (v) => typeof v === "number",
                  ) ?? null,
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
      const ttUser = args.tiktokUsername.replace(/^@/, "");
      if (ttUser) {
        if (!valid(ttUser)) {
          tiktok = { status: "invalid", authorName: null };
        } else {
          try {
            const res = await fetch(
              `https://www.tiktok.com/oembed?url=${encodeURIComponent(`https://www.tiktok.com/@${ttUser}`)}`,
              { headers: { "user-agent": "Mozilla/5.0" }, signal: AbortSignal.timeout(10000) },
            );
            if (!res.ok) {
              tiktok = { status: res.status === 404 ? "not_found" : "error", authorName: null };
            } else {
              const d = (await res.json()) as { author_name?: string };
              tiktok = { status: "ok", authorName: d.author_name ?? ttUser };
            }
          } catch {
            tiktok = { status: "error", authorName: null };
          }
        }
      }
      return { error: null, kick, tiktok };
    },
  }),

  getOverlayToken: defineAction({
    description:
      "Returns the signed-in account's personal overlay token, creating it on first use. The token goes in the overlay URL used as an OBS browser source.",
    request: z.object({ sessionToken: z.string().min(32).max(128) }),
    response: z.object({ token: z.string().nullable(), error: z.string().nullable() }),
    async handler(ctx, args) {
      const email = await resolveSession(ctx, args.sessionToken);
      if (!email) return { token: null, error: "unauthorized" };
      const db = ctx.db<typeof schema>();
      const key = `overlay_token:${email}`;
      const [row] = await db.select().from(schema.settings).where(eq(schema.settings.key, key));
      if (row) return { token: row.value, error: null };
      const token = [...crypto.getRandomValues(new Uint8Array(16))]
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");
      await db.insert(schema.settings).values({ key, value: token });
      ctx.invalidateQueries();
      return { token, error: null };
    },
  }),

  getOverlayState: defineAction({
    description:
      "Public overlay feed: given an account's overlay token, returns the display settings the OBS overlay page renders (alerts style, goal, accent). No account data beyond what the overlay shows on stream.",
    request: z.object({ token: z.string().min(16).max(128) }),
    response: z.object({
      error: z.string().nullable(),
      state: z
        .object({
          displayName: z.string(),
          tiktokUsername: z.string(),
          kickUsername: z.string(),
          alerts: z.object({
            enabled: z.boolean(),
            style: z.enum(["neon", "minimal", "gold"]),
            template: z.string().nullable(),
          }),
          overlays: z.object({
            chat: z.boolean(),
            goals: z.boolean(),
            followers: z.boolean(),
            accent: z.enum(["lime", "cyan", "violet", "pink"]),
            design: z.string().nullable(),
            color: z.string().nullable(),
            size: z.number(),
            position: z.enum(["top", "bottom", "start", "end"]),
          }),
          goalList: z.array(
            z.object({
              id: z.string(),
              type: z.string(),
              title: z.string(),
              current: z.number(),
              target: z.number(),
              style: z.string(),
              color: z.string(),
            }),
          ),
          goal: z.object({
            title: z.string(),
            target: z.number(),
            current: z.number(),
          }),
          kickLive: z
            .object({ live: z.boolean(), viewers: z.number().nullable() })
            .nullable(),
          social: z
            .object({
              design: z.enum(["spin", "halo", "fire"]),
              fontSize: z.number(),
              speed: z.number(),
              style: z.enum(["glass", "dark", "light", "neon"]),
              bgColor: z.string(),
              borderColor: z.string(),
              textColor: z.string(),
              accounts: z.record(
                z.string(),
                z.object({ username: z.string(), enabled: z.boolean() }),
              ),
            })
            .nullable(),
        })
        .nullable(),
    }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const rows = await db.select().from(schema.settings);
      const owner = rows.find(
        (r) => r.key.startsWith("overlay_token:") && r.value === args.token,
      );
      if (!owner) return { error: "not_found", state: null };
      const email = owner.key.slice("overlay_token:".length);
      const [row] = await db
        .select()
        .from(schema.dashboardSettings)
        .where(eq(schema.dashboardSettings.email, email));
      let data: z.infer<typeof dashboardDataSchema> | null = null;
      if (row) {
        try {
          data = dashboardDataSchema.parse(JSON.parse(row.data));
        } catch {
          data = null;
        }
      }
      let kickLive: { live: boolean; viewers: number | null } | null = null;
      const kickUser = (data?.kickUsername ?? "").replace(/^@/, "");
      if (/^[A-Za-z0-9._-]{1,60}$/.test(kickUser)) {
        try {
          const res = await fetch(
            `https://kick.com/api/v2/channels/${encodeURIComponent(kickUser)}`,
            { headers: { "user-agent": "Mozilla/5.0" }, signal: AbortSignal.timeout(8000) },
          );
          if (res.ok) {
            const d = (await res.json()) as {
              livestream?: { is_live?: boolean; viewer_count?: number } | null;
            };
            kickLive = {
              live: Boolean(d.livestream?.is_live),
              viewers:
                typeof d.livestream?.viewer_count === "number"
                  ? d.livestream.viewer_count
                  : null,
            };
          }
        } catch {
          kickLive = null;
        }
      }
      return {
        error: null,
        state: {
          kickLive,
          social: data?.social ?? null,
          displayName: data?.bio.displayName ?? "",
          tiktokUsername: data?.tiktokUsername ?? "",
          kickUsername: data?.kickUsername ?? "",
          alerts: {
            enabled: data?.alerts.enabled ?? true,
            style: data?.alerts.style ?? "neon",
            template: data?.alerts.template ?? null,
          },
          overlays: {
            chat: data?.overlays.chat ?? true,
            goals: data?.overlays.goals ?? true,
            followers: data?.overlays.followers ?? false,
            accent: data?.overlays.accent ?? "lime",
            design: data?.overlays.design ?? null,
            color: data?.overlays.color ?? null,
            size: data?.overlays.size ?? 100,
            position: data?.overlays.position ?? "bottom",
          },
          goalList: data?.goalList ?? [],
          goal: {
            title: data?.goal.title ?? "",
            target: data?.goal.target ?? 100,
            current: data?.goal.current ?? 0,
          },
        },
      };
    },
  }),

  platformStats: defineAction({
    description:
      "Real platform activity from this site's own database: account count, configured dashboards, support messages, last-7-days signups, and recent signups (masked).",
    request: z.object({ sessionToken: z.string().min(32).max(128) }),
    response: z.object({
      error: z.string().nullable(),
      accounts: z.number(),
      dashboards: z.number(),
      supportMessages: z.number(),
      dailySignups: z.array(z.object({ day: z.string(), count: z.number() })),
      recent: z.array(z.object({ name: z.string(), at: z.number() })),
    }),
    async handler(ctx, args) {
      const email = await resolveSession(ctx, args.sessionToken);
      if (!email)
        return { error: "unauthorized", accounts: 0, dashboards: 0, supportMessages: 0, dailySignups: [], recent: [] };
      const db = ctx.db<typeof schema>();
      const accountRows = await db.select().from(schema.accounts);
      const dashboardRows = await db.select().from(schema.dashboardSettings);
      const supportRows = await db.select().from(schema.supportMessages);
      const days: { day: string; count: number }[] = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
        const key = d.toISOString().slice(0, 10);
        days.push({
          day: key,
          count: accountRows.filter((a) => a.createdAt.toISOString().slice(0, 10) === key).length,
        });
      }
      const recent = [...accountRows]
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
        .slice(0, 6)
        .map((a) => ({
          name: a.name.length > 2 ? `${a.name.slice(0, 2)}•••` : a.name,
          at: a.createdAt.getTime(),
        }));
      return {
        error: null,
        accounts: accountRows.length,
        dashboards: dashboardRows.length,
        supportMessages: supportRows.length,
        dailySignups: days,
        recent,
      };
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
