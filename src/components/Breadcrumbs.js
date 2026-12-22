"use client";

import { Suspense, useMemo } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { FiHome, FiChevronRight, FiGrid } from "react-icons/fi";

const ROUTE_LABELS = {
  // Storefront
  shop: "Shop",
  product: "Shop",
  cart: "Shopping Cart",
  checkout: "Checkout",
  wishlist: "Wishlist",
  account: "My Account",
  orders: "My Orders",
  addresses: "Saved Addresses",
  profile: "Profile",
  tickets: "Support Tickets",
  about: "About Us",
  contact: "Contact Us",
  faq: "FAQ",
  blog: "Blog",
  gallery: "Gallery",
  "privacy-policy": "Privacy Policy",
  "terms-of-service": "Terms of Service",
  "shipping-policy": "Shipping Policy",
  "returns-and-exchange": "Returns & Exchange",
  // Admin
  admin: "Dashboard",
  products: "Products",
  categories: "Categories",
  collections: "Collections",
  coupons: "Coupons",
  customers: "Customers",
  "hero-slides": "Hero Slider",
  messages: "Messages",
  subscribers: "Subscribers",
  settings: "Settings",
  blogs: "Blog Posts",
  faqs: "FAQs",
  add: "Add New",
  new: "Create New",
};

const LOWERCASE_WORDS = new Set(["and", "of", "the", "in", "for", "to", "or", "a", "an"]);

function formatSegment(segment) {
  let decoded = segment;
  try {
    decoded = decodeURIComponent(segment);
  } catch {
    decoded = segment;
  }

  return decoded
    .replace(/[-_]+/g, " ")
    .trim()
    .split(/\s+/)
    .map((word, i) => {
      const lower = word.toLowerCase();
      if (i > 0 && LOWERCASE_WORDS.has(lower)) return lower;
      return lower.charAt(0).toUpperCase() + lower.slice(1);
    })
    .join(" ");
}

function isLikelyId(segment) {
  return (
    /^[a-f0-9]{24}$/i.test(segment) ||
    /^ORD[-_]/i.test(segment) ||
    /^TKT[-_]/i.test(segment) ||
    /^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(segment)
  );
}

function shortId(id) {
  if (!id) return "";
  if (id.length <= 10) return id.toUpperCase();
  return id.slice(-6).toUpperCase();
}

function buildStorefrontCrumbs(pathname, searchParams) {
  const segments = pathname.split("/").filter(Boolean);
  const crumbs = [{ label: "Home", href: "/", isHome: true }];

  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i];
    const lower = seg.toLowerCase();
    const prev = segments[i - 1]?.toLowerCase();
    const next = segments[i + 1];

    // Collapse /checkout/success/[id] into a single final crumb (no 404 /checkout/success link)
    if (prev === "checkout" && lower === "success") {
      crumbs.push({
        label: next ? `Order Confirmed (${shortId(next)})` : "Order Confirmed",
        href: pathname,
      });
      break;
    }

    // Collapse /wishlist/share/[id] into a single final crumb (no 404 /wishlist/share link)
    if (prev === "wishlist" && lower === "share") {
      crumbs.push({
        label: "Shared Wishlist",
        href: pathname,
      });
      break;
    }

    // Map /product -> /shop
    if (i === 0 && lower === "product") {
      crumbs.push({ label: "Shop", href: "/shop" });
      continue;
    }

    // Friendly order / ticket IDs
    if (prev === "orders" && isLikelyId(seg)) {
      crumbs.push({
        label: `Order #${shortId(seg)}`,
        href: "/" + segments.slice(0, i + 1).join("/"),
      });
      continue;
    }

    if (prev === "tickets" && isLikelyId(seg)) {
      crumbs.push({
        label: `Ticket #${shortId(seg)}`,
        href: "/" + segments.slice(0, i + 1).join("/"),
      });
      continue;
    }

    const label = ROUTE_LABELS[lower] || formatSegment(seg);
    const href = "/" + segments.slice(0, i + 1).join("/");
    crumbs.push({ label, href });
  }

  // Enrich /shop with active category or search query parameter
  if (pathname === "/shop" && searchParams) {
    const category = searchParams.get("category");
    const search = searchParams.get("search");
    if (category && category.toLowerCase() !== "all") {
      crumbs.push({
        label: formatSegment(category),
        href: `/shop?category=${encodeURIComponent(category)}`,
      });
    } else if (search && search.trim()) {
      crumbs.push({
        label: `Search: "${search.trim()}"`,
        href: `/shop?search=${encodeURIComponent(search.trim())}`,
      });
    }
  }

  return crumbs;
}

function buildAdminCrumbs(pathname) {
  const segments = pathname.split("/").filter(Boolean);
  if (segments.length <= 1) return []; // Hide on /admin dashboard home

  const crumbs = [{ label: "Dashboard", href: "/admin", isHome: true }];

  for (let i = 1; i < segments.length; i++) {
    const seg = segments[i];
    const lower = seg.toLowerCase();
    const prev = segments[i - 1]?.toLowerCase();

    // Collapse /admin/<resource>/edit/[id] -> "Edit"
    if (lower === "edit" && segments[i + 1]) {
      const singularMap = {
        products: "Edit Product",
        coupons: "Edit Coupon",
        blogs: "Edit Post",
        faqs: "Edit FAQ",
      };
      crumbs.push({
        label: singularMap[prev] || "Edit",
        href: pathname,
      });
      break;
    }

    // Dynamic IDs on /admin/<resource>/[id]
    if (isLikelyId(seg)) {
      const detailMap = {
        orders: `Order #${shortId(seg)}`,
        tickets: `Ticket #${shortId(seg)}`,
        products: "Product Details",
        blogs: "Edit Post",
        faqs: "Edit FAQ",
      };
      crumbs.push({
        label: detailMap[prev] || `#${shortId(seg)}`,
        href: "/" + segments.slice(0, i + 1).join("/"),
      });
      continue;
    }

    const label = ROUTE_LABELS[lower] || formatSegment(seg);
    const href = "/" + segments.slice(0, i + 1).join("/");
    crumbs.push({ label, href });
  }

  return crumbs;
}

