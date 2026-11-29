import { redirect } from "next/navigation";

export default function LegacyAdminBadgesRedirect() {
  redirect("/studio/badges");
}
