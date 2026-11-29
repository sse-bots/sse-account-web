import type { Document } from "mongodb";
import { getAuthCollections } from "./mongodb";

export type EcosystemIconKind = "vault" | "tournament" | "nexus" | "store" | "app";

export interface SseEcosystemApp {
  id: string;
  clientId: string;
  name: string;
  href: string;
  domain: string;
  description: string;
  badge: string;
  icon: string | null;
  iconKind: EcosystemIconKind;
  accent: string;
}

function safeOriginFromUrl(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const u = new URL(/^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`);
    if (u.protocol !== "http:" && u.protocol !== "https:") return null;
    return u.origin;
  } catch {
    return null;
  }
}

function isLocalHostname(hostname: string): boolean {
  const h = hostname.toLowerCase();
  return h === "localhost" || h === "127.0.0.1" || h.endsWith(".local");
}

function resolveAppHref(doc: Document): string | null {
  // 1. Prefer explicit Homepage URL (`uri` or `clientUri`)
  const explicit =
    (typeof doc.uri === "string" && doc.uri.trim()) ||
    (typeof doc.clientUri === "string" && doc.clientUri.trim()) ||
    "";
  if (explicit) {
    try {
      const u = new URL(
        /^https?:\/\//i.test(explicit) ? explicit : `https://${explicit}`
      );
      if (u.protocol === "http:" || u.protocol === "https:") {
        return u.toString().replace(/\/+$/, "");
      }
    } catch {
      /* fallback to redirectUris */
    }
  }

  // 2. Fall back to origin of the first production (non-localhost) redirect URI
  const redirects: string[] = Array.isArray(doc.redirectUris)
    ? doc.redirectUris.map(String)
    : Array.isArray(doc.redirectURLs)
      ? doc.redirectURLs.map(String)
      : [];

  let localhostFallback: string | null = null;
  for (const raw of redirects) {
    const origin = safeOriginFromUrl(raw);
    if (!origin) continue;
    const host = new URL(origin).hostname;
    if (!isLocalHostname(host)) {
      return origin;
    }
    if (!localhostFallback) localhostFallback = origin;
  }

  return localhostFallback;
}

function inferAppMeta(name: string, domain: string): {
  iconKind: EcosystemIconKind;
  accent: string;
  defaultBadge: string;
  defaultDescription: string;
} {
  const hay = `${name} ${domain}`.toLowerCase();
  if (hay.includes("vault") || hay.includes("pass")) {
    return {
      iconKind: "vault",
      accent: "#f59e0b",
      defaultBadge: "Vault",
      defaultDescription:
        "Encrypted password vault, TOTP authenticator, security keys, and mobile autofill.",
    };
  }
  if (hay.includes("tournament") || hay.includes("bracket") || hay.includes("arena")) {
    return {
      iconKind: "tournament",
      accent: "#f97316",
      defaultBadge: "Tournaments",
      defaultDescription:
        "Host competitive tournaments, brackets, matchmaking, and live leaderboards.",
    };
  }
  if (hay.includes("nexus") || hay.includes("hub") || hay.includes("bot")) {
    return {
      iconKind: "nexus",
      accent: "#22c55e",
      defaultBadge: "Bot Hub",
      defaultDescription:
        "Manage Discord server bot activations, keys, and live ecosystem status.",
    };
  }
  if (hay.includes("store") || hay.includes("shop")) {
    return {
      iconKind: "store",
      accent: "#ec4899",
      defaultBadge: "Store",
      defaultDescription: "Official SSE digital store, perks, and upgrades.",
    };
  }
  return {
    iconKind: "app",
    accent: "#6366f1",
    defaultBadge: "SSE App",
    defaultDescription: `Official SSE website connected via SSE Accounts SSO (${domain}).`,
  };
}

function getOwnHostname(): string {
  const raw =
    process.env.BETTER_AUTH_URL ||
    process.env.NEXT_PUBLIC_APP_URL ||
    process.env.VERCEL_PROJECT_PRODUCTION_URL ||
    "";
  const origin = safeOriginFromUrl(raw);
  return origin ? new URL(origin).hostname.toLowerCase() : "";
}

/**
 * Checks whether an OAuth client record in MongoDB represents a real first-party SSE app.
 * - Explicit `showInLauncher === false` always hides it.
 * - Explicit `showInLauncher === true` always shows it.
 * - Otherwise (existing OAuth clients), `skipConsent === true` ("Trusted First-Party SSE Website") qualifies it automatically.
 */
export function isFirstPartySseOAuthClient(doc: Document): boolean {
  if (doc.disabled === true) return false;
  if (doc.showInLauncher === false) return false;
  if (doc.showInLauncher === true) return true;
  return Boolean(doc.skipConsent);
}

export async function getSseEcosystemApps(): Promise<SseEcosystemApp[]> {
  try {
    const { oauthClients } = await getAuthCollections();
    const docs = await oauthClients
      .find({})
      .sort({ createdAt: 1 })
      .toArray();

    const ownHost = getOwnHostname();
    const seenOrigins = new Set<string>();
    const apps: SseEcosystemApp[] = [];

    for (const doc of docs) {
      if (!isFirstPartySseOAuthClient(doc)) continue;

      const href = resolveAppHref(doc);
      if (!href) continue;

      let hostname = "";
      try {
        hostname = new URL(href).hostname.toLowerCase();
      } catch {
        continue;
      }

      // Skip SSE Accounts itself or duplicate origins
      if (ownHost && hostname === ownHost) continue;
      if (seenOrigins.has(hostname)) continue;
      seenOrigins.add(hostname);

      const clientId = String(doc.clientId || doc._id || "");
      const name = String(doc.name || doc.clientName || hostname).trim();
      const inferred = inferAppMeta(name, hostname);
      const customDesc =
        typeof doc.description === "string" && doc.description.trim()
          ? doc.description.trim()
          : inferred.defaultDescription;
      const customIcon =
        typeof doc.icon === "string" && /^https?:\/\/.+/i.test(doc.icon.trim())
          ? doc.icon.trim()
          : typeof doc.logoUri === "string" &&
              /^https?:\/\/.+/i.test(doc.logoUri.trim())
            ? doc.logoUri.trim()
            : null;

      apps.push({
        id: String(doc._id || clientId),
        clientId,
        name,
        href,
        domain: hostname,
        description: customDesc,
        badge: inferred.defaultBadge,
        icon: customIcon,
        iconKind: inferred.iconKind,
        accent: inferred.accent,
      });
    }

    return apps;
  } catch {
    return [];
  }
}
