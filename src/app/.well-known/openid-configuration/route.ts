import { oauthProviderOpenIdConfigMetadata } from "@better-auth/oauth-provider";
import { getLiveAuth } from "@/lib/auth";
import { getMongoClient } from "@/lib/mongodb";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  await getMongoClient().catch(() => {});
  const liveAuth = await getLiveAuth();
  const handler = oauthProviderOpenIdConfigMetadata(liveAuth as never, {
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Cache-Control": "no-store",
    },
  });
  return handler(request);
}
