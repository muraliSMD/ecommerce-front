"use client";

import Link from "next/link";
import { Facebook, Instagram } from "lucide-react";
import { useSettingsStore } from "@/store/settingsStore";
import usePwaInstall from "@/hooks/usePwaInstall";
import { FiDownload, FiMail, FiPhone, FiMapPin } from "react-icons/fi";
import Image from "next/image";

export default function Footer() {
  const settings = useSettingsStore((state) => state.settings);
  const { isInstallable, install } = usePwaInstall();
  const pwaEnabled = settings.appLinks?.pwaEnabled ?? true;

  return (
    <footer className="relative bg-[#0d1613] text-[#e7e2d9] mt-16 pt-16 md:pt-20 pb-10 overflow-hidden border-t border-[#b88b3b]/25">
      {/* Subtle Ambient Gold & Emerald Glow */}
      <div className="absolute top-0 left-0 w-full h-px bg-gradient-to-r from-transparent via-[#d4af64]/50 to-transparent" />
      <div className="absolute -top-40 -right-40 w-96 h-96 bg-[#b88b3b]/10 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-[#0f4c3a]/25 rounded-full blur-[120px] pointer-events-none" />

      <div className="container mx-auto px-6 md:px-10 relative z-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 lg:gap-8 mb-14">
          {/* Brand Column */}
          <div className="lg:col-span-4 space-y-5">
            <Link href="/" className="group inline-flex items-center gap-3">
              {settings?.logo ? (
                <div className="relative h-20 w-56 sm:h-24 sm:w-64">
                  <Image
                    src={settings.logo}
                    alt={settings.siteName || "Logo"}
                    fill
                    sizes="(max-width: 640px) 224px, 256px"
                    priority
                    className="object-contain object-left"
                  />
                </div>
              ) : (
                <span className="text-3xl font-display font-semibold tracking-tight text-white">
                  {settings?.siteName || "GRABSZY"}
                  <span className="text-[#d4af64]">.</span>
                </span>
              )}
            </Link>

            <p className="text-[#a9b5ae] leading-relaxed text-sm max-w-sm">
              Curating refined ethnic &amp; contemporary fashion since 2024. Crafted for timeless elegance, everyday comfort, and conscious living.
            </p>

            <div className="flex gap-3 pt-1">
              {(() => {
                const igHandle = (settings?.marketing?.instagramHandle || "").trim().replace(/^@+/, "");
                const igHref =
                  (settings?.marketing?.instagramUrl || "").trim() ||
                  (igHandle ? `https://www.instagram.com/${igHandle}/` : "");
                const fbHref = (settings?.marketing?.facebookUrl || "").trim();

                const socials = [
                  fbHref ? { Icon: Facebook, href: fbHref, label: "Facebook" } : null,
                  igHref ? { Icon: Instagram, href: igHref, label: "Instagram" } : null,
                ].filter(Boolean);

                return socials.map((social, i) => (
                  <a
                    key={i}
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-10 h-10 rounded-full bg-white/5 border border-white/15 flex items-center justify-center text-[#d4af64] hover:text-[#0d1613] hover:bg-[#d4af64] hover:border-[#d4af64] transition-all"
                    aria-label={social.label}
                  >
                    <social.Icon size={17} />
                  </a>
                ));
              })()}
            </div>
          </div>

          {/* Shop Links */}
          <div className="lg:col-span-2">
            <h4 className="text-xs font-bold uppercase tracking-[0.2em] text-[#d4af64] mb-5">
              Explore
            </h4>
            <ul className="space-y-3 text-[#b7c2bc] text-sm">
              <li>
                <Link href="/shop" className="hover:text-white hover:translate-x-1 transition-all inline-block">
                  Shop All
                </Link>
              </li>
              <li>
                <Link href="/gallery" className="hover:text-white hover:translate-x-1 transition-all inline-block">
                  Lookbook Gallery
                </Link>
              </li>
              <li>
                <Link href="/blog" className="hover:text-white hover:translate-x-1 transition-all inline-block">
                  Fashion Journal
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-white hover:translate-x-1 transition-all inline-block">
                  Our Story
                </Link>
              </li>
              <li>
                <Link href="/faq" className="hover:text-white hover:translate-x-1 transition-all inline-block">
                  FAQs
                </Link>
              </li>
            </ul>
          </div>

          {/* Customer Care */}
          <div className="lg:col-span-3">
            <h4 className="text-xs font-bold uppercase tracking-[0.2em] text-[#d4af64] mb-5">
              Customer Care
            </h4>
            <ul className="space-y-3 text-[#b7c2bc] text-sm">
              <li>
                <Link href="/account/orders" className="hover:text-white hover:translate-x-1 transition-all inline-block">
                  Track Your Order
                </Link>
              </li>
              <li>
                <Link href="/shipping-policy" className="hover:text-white hover:translate-x-1 transition-all inline-block">
                  Shipping Policy
                </Link>
              </li>
              <li>
                <Link href="/returns-and-exchange" className="hover:text-white hover:translate-x-1 transition-all inline-block">
                  Returns &amp; Exchanges
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-white hover:translate-x-1 transition-all inline-block">
                  Contact Concierge
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact Column */}
          <div className="lg:col-span-3 space-y-4">
            <h4 className="text-xs font-bold uppercase tracking-[0.2em] text-[#d4af64] mb-5">
              {settings?.siteName || "GRABSZY"} Boutique
            </h4>
            <div className="space-y-3 text-sm text-[#b7c2bc]">
              <p className="flex items-start gap-2.5 leading-relaxed whitespace-pre-line">
                <FiMapPin className="text-[#d4af64] flex-shrink-0 mt-1" size={15} />
                <span>{settings?.address || "54/1 Ottar Street\nOmalur, Salem 636455"}</span>
              </p>
              {settings?.supportPhone && (
                <a
                  href={`tel:${settings.supportPhone}`}
                  className="flex items-center gap-2.5 hover:text-white transition-colors"
                >
                  <FiPhone className="text-[#d4af64] flex-shrink-0" size={15} />
                  <span>{settings.supportPhone}</span>
                </a>
              )}
              <a
                href={`mailto:${settings?.supportEmail || "support@grabszy.com"}`}
                className="flex items-center gap-2.5 text-white font-medium hover:text-[#d4af64] transition-colors"
              >
                <FiMail className="text-[#d4af64] flex-shrink-0" size={15} />
                <span>{settings?.supportEmail || "support@grabszy.com"}</span>
              </a>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-8 border-t border-white/10 flex flex-col lg:flex-row justify-between items-center gap-6 text-xs text-[#8f9d95]">
          <p>
            © {new Date().getFullYear()} {settings?.siteName || "GRABSZY"}. All rights reserved.
          </p>

          {/* Accepted Payment Badges */}
          <div className="flex flex-wrap items-center justify-center gap-2">
            {["UPI", "GPay", "PhonePe", "Razorpay", "Cards", "COD"].map((badge) => (
              <span
                key={badge}
                className="px-2.5 py-1 rounded-md bg-white/[0.06] border border-white/10 text-[10px] font-bold tracking-wider text-[#cfd8d2]"
              >
                {badge}
              </span>
            ))}
          </div>

          <div className="flex flex-wrap gap-6 items-center justify-center">
            {isInstallable && pwaEnabled && (
              <button
                type="button"
                onClick={install}
                className="flex items-center gap-2 text-[#d4af64] hover:text-white font-bold transition-all px-3.5 py-1.5 rounded-full bg-white/5 hover:bg-white/10 border border-[#d4af64]/30"
              >
                <FiDownload size={14} />
                <span>Install App</span>
              </button>
            )}
            <Link href="/privacy-policy" className="hover:text-white transition-colors">
              Privacy Policy
            </Link>
            <Link href="/terms-of-service" className="hover:text-white transition-colors">
              Terms of Service
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
