import { getFullUserFromRequest, isSuperAdmin } from "@/lib/auth";
import { redirect } from "next/navigation";
import SuperAdminClient from "./SuperAdminClient";

export const dynamic = "force-dynamic";

export default async function SuperAdminPage() {
  const user = await getFullUserFromRequest();
  if (!user || !isSuperAdmin(user)) {
    redirect("/admin");
  }

  return <SuperAdminClient currentUserId={String(user._id)} />;
}
