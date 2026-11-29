import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import type { Document, Filter } from "mongodb";
import { z } from "zod";
import { getAuthSession } from "@/lib/session";
import {
  getAuthCollections,
  logSecurityEvent,
  userIdFilter,
} from "@/lib/mongodb";
import {
  generatePersonalApiKey,
  sanitizeApiScopes,
  serializePersonalApiKey,
} from "@/lib/server-features";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const createKeySchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Key name must be at least 2 characters.")
    .max(50),
  scopes: z.array(z.string()).min(1, "Select at least one scope."),
  expiresInDays: z.number().int().min(0).max(3650).optional().default(90),
});

export async function GET() {
  const ctx = await getAuthSession();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { personalApiKeys } = await getAuthCollections();
  const docs = await personalApiKeys
    .find({ userId: userIdFilter(ctx.userId) })
    .sort({ createdAt: -1 })
    .limit(25)
    .toArray();

  return NextResponse.json(
    { keys: docs.map(serializePersonalApiKey) },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST(req: Request) {
  const ctx = await getAuthSession();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const parsed = createKeySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid API key request." },
      { status: 400 }
    );
  }

  const { personalApiKeys } = await getAuthCollections();
  const existingCount = await personalApiKeys.countDocuments({
    userId: userIdFilter(ctx.userId),
  });
  if (existingCount >= 15) {
    return NextResponse.json(
      { error: "Maximum of 15 personal API keys reached. Revoke an unused key first." },
      { status: 400 }
    );
  }

  const scopes = sanitizeApiScopes(parsed.data.scopes);
  const { rawKey, keyPrefix, keyHash } = generatePersonalApiKey();
  const now = new Date();
  const expiresAt =
    parsed.data.expiresInDays && parsed.data.expiresInDays > 0
      ? new Date(now.getTime() + parsed.data.expiresInDays * 24 * 60 * 60 * 1000)
      : null;

  const inserted = await personalApiKeys.insertOne({
    userId: ctx.userId,
    name: parsed.data.name,
    keyPrefix,
    keyHash,
    scopes,
    expiresAt,
    lastUsedAt: null,
    createdAt: now,
  });

  const created = await personalApiKeys.findOne({ _id: inserted.insertedId });

  await logSecurityEvent({
    userId: ctx.userId,
    action: "api_key_created",
    title: "Created Personal API Key",
    detail: `${parsed.data.name} (${keyPrefix}…) · Scopes: ${scopes.join(", ")}`,
    status: "success",
  });

  return NextResponse.json(
    {
      ok: true,
      rawKey,
      key: created ? serializePersonalApiKey(created) : null,
    },
    { status: 201 }
  );
}

export async function DELETE(req: Request) {
  const ctx = await getAuthSession();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const id = (searchParams.get("id") || "").trim();
  if (!id || !ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Valid key id is required." }, { status: 400 });
  }

  const { personalApiKeys } = await getAuthCollections();
  const res = await personalApiKeys.deleteOne({
    _id: new ObjectId(id),
    userId: userIdFilter(ctx.userId),
  } as unknown as Filter<Document>);

  if (res.deletedCount > 0) {
    await logSecurityEvent({
      userId: ctx.userId,
      action: "api_key_revoked",
      title: "Revoked Personal API Key",
      detail: `Key ID ${id} permanently invalidated`,
      status: "warning",
    });
  }

  return NextResponse.json({ ok: true });
}
