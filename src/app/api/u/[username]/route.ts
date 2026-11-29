import { NextResponse } from "next/server";
import { getPublicProfileByUsername } from "@/lib/public-profile";
import { getAuthSession } from "@/lib/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  context: { params: Promise<{ username: string }> }
) {
  const { username } = await context.params;
  const viewer = await getAuthSession().catch(() => null);
  const result = await getPublicProfileByUsername(username, {
    viewerIsSignedIn: Boolean(viewer),
    viewerUsername: viewer?.username ?? null,
  });

  if (result.status === "not_found") {
    return NextResponse.json({ error: "Profile not found." }, { status: 404 });
  }
  if (result.status === "private") {
    return NextResponse.json(
      { error: "This profile is private.", private: true },
      { status: 403 }
    );
  }
  if (result.status === "signed_in_only") {
    return NextResponse.json(
      { error: "Sign in to view this profile.", signedInOnly: true },
      { status: 401 }
    );
  }
  return NextResponse.json(
    { profile: result.profile },
    { headers: { "Cache-Control": "no-store" } }
  );
}
