import { NextResponse } from "next/server";
import { discoverEcosystemEndpoints } from "@/lib/endpoint-discovery";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const forceRefresh = searchParams.get("refresh") === "1";

  try {
    const data = await discoverEcosystemEndpoints({ forceRefresh });
    return NextResponse.json(
      { ok: true, ...data },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate",
        },
      }
    );
  } catch (err) {
    console.error("GET /api/discovered-endpoints failed:", err);
    return NextResponse.json(
      { ok: false, error: "Could not discover ecosystem endpoints." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