function BreadcrumbsInner({ items, variant = "storefront", className = "" }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const crumbs = useMemo(() => {
    if (Array.isArray(items) && items.length > 0) {
      return items.map((item, idx) => ({
        ...item,
        isHome: idx === 0 && (item.href === "/" || item.href === "/admin"),
      }));
    }
    if (variant === "admin") {
      return buildAdminCrumbs(pathname || "");
    }
    return buildStorefrontCrumbs(pathname || "/", searchParams);
  }, [items, variant, pathname, searchParams]);

  if (!crumbs || crumbs.length === 0) return null;

  const isAdmin = variant === "admin";

  // Build Schema.org BreadcrumbList JSON-LD for storefront SEO (deterministic for SSR/CSR hydration)
  const baseUrl = (
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.NEXT_PUBLIC_APP_URL ||
    "https://grabszy.com"
  ).replace(/\/$/, "");

  const jsonLd = !isAdmin
    ? {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: crumbs.map((crumb, idx) => ({
          "@type": "ListItem",
          position: idx + 1,
          name: crumb.label,
          ...(crumb.href && {
            item: `${baseUrl}${crumb.href}`,
          }),
        })),
      }
    : null;

  if (isAdmin) {
    return (
      <nav aria-label="Admin Breadcrumb" className={`mb-5 ${className}`}>
        <ol className="inline-flex items-center flex-wrap gap-1 px-3 py-1.5 rounded-xl bg-white border border-gray-200/80 shadow-xs text-xs font-medium text-gray-500">
          {crumbs.map((crumb, idx) => {
            const isLast = idx === crumbs.length - 1;
            return (
              <li key={`${crumb.href}-${idx}`} className="flex items-center gap-1 min-w-0">
                {idx > 0 && (
                  <FiChevronRight className="w-3.5 h-3.5 text-gray-300 flex-shrink-0" aria-hidden="true" />
                )}
                {!isLast ? (
                  <Link
                    href={crumb.href}
                    title={crumb.label}
                    className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg hover:bg-gray-100 hover:text-gray-900 transition-colors max-w-[180px] sm:max-w-[240px]"
                  >
                    {crumb.isHome && <FiGrid className="w-3.5 h-3.5 flex-shrink-0 text-primary" aria-hidden="true" />}
                    <span className="truncate">{crumb.label}</span>
                  </Link>
                ) : (
                  <span
                    aria-current="page"
                    title={crumb.label}
                    className="inline-flex items-center px-2 py-1 rounded-lg bg-primary/10 text-primary font-semibold max-w-[200px] sm:max-w-[320px] truncate"
                  >
                    {crumb.label}
                  </span>
                )}
              </li>
            );
          })}
        </ol>
      </nav>
    );
  }

  return (
    <div className={`w-full bg-bg-surface/75 backdrop-blur-md border-b border-border-main/80 ${className}`}>
      {jsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      )}
      <div className="container mx-auto px-4 md:px-8 py-2.5">
        <nav aria-label="Breadcrumb">
          <ol className="flex items-center gap-1 text-xs sm:text-sm text-text-muted overflow-x-auto flex-nowrap md:flex-wrap scroll-smooth scrollbar-hide">
            {crumbs.map((crumb, idx) => {
              const isLast = idx === crumbs.length - 1;
              return (
                <li
                  key={`${crumb.href || crumb.label}-${idx}`}
                  className="flex items-center gap-1 flex-shrink-0"
                >
                  {idx > 0 && (
                    <FiChevronRight
                      className="w-3.5 h-3.5 text-text-muted/45 flex-shrink-0"
                      aria-hidden="true"
                    />
                  )}
                  {!isLast && crumb.href ? (
                    <Link
                      href={crumb.href}
                      title={crumb.label}
                      className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg text-text-muted hover:text-primary hover:bg-primary/8 transition-colors max-w-[160px] sm:max-w-[240px]"
                    >
                      {crumb.isHome && (
                        <FiHome className="w-3.5 h-3.5 flex-shrink-0" aria-hidden="true" />
                      )}
                      <span className="truncate">{crumb.label}</span>
                    </Link>
                  ) : (
                    <span
                      aria-current="page"
                      title={crumb.label}
                      className="inline-flex items-center px-2.5 py-1 rounded-lg bg-primary/10 text-primary font-semibold border border-primary/15 max-w-[180px] sm:max-w-[280px] md:max-w-[420px] truncate"
                    >
                      {crumb.label}
                    </span>
                  )}
                </li>
              );
            })}
          </ol>
        </nav>
      </div>
    </div>
  );
}

export default function Breadcrumbs(props) {
  return (
    <Suspense
      fallback={
        props.variant === "admin" ? null : (
          <div className="w-full bg-bg-surface/75 border-b border-border-main/80">
            <div className="container mx-auto px-4 md:px-8 py-2.5">
              <div className="h-6 w-48 rounded-lg bg-bg-section/40 animate-pulse" />
            </div>
          </div>
        )
      }
    >
      <BreadcrumbsInner {...props} />
    </Suspense>
  );
}
