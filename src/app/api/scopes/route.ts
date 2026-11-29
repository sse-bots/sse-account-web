import { NextResponse } from "next/server";
import { listAllScopes } from "@/lib/scopes";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const scopes = await listAllScopes({
      includeDisabled: false,
      includeAppUsage: true,
    });
    return NextResponse.json(
      { scopes },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate",
        },
      }
    );
  } catch (err) {
    console.error("GET /api/scopes failed:", err);
    return NextResponse.json(
      { error: "Could not load OAuth scopes." },
      { status: 500 }
    );
  }
}
