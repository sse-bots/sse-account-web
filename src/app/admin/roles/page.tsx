import { redirect } from "next/navigation";

export default function LegacyAdminRolesRedirect() {
  redirect("/studio/roles");
}
