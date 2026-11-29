export type SectionVisibility = "public" | "signed_in" | "private";
export type NotificationChannel = "email" | "discord_dm" | "both" | "muted";

export interface GamingIds {
  freeFireUid: string | null;
  mechArenaId: string | null;
  minecraftIgn: string | null;
  customGameLabel: string | null;
  customGameId: string | null;
}

export interface ProfilePrivacy {
  profile: SectionVisibility;
  socials: SectionVisibility;
  gaming: SectionVisibility;
  badges: SectionVisibility;
}

export interface ProfileAppearance {
  bannerUrl: string | null;
  bannerPreset: string;
  accentColor: string | null;
}

export interface NotificationPreferences {
  securityAlerts: NotificationChannel;
  tournamentUpdates: NotificationChannel;
  systemAnnouncements: NotificationChannel;
  newDeviceLoginEmail: boolean;
}

export interface AccountBanInfo {
  banned: boolean;
  reason: string | null;
  expiresAt: string | null;
  bannedAt: string | null;
  bannedBy: string | null;
}

export interface ScheduledDeletionInfo {
  scheduledAt: string;
  deleteAfter: string;
  reason: string | null;
}

export interface ImpersonationInfo {
  active: boolean;
  adminUserId: string;
  adminName: string;
  adminEmail: string;
}

export const BANNER_PRESETS: Array<{
  id: string;
  label: string;
  css: string;
  ogFrom: string;
  ogVia: string;
  ogTo: string;
}> = [
  {
    id: "default",
    label: "Theme Adaptive",
    css: "",
    ogFrom: "#0b1120",
    ogVia: "#111c33",
    ogTo: "#14532d",
  },
  {
    id: "aurora",
    label: "Aurora Green",
    css: "linear-gradient(135deg, #064e3b 0%, #0f172a 52%, #0e7490 100%)",
    ogFrom: "#064e3b",
    ogVia: "#0f172a",
    ogTo: "#0e7490",
  },
  {
    id: "cyber",
    label: "Cyber Indigo",
    css: "linear-gradient(135deg, #312e81 0%, #0f172a 50%, #701a75 100%)",
    ogFrom: "#312e81",
    ogVia: "#0f172a",
    ogTo: "#701a75",
  },
  {
    id: "sunset",
    label: "Arena Blaze",
    css: "linear-gradient(135deg, #9a3412 0%, #1c1917 52%, #be123c 100%)",
    ogFrom: "#9a3412",
    ogVia: "#1c1917",
    ogTo: "#be123c",
  },
  {
    id: "ocean",
    label: "Deep Cobalt",
    css: "linear-gradient(135deg, #1e3a8a 0%, #0b1120 55%, #0369a1 100%)",
    ogFrom: "#1e3a8a",
    ogVia: "#0b1120",
    ogTo: "#0369a1",
  },
  {
    id: "obsidian",
    label: "Obsidian Gold",
    css: "linear-gradient(135deg, #18181b 0%, #27272a 55%, #854d0e 100%)",
    ogFrom: "#18181b",
    ogVia: "#27272a",
    ogTo: "#854d0e",
  },
];

export const PROFILE_ACCENT_SWATCHES = [
  "#22c55e",
  "#10b981",
  "#06b6d4",
  "#3b82f6",
  "#6366f1",
  "#a855f7",
  "#ec4899",
  "#f43f5e",
  "#f97316",
  "#eab308",
];

export const PERSONAL_API_SCOPES: Array<{
  id: string;
  label: string;
  description: string;
}> = [
  {
    id: "profile:read",
    label: "Read Profile",
    description: "Read display name, @username, avatar, verification, and roles.",
  },
  {
    id: "gaming:read",
    label: "Read Gaming IDs",
    description: "Read saved Free Fire UID, Mech Arena ID, and Minecraft IGN.",
  },
  {
    id: "badges:read",
    label: "Read Badges",
    description: "Read earned achievements and pinned highlight badges.",
  },
  {
    id: "notifications:read",
    label: "Read Notification Prefs",
    description: "Let SSE bots check whether you want Discord DM or email alerts.",
  },
  {
    id: "bots:sync",
    label: "Bot & Webhook Sync",
    description: "Allow personal scripts or Discord/Telegram bots to authenticate as you.",
  },
];

export function normalizeGamingIds(raw: unknown): GamingIds {
  const obj = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const clean = (v: unknown, max: number): string | null => {
    if (typeof v !== "string") return null;
    const t = v.trim().slice(0, max);
    return t || null;
  };
  return {
    freeFireUid: clean(obj.freeFireUid, 32),
    mechArenaId: clean(obj.mechArenaId, 32),
    minecraftIgn: clean(obj.minecraftIgn, 32),
    customGameLabel: clean(obj.customGameLabel, 32),
    customGameId: clean(obj.customGameId, 48),
  };
}

export function hasAnyGamingId(g: GamingIds | null | undefined): boolean {
  if (!g) return false;
  return Boolean(
    g.freeFireUid || g.mechArenaId || g.minecraftIgn || g.customGameId
  );
}

