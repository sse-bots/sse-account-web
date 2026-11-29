import crypto from "crypto";
import type { Document } from "mongodb";
import { getAuthCollections, serializeDoc } from "./mongodb";
import { PERSONAL_API_SCOPES } from "./account-features";

export const IMPERSONATION_COOKIE = "sse_impersonate";
const IMPERSONATION_TTL_MS = 2 * 60 * 60 * 1000; // 2 hours max

function getSigningSecret(): string {
  return (
    (process.env.BETTER_AUTH_SECRET || "").trim() ||
    "build-placeholder-secret-change-me"
  );
}

export interface ImpersonationTokenPayload {
  adminUserId: string;
  targetUserId: string;
  exp: number;
}

export function createImpersonationToken(
  adminUserId: string,
  targetUserId: string
): string {
  const payload: ImpersonationTokenPayload = {
    adminUserId,
    targetUserId,
    exp: Date.now() + IMPERSONATION_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url"
  );
  const sig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifyImpersonationToken(
  raw: string | undefined | null
): ImpersonationTokenPayload | null {
  if (!raw || typeof raw !== "string") return null;
  const dot = raw.indexOf(".");
  if (dot <= 0) return null;
  const encoded = raw.slice(0, dot);
  const sig = raw.slice(dot + 1);
  const expected = crypto
    .createHmac("sha256", getSigningSecret())
    .update(encoded)
    .digest("base64url");
  try {
    const a = Buffer.from(sig, "utf8");
    const b = Buffer.from(expected, "utf8");
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as ImpersonationTokenPayload;
    if (
      !parsed?.adminUserId ||
      !parsed?.targetUserId ||
      typeof parsed.exp !== "number" ||
      parsed.exp < Date.now()
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function generatePersonalApiKey(): {
  rawKey: string;
  keyPrefix: string;
  keyHash: string;
} {
  const token = crypto.randomBytes(28).toString("base64url");
  const rawKey = `sse_pat_${token}`;
  const keyPrefix = rawKey.slice(0, 14);
  const keyHash = hashPersonalApiKey(rawKey);
  return { rawKey, keyPrefix, keyHash };
}

export function hashPersonalApiKey(rawKey: string): string {
  return crypto.createHash("sha256").update(rawKey.trim()).digest("hex");
}

export interface PersonalApiKeyDTO {
  id: string;
  name: string;
  keyPrefix: string;
  scopes: string[];
  expiresAt: string | null;
  lastUsedAt: string | null;
  createdAt: string | null;
  expired: boolean;
}

export function serializePersonalApiKey(doc: Document): PersonalApiKeyDTO {
  const expiresAt = doc.expiresAt
    ? new Date(doc.expiresAt as string | Date).toISOString()
    : null;
  return serializeDoc({
    id: String(doc._id),
    name: String(doc.name || "API Key"),
    keyPrefix: String(doc.keyPrefix || "sse_pat_"),
    scopes: Array.isArray(doc.scopes) ? doc.scopes.map(String) : [],
    expiresAt,
    lastUsedAt: doc.lastUsedAt
      ? new Date(doc.lastUsedAt as string | Date).toISOString()
      : null,
    createdAt: doc.createdAt
      ? new Date(doc.createdAt as string | Date).toISOString()
      : null,
    expired: Boolean(expiresAt && new Date(expiresAt).getTime() <= Date.now()),
  });
}

export function sanitizeApiScopes(rawScopes: string[]): string[] {
  const valid = new Set(PERSONAL_API_SCOPES.map((s) => s.id));
  const out = Array.from(
    new Set(rawScopes.map((s) => s.trim()).filter((s) => valid.has(s)))
  );
  return out.length > 0 ? out : ["profile:read"];
}

export async function authenticatePersonalApiKey(rawKey: string): Promise<
  | { ok: true; userId: string; scopes: string[]; keyName: string; keyId: string }
  | { ok: false; status: number; error: string }
> {
  const cleaned = rawKey.trim();
  if (!cleaned.startsWith("sse_pat_")) {
    return { ok: false, status: 401, error: "Invalid SSE personal API key format." };
  }
  const keyHash = hashPersonalApiKey(cleaned);
  const { personalApiKeys } = await getAuthCollections();
  const doc = await personalApiKeys.findOne({ keyHash });
  if (!doc) {
    return { ok: false, status: 401, error: "API key not found or revoked." };
  }
  if (doc.expiresAt && new Date(doc.expiresAt as string | Date).getTime() <= Date.now()) {
    return { ok: false, status: 401, error: "API key has expired." };
  }
  await personalApiKeys
    .updateOne({ _id: doc._id }, { $set: { lastUsedAt: new Date() } })
    .catch(() => {});

  return {
    ok: true,
    userId: String(doc.userId),
    scopes: Array.isArray(doc.scopes) ? doc.scopes.map(String) : ["profile:read"],
    keyName: String(doc.name || "API Key"),
    keyId: String(doc._id),
  };
}
