import AdminSidebar from "@/components/AdminSidebar";
import Breadcrumbs from "@/components/Breadcrumbs";
import { getFullUserFromRequest, isAdmin } from "@/lib/auth";
import { redirect } from "next/navigation";
import AdminLayoutContent from "@/components/admin/AdminLayoutContent";

export default async function AdminLayout({ children }) {
  // Server-side security check
  const user = await getFullUserFromRequest();
  
  if (!user || !isAdmin(user)) {
    redirect("/admin/login");
  }
  
  return (
    <div className="flex bg-[#f9fafb] min-h-screen light text-gray-900">
      <TransitionBar />
      <AdminSidebar />
      <main className="flex-1 min-w-0 transition-all duration-300 md:ml-72 ml-0 p-4 pt-20 md:p-8 w-full">
        <div className="container mx-auto max-w-full">
          <Breadcrumbs variant="admin" />
          {children}
        </div>
      </main>
    </div>
  );
}
