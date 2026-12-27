"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import { FiPower, FiMail } from "react-icons/fi";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import TransitionBar from "@/components/TransitionBar";
import Breadcrumbs from "@/components/Breadcrumbs";
import { useSettingsStore } from "@/store/settingsStore";

export default function StorefrontLayout({ children }) {
  const pathname = usePathname();
  const isAuthRoute = pathname.startsWith("/auth");
  const settings = useSettingsStore((state) => state.settings);

  // If the Super Admin has deactivated the web application, block the storefront
  if (settings?.isAppActive === false) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0c100e] text-[#f4f1ea] px-4">
        <div className="max-w-md w-full bg-[#131916] border border-[#242f2a] rounded-[2rem] p-8 sm:p-10 text-center shadow-2xl space-y-5">
          <div className="w-16 h-16 rounded-2xl bg-red-500/15 border border-red-500/30 text-red-400 flex items-center justify-center mx-auto">
            <FiPower size={28} />
          </div>
          <div className="space-y-2">
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#d4af64]">
              {settings?.siteName || "GRABSZY"}
            </p>
            <h1 className="text-2xl sm:text-3xl font-display font-bold text-white">
              {settings?.deactivatedTitle || "Service Temporarily Unavailable"}
            </h1>
            <p className="text-sm text-[#a19e95] leading-relaxed">
              {settings?.deactivatedMessage ||
                "This web application is currently deactivated. Please contact the administrator for assistance."}
            </p>
          </div>

          {settings?.supportEmail && (
            <a
              href={`mailto:${settings.supportEmail}`}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-[#f4f1ea] transition-colors"
            >
              <FiMail size={14} /> {settings.supportEmail}
            </a>
          )}

          <div className="pt-4 border-t border-[#242f2a]">
            <Link
              href="/admin/login"
              className="text-[11px] text-[#a19e95]/70 hover:text-[#d4af64] transition-colors"
            >
              Super Admin Login
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen">
      <TransitionBar />
      {!isAuthRoute && <Header />}

      <div className={`flex-1 flex flex-col ${!isAuthRoute ? 'pt-[calc(88px+env(safe-area-inset-top))] sm:pt-[116px] lg:pt-[186px]' : ''}`}>
        {pathname !== "/" && !isAuthRoute && <Breadcrumbs />}
        <main className="flex-1">
          {children}
        </main>
      </div>

      {!isAuthRoute && <Footer />}
    </div>
  );
}
