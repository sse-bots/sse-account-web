import { RoleForm } from "@/components/studio/RoleForm";

export default async function EditRolePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <RoleForm editSlug={decodeURIComponent(slug)} />;
}
