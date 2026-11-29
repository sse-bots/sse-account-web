import type { Document } from "mongodb";
import { getAuthCollections, userIdFilter } from "./mongodb";
import { RoleBadge, resolveUserRolesAndPermissions } from "./roles";
import {
  AccountVerification,
  UserBadgeItem,
  resolveAccountVerification,
  resolveUserBadges,
} from "./badges";
import {
  GamingIds,
  ProfileAppearance,
  ProfilePrivacy,
  canViewSection,
  hasAnyGamingId,
  normalizeGamingIds,
  resolveProfileAppearance,
  resolveProfilePrivacy,
} from "./account-features";

export interface PublicUserProfile {
  name: string;
  username: string;
  bio: string | null;
  image: string | null;
  emailVerified: boolean;
  twoFactorEnabled: boolean;
  showPublicBadges: boolean;
  showGamingIds: boolean;
  privacy: ProfilePrivacy;
  appearance: ProfileAppearance;
  gamingIds: GamingIds | null;
  verification: AccountVerification;
  role: string;
  roleDetails: RoleBadge[];
  badges: UserBadgeItem[];
  allBadges: UserBadgeItem[];
  totalBadgesCatalog: number;
  socials: {
    discord: { username: string | null; id: string } | null;
    github: { username: string | null; url: string | null } | null;
  };
  joinedAt: string | null;
}

export type PublicProfileLookupResult =
  | { status: "ok"; profile: PublicUserProfile }
  | { status: "signed_in_only"; username: string }
  | { status: "private"; username: string }
  | { status: "not_found" };

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function normalizeLookupUsername(raw: string): string {
  let decoded = raw;
  try {
    decoded = decodeURIComponent(raw);
  } catch {
    // keep raw if malformed URI encoding
  }
  return decoded.trim().replace(/^@+/, "").toLowerCase();
}

export async function getPublicProfileByUsername(
  rawUsername: string,
  opts?: { viewerIsSignedIn?: boolean; viewerUsername?: string | null }
): Promise<PublicProfileLookupResult> {
  const normalized = normalizeLookupUsername(rawUsername);
  if (!normalized || !/^[a-z0-9._-]{2,32}$/.test(normalized)) {
    return { status: "not_found" };
  }

  const { users, accounts, twoFactors } = await getAuthCollections();

  let userDoc: Document | null = await users.findOne({ username: normalized });
  if (!userDoc) {
    userDoc = await users.findOne({
      username: { $regex: `^${escapeRegex(normalized)}$`, $options: "i" },
    });
  }

  if (!userDoc) {
    return { status: "not_found" };
  }

  const resolvedUsername = String(userDoc.username || normalized);
  const viewerIsSignedIn = Boolean(opts?.viewerIsSignedIn);
  const isOwner = Boolean(
    opts?.viewerUsername &&
      opts.viewerUsername.toLowerCase() === resolvedUsername.toLowerCase()
  );

  const privacy = resolveProfilePrivacy(userDoc);

  if (!isOwner) {
    if (privacy.profile === "private") {
      return { status: "private", username: resolvedUsername };
    }
    if (privacy.profile === "signed_in" && !viewerIsSignedIn) {
      return { status: "signed_in_only", username: resolvedUsername };
    }
  }

  const allUserIds = [
    userDoc._id ? String(userDoc._id) : null,
    typeof userDoc.id === "string" ? userDoc.id : null,
  ];

  const [userAccounts, twoFactorDoc] = await Promise.all([
    accounts.find({ userId: userIdFilter(...allUserIds) }).toArray(),
    twoFactors.findOne({ userId: userIdFilter(...allUserIds) }),
  ]);

  const discordAccount = userAccounts.find((a) => a.providerId === "discord");
  const githubAccount = userAccounts.find((a) => a.providerId === "github");

  const discordId = discordAccount?.accountId
    ? String(discordAccount.accountId)
    : typeof userDoc.discordId === "string" && userDoc.discordId
      ? userDoc.discordId
      : null;
  const discordUsername =
    typeof userDoc.discordUsername === "string" && userDoc.discordUsername
      ? userDoc.discordUsername
      : null;

  const githubId = githubAccount?.accountId
    ? String(githubAccount.accountId)
    : typeof userDoc.githubId === "string" && userDoc.githubId
      ? userDoc.githubId
      : null;
  const githubUsername =
    typeof userDoc.githubUsername === "string" && userDoc.githubUsername
      ? userDoc.githubUsername
      : null;

  const email = typeof userDoc.email === "string" ? userDoc.email : "";
  const emailVerified = Boolean(userDoc.emailVerified);
  const twoFactorEnabled = Boolean(
    userDoc.twoFactorEnabled ?? (twoFactorDoc && twoFactorDoc.verified !== false)
  );

  const roleState = await resolveUserRolesAndPermissions({
    storedRoles: userDoc.roles,
    discordId,
    email,
  });

  const badgeState = await resolveUserBadges({
    storedBadges: userDoc.badges,
    badgeTiers: userDoc.badgeTiers,
    pinnedBadges: userDoc.pinnedBadges,
    twoFactorEnabled,
    emailVerified,
    discordLinked: Boolean(discordId),
    githubLinked: Boolean(githubId),
    isAdmin: roleState.isAdmin,
  });

  const showSocials = isOwner || canViewSection(privacy.socials, viewerIsSignedIn);
  const showBadges = isOwner || canViewSection(privacy.badges, viewerIsSignedIn);
  const showGaming = isOwner || canViewSection(privacy.gaming, viewerIsSignedIn);
  const verification = resolveAccountVerification(userDoc.verification);
  const appearance = resolveProfileAppearance(userDoc);
  const rawGaming = normalizeGamingIds(userDoc.gamingIds);

  return {
    status: "ok",
    profile: {
      name: String(userDoc.name || resolvedUsername || "SSE Member"),
      username: resolvedUsername,
      bio: typeof userDoc.bio === "string" && userDoc.bio.trim() ? userDoc.bio : null,
      image: typeof userDoc.image === "string" && userDoc.image.trim() ? userDoc.image : null,
      emailVerified,
      twoFactorEnabled,
      showPublicBadges: showBadges,
      showGamingIds: showGaming && hasAnyGamingId(rawGaming),
      privacy,
      appearance,
      gamingIds: showGaming && hasAnyGamingId(rawGaming) ? rawGaming : null,
      verification,
      role: roleState.primaryRole,
      roleDetails: roleState.roleDetails,
      badges: showBadges ? badgeState.earnedBadges : [],
      allBadges: showBadges ? badgeState.allBadges : [],
      totalBadgesCatalog: badgeState.allBadges.length,
      socials: {
        discord:
          showSocials && discordId
            ? { username: discordUsername, id: discordId }
            : null,
        github:
          showSocials && githubId
            ? {
                username: githubUsername,
                url: githubUsername
                  ? `https://github.com/${encodeURIComponent(githubUsername)}`
                  : null,
              }
            : null,
      },
      joinedAt: userDoc.createdAt
        ? new Date(userDoc.createdAt as string | Date).toISOString()
        : null,
    },
  };
}
