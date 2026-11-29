import { ScopeForm } from "@/components/studio/ScopeForm";

export default async function EditScopePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <ScopeForm editSlug={decodeURIComponent(slug)} />;
}
