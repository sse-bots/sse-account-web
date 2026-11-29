import { NextResponse } from "next/server";
import { getSseEcosystemApps } from "@/lib/ecosystem-apps";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const apps = await getSseEcosystemApps();
  return NextResponse.json(
    { apps },
    {
      status: 200,
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate",
      },
    }
  );
}
