import { EmailClientForm } from "@/components/developers/EmailClientForm";

export default async function EditEmailClientPage({
  params,
}: {
  params: Promise<{ clientId: string }>;
}) {
  const { clientId } = await params;
  return <EmailClientForm editClientId={decodeURIComponent(clientId)} />;
}
