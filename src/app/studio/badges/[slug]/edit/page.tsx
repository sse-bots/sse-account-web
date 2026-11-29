import { BadgeForm } from "@/components/studio/BadgeForm";

export default async function EditBadgePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <BadgeForm editSlug={decodeURIComponent(slug)} />;
}