function validVis(
  v: unknown,
  fallback: SectionVisibility
): SectionVisibility {
  if (v === "public" || v === "signed_in" || v === "private") return v;
  return fallback;
}

export function resolveProfilePrivacy(doc: Record<string, unknown> | null | undefined): ProfilePrivacy {
  const raw =
    doc?.privacy && typeof doc.privacy === "object"
      ? (doc.privacy as Record<string, unknown>)
      : {};
  const legacyProfile: SectionVisibility =
    doc?.isPublicProfile === false ? "private" : "public";
  const legacySocials: SectionVisibility =
    doc?.showPublicSocials === false ? "private" : "public";
  const legacyBadges: SectionVisibility =
    doc?.showPublicBadges === false ? "private" : "public";

  return {
    profile: validVis(raw.profile, legacyProfile),
    socials: validVis(raw.socials, legacySocials),
    gaming: validVis(raw.gaming, "public"),
    badges: validVis(raw.badges, legacyBadges),
  };
}

export function canViewSection(
  visibility: SectionVisibility,
  viewerIsSignedIn: boolean
): boolean {
  if (visibility === "public") return true;
  if (visibility === "signed_in") return viewerIsSignedIn;
  return false;
}

export function resolveProfileAppearance(
  doc: Record<string, unknown> | null | undefined
): ProfileAppearance {
  const raw =
    doc?.appearance && typeof doc.appearance === "object"
      ? (doc.appearance as Record<string, unknown>)
      : {};
  const bannerUrl =
    typeof raw.bannerUrl === "string" && /^https?:\/\/.+/i.test(raw.bannerUrl.trim())
      ? raw.bannerUrl.trim()
      : null;
  const presetCandidate =
    typeof raw.bannerPreset === "string" ? raw.bannerPreset.trim() : "default";
  const bannerPreset = BANNER_PRESETS.some((p) => p.id === presetCandidate)
    ? presetCandidate
    : "default";
  const accentColor =
    typeof raw.accentColor === "string" &&
    /^#[0-9a-fA-F]{6}$/.test(raw.accentColor.trim())
      ? raw.accentColor.trim()
      : null;
  return { bannerUrl, bannerPreset, accentColor };
}

function validChannel(
  v: unknown,
  fallback: NotificationChannel
): NotificationChannel {
  if (v === "email" || v === "discord_dm" || v === "both" || v === "muted") {
    return v;
  }
  return fallback;
}

export function resolveNotificationPreferences(
  raw: unknown
): NotificationPreferences {
  const obj = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  return {
    securityAlerts: validChannel(obj.securityAlerts, "both"),
    tournamentUpdates: validChannel(obj.tournamentUpdates, "discord_dm"),
    systemAnnouncements: validChannel(obj.systemAnnouncements, "email"),
    newDeviceLoginEmail: obj.newDeviceLoginEmail !== false,
  };
}

export function resolveAccountBan(
  doc: Record<string, unknown> | null | undefined
): AccountBanInfo {
  const raw =
    doc?.ban && typeof doc.ban === "object"
      ? (doc.ban as Record<string, unknown>)
      : null;
  const isFlagged = Boolean(raw?.banned ?? doc?.banned);
  if (!isFlagged) {
    return {
      banned: false,
      reason: null,
      expiresAt: null,
      bannedAt: null,
      bannedBy: null,
    };
  }
  const rawExpires = raw?.expiresAt ?? doc?.banExpires ?? null;
  const expiresIso = rawExpires
    ? new Date(rawExpires as string | Date).toISOString()
    : null;
  if (expiresIso && new Date(expiresIso).getTime() <= Date.now()) {
    return {
      banned: false,
      reason: null,
      expiresAt: null,
      bannedAt: null,
      bannedBy: null,
    };
  }
  return {
    banned: true,
    reason:
      typeof (raw?.reason ?? doc?.banReason) === "string" &&
      String(raw?.reason ?? doc?.banReason).trim()
        ? String(raw?.reason ?? doc?.banReason).trim()
        : "Violation of SSE World Terms of Service.",
    expiresAt: expiresIso,
    bannedAt: raw?.bannedAt
      ? new Date(raw.bannedAt as string | Date).toISOString()
      : null,
    bannedBy: typeof raw?.bannedBy === "string" ? raw.bannedBy : null,
  };
}

export function resolveScheduledDeletion(
  raw: unknown
): ScheduledDeletionInfo | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;
  if (!obj.deleteAfter) return null;
  const delDate = new Date(obj.deleteAfter as string | Date);
  if (Number.isNaN(delDate.getTime())) return null;
  return {
    scheduledAt: obj.scheduledAt
      ? new Date(obj.scheduledAt as string | Date).toISOString()
      : new Date().toISOString(),
    deleteAfter: delDate.toISOString(),
    reason:
      typeof obj.reason === "string" && obj.reason.trim()
        ? obj.reason.trim()
        : null,
  };
}
