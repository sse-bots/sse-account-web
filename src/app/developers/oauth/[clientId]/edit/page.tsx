import { OAuthClientForm } from "@/components/developers/OAuthClientForm";

export default async function EditOAuthClientPage({
  params,
}: {
  params: Promise<{ clientId: string }>;
}) {
  const { clientId } = await params;
  return <OAuthClientForm editClientId={decodeURIComponent(clientId)} />;
}
