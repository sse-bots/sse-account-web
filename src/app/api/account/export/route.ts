import { NextResponse } from "next/server";
import { getAuthSession, getConnectedAppsForUser } from "@/lib/session";
import { getAuthCollections, serializeDoc, userIdFilter } from "@/lib/mongodb";
import { serializePersonalApiKey } from "@/lib/server-features";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const ctx = await getAuthSession();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { securityLogs, personalApiKeys } = await getAuthCollections();
  const [connectedApps, recentLogs, apiKeys] = await Promise.all([
    getConnectedAppsForUser(ctx.userId),
    securityLogs
      .find({ userId: userIdFilter(ctx.userId) })
      .sort({ createdAt: -1 })
      .limit(50)
      .toArray(),
    personalApiKeys
      .find({ userId: userIdFilter(ctx.userId) })
      .sort({ createdAt: -1 })
      .toArray(),
  ]);

  const payload = {
    exportedAt: new Date().toISOString(),
    profile: {
      userId: ctx.userId,
      name: ctx.name,
      username: ctx.username,
      email: ctx.email,
      emailVerified: ctx.emailVerified,
      bio: ctx.bio,
      image: ctx.image,
      gamingIds: ctx.gamingIds,
      privacy: ctx.privacy,
      appearance: ctx.appearance,
      notifications: ctx.notifications,
      createdAt: ctx.createdAt,
    },
    security: {
      twoFactorEnabled: ctx.twoFactorEnabled,
      passkeyCount: ctx.passkeyCount,
      hasPassword: ctx.hasPassword,
      lastLoginMethod: ctx.lastLoginMethod,
      securityScore: ctx.securityScore,
      scheduledDeletion: ctx.scheduledDeletion,
    },
    connections: ctx.linkedAccounts,
    connectedApps,
    personalApiKeys: apiKeys.map(serializePersonalApiKey),
    verification: ctx.verification,
    roles: ctx.roles,
    permissions: ctx.permissions,
    badges: ctx.badges,
    recentSecurityActivity: recentLogs.map((l) =>
      serializeDoc({
        action: String(l.action || ""),
        title: String(l.title || ""),
        detail: String(l.detail || ""),
        createdAt: l.createdAt || null,
      })
    ),
  };

  return new NextResponse(JSON.stringify(payload, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="sse-account-export-${ctx.userId.slice(0, 8)}.json"`,
      "Cache-Control": "no-store",
    },
  });
}
