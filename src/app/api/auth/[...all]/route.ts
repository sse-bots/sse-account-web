import type { NextRequest } from "next/server";
import { getLiveAuth } from "@/lib/auth";
import { toNextJsHandler } from "better-auth/next-js";
import { getMongoClient } from "@/lib/mongodb";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  await getMongoClient();
  const liveAuth = await getLiveAuth();
  return toNextJsHandler(liveAuth).GET(req);
}

export async function POST(req: NextRequest) {
  await getMongoClient();
  const liveAuth = await getLiveAuth();
  return toNextJsHandler(liveAuth).POST(req);
}
