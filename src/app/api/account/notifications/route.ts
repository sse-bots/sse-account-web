import { NextResponse } from "next/server";
import type { Document, Filter } from "mongodb";
import { z } from "zod";
import { getAuthSession } from "@/lib/session";
import { getAuthCollections, logSecurityEvent, userDocMatch } from "@/lib/mongodb";
import { resolveNotificationPreferences } from "@/lib/account-features";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const channelEnum = z.enum(["email", "discord_dm", "both", "muted"]);

const updateSchema = z.object({
  securityAlerts: channelEnum,
  tournamentUpdates: channelEnum,
  systemAnnouncements: channelEnum,
  newDeviceLoginEmail: z.boolean(),
});

export async function GET() {
  const ctx = await getAuthSession();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json(
    { preferences: ctx.notifications },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function PATCH(req: Request) {
  const ctx = await getAuthSession();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid notification preferences." },
      { status: 400 }
    );
  }

  const clean = resolveNotificationPreferences(parsed.data);
  const { users } = await getAuthCollections();
  await users.updateOne(
    userDocMatch(ctx.userId) as unknown as Filter<Document>,
    { $set: { notificationPreferences: clean, updatedAt: new Date() } }
  );

  await logSecurityEvent({
    userId: ctx.userId,
    action: "notifications_updated",
    title: "Updated Notification Preferences",
    detail: `Security: ${clean.securityAlerts} · Tournaments: ${clean.tournamentUpdates} · New Device Email: ${clean.newDeviceLoginEmail ? "On" : "Off"}`,
    status: "info",
  });

  return NextResponse.json({ ok: true, preferences: clean });
}
