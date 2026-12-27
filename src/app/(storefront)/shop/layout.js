import { getSiteSettings } from "@/lib/getSettings";

export async function generateMetadata() {
  const settings = await getSiteSettings();
  const brandName = settings.siteName || "GRABSZY";
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://grabszy.com";

  return {
    title: `Shop All Products | ${brandName}`,
    description:
      settings.seo?.metaDescription ||
      "Browse our premium collection of clothing and lifestyle essentials. High-quality fashion delivered to your doorstep.",
    alternates: {
      canonical: `${siteUrl}/shop`,
    },
  };
}

export default function ShopLayout({ children }) {
  return <>{children}</>;
}
