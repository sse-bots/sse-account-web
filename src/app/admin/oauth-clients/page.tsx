import { redirect } from "next/navigation";

export default function LegacyAdminOAuthRedirect() {
  redirect("/developers/oauth");
}
