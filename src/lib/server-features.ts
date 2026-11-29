import crypto from "crypto";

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
