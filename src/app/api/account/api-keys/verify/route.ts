import { NextResponse } from "next/server";
import type { Document, Filter } from "mongodb";
import { getAuthCollections, userDocMatch } from "@/lib/mongodb";
import { authenticatePersonalApiKey } from "@/lib/server-features";
import {
  normalizeGamingIds,
  resolveAccountBan,
  resolveNotificationPreferences,
} from "@/lib/account-features";
import { resolveUserRolesAndPermissions } from "@/lib/roles";
import { resolveAccountVerification, resolveUserBadges } from "@/lib/badges";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function handleVerify(req: Request) {
  const authHeader = (req.headers.get("authorization") || "").trim();
  const xApiKey = (req.headers.get("x-api-key") || "").trim();
  const rawKey = authHeader.toLowerCase().startsWith("bearer ")
    ? authHeader.slice(7).trim()
    : xApiKey;

  if (!rawKey) {
    return NextResponse.json(
      { error: "Provide Authorization: Bearer sse_pat_... or x-api-key header." },
      { status: 401 }
    );
  }

  const authRes = await authenticatePersonalApiKey(rawKey);
  if (!authRes.ok) {
    return NextResponse.json({ error: authRes.error }, { status: authRes.status });
  }

  const { users } = await getAuthCollections();
  const userDoc = await users.findOne(
    userDocMatch(authRes.userId) as unknown as Filter<Document>
  );
  if (!userDoc) {
    return NextResponse.json({ error: "Account not found." }, { status: 404 });
  }

  const ban = resolveAccountBan(userDoc);
  if (ban.banned) {
    return NextResponse.json(
      { error: "Account is suspended.", banned: true },
      { status: 403 }
    );
  }

  const scopeSet = new Set(authRes.scopes);
  const discordId = typeof userDoc.discordId === "string" ? userDoc.discordId : null;
  const githubId = typeof userDoc.githubId === "string" ? userDoc.githubId : null;
  const email = typeof userDoc.email === "string" ? userDoc.email : "";

  const roleState = await resolveUserRolesAndPermissions({
    storedRoles: userDoc.roles,
    discordId,
    email,
  });

  const payload: Record<string, unknown> = {
    ok: true,
    userId: String(userDoc.id || userDoc._id),
    keyName: authRes.keyName,
    scopes: authRes.scopes,
  };

  if (scopeSet.has("profile:read") || scopeSet.has("bots:sync")) {
    payload.profile = {
      name: String(userDoc.name || "User"),
      username: typeof userDoc.username === "string" ? userDoc.username : null,
      image: typeof userDoc.image === "string" ? userDoc.image : null,
      discordId,
      discordUsername:
        typeof userDoc.discordUsername === "string" ? userDoc.discordUsername : null,
      githubId,
      githubUsername:
        typeof userDoc.githubUsername === "string" ? userDoc.githubUsername : null,
      roles: roleState.roles,
      permissions: roleState.permissions,
      verification: resolveAccountVerification(userDoc.verification),
    };
  }

  if (scopeSet.has("gaming:read") || scopeSet.has("bots:sync")) {
    payload.gamingIds = normalizeGamingIds(userDoc.gamingIds);
  }

  if (scopeSet.has("badges:read")) {
    const badgeState = await resolveUserBadges({
      storedBadges: userDoc.badges,
      badgeTiers: userDoc.badgeTiers,
      pinnedBadges: userDoc.pinnedBadges,
      twoFactorEnabled: Boolean(userDoc.twoFactorEnabled),
      emailVerified: Boolean(userDoc.emailVerified),
      discordLinked: Boolean(discordId),
      githubLinked: Boolean(githubId),
      isAdmin: roleState.isAdmin,
    });
    payload.badges = badgeState.badgeSlugs;
  }

  if (scopeSet.has("notifications:read") || scopeSet.has("bots:sync")) {
    payload.notifications = resolveNotificationPreferences(
      userDoc.notificationPreferences
    );
  }

  return NextResponse.json(payload, {
    headers: { "Cache-Control": "no-store" },
  });
}

export async function GET(req: Request) {
  return handleVerify(req);
}

export async function POST(req: Request) {
  return handleVerify(req);
}
