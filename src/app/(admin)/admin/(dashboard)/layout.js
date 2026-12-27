import { getFullUserFromRequest, isAdmin, isSuperAdmin } from "@/lib/auth";
import { getSiteSettings } from "@/lib/getSettings";
import { redirect } from "next/navigation";
import Link from "next/link";
import AdminLayoutContent from "@/components/admin/AdminLayoutContent";

export default async function AdminLayout({ children }) {
  // Server-side security check
  const user = await getFullUserFromRequest();

  if (!user || !isAdmin(user)) {
    redirect("/admin/login");
  }

  // If the web app is deactivated by Super Admin, only Super Admins may access the panel
  const settings = await getSiteSettings();
  if (settings?.isAppActive === false && !isSuperAdmin(user)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-950 text-white px-4">
        <div className="max-w-md w-full bg-gray-900 border border-gray-800 rounded-3xl p-8 text-center shadow-2xl space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-red-500/15 border border-red-500/30 text-red-400 flex items-center justify-center mx-auto text-xl font-bold">
            !
          </div>
          <h1 className="text-2xl font-display font-bold">Application Deactivated</h1>
          <p className="text-sm text-gray-400 leading-relaxed">
            This web application has been deactivated by the Super Admin. Admin panel access is paused until reactivated.
          </p>
          <div className="pt-2">
            <Link
              href="/admin/login"
              className="inline-block px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-bold text-white transition-colors"
            >
              Switch Account
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return <AdminLayoutContent>{children}</AdminLayoutContent>;
}
