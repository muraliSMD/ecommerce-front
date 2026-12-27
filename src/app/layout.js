import "../styles/globals.css";
import { Toaster } from "react-hot-toast";
import QueryProvider from "./QueryProvider";
import { Cormorant_Garamond, Plus_Jakarta_Sans } from "next/font/google";
import SettingsInitializer from "@/components/SettingsInitializer";
import GlobalOverlays from "@/components/GlobalOverlays";
import { ThemeProvider } from "@/components/ThemeProvider";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-display-serif",
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans-ui",
});

import { getSiteSettings } from "@/lib/getSettings";
import ScriptManager from "@/components/ScriptManager";
import { OrganizationJsonLd, WebSiteJsonLd } from "@/components/JsonLd";
import PwaManager from "@/components/PwaManager";

export async function generateMetadata() {
  const settings = await getSiteSettings();
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://grabszy.com";
  
  const brandName = settings.siteName || "GRABSZY";
  const rawAppIcon = settings.logo?.trim() || settings.favicon?.trim() || "";
  const appleTouchIcon =
    rawAppIcon.includes("res.cloudinary.com") && rawAppIcon.includes("/image/upload/")
      ? rawAppIcon.replace("/image/upload/", "/image/upload/f_png,w_180,h_180,c_pad,b_white/")
      : rawAppIcon || "/icons/icon-192x192.png";

  return {
    title: settings.seo?.metaTitle || `${brandName} | Premium Clothing & Lifestyle`,
    description: settings.seo?.metaDescription || `Experience the next generation of online shopping with ${brandName}.`,
    keywords: settings.seo?.metaKeywords || "fashion, clothing, premium, ecommerce",
    alternates: {
      canonical: siteUrl,
    },
    manifest: '/api/manifest',
    appleWebApp: {
      capable: true,
      title: brandName,
      statusBarStyle: 'default',
    },
    icons: {
      icon: settings.favicon || settings.logo || '/favicon.ico',
      apple: appleTouchIcon,
    },
    openGraph: {
      title: settings.seo?.metaTitle,
      description: settings.seo?.metaDescription,
      url: siteUrl,
      siteName: settings.siteName || "GRABSZY",
      images: [
        {
          url: settings.seo?.ogImage || `${siteUrl}/og-image.jpg`,
          width: 1200,
          height: 630,
        },
      ],
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title: settings.seo?.metaTitle,
      description: settings.seo?.metaDescription,
      images: [settings.seo?.ogImage || `${siteUrl}/og-image.jpg`],
    },
  };
}

export function generateViewport() {
  return {
    width: 'device-width',
    initialScale: 1,
    viewportFit: 'cover',
    themeColor: [
      { media: '(prefers-color-scheme: light)', color: '#faf8f5' },
      { media: '(prefers-color-scheme: dark)', color: '#0c100e' },
    ],
  };
}

export default async function RootLayout({ children }) {  
    const settings = await getSiteSettings();
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://grabszy.com";

    return (
    <html lang="en" suppressHydrationWarning={true}>
      <head>
        <link rel="preconnect" href="https://res.cloudinary.com" />
        <link rel="dns-prefetch" href="https://res.cloudinary.com" />
        <link rel="preconnect" href="https://api.razorpay.com" />
        <link rel="dns-prefetch" href="https://api.razorpay.com" />
      </head>
      <body className={`${cormorant.variable} ${plusJakarta.variable} font-sans bg-bg-main min-h-screen antialiased`} suppressHydrationWarning={true}>
        <ScriptManager scripts={settings.scripts} />
        <ThemeProvider>
          <QueryProvider>
            <SettingsInitializer initialSettings={settings} />
            <PwaManager />
            <GlobalOverlays />
            <OrganizationJsonLd 
              siteName={settings.siteName || "GRABSZY"}
              logo={settings.logo || `${siteUrl}/logo.png`}
              url={siteUrl}
              supportEmail={settings.supportEmail}
            />
            <WebSiteJsonLd 
              siteName={settings.siteName || "GRABSZY"}
              url={siteUrl}
            />
            {children}
            <Toaster position="top-right" />   
          </QueryProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
