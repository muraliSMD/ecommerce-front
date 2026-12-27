import dbConnect from "@/lib/db";
import Product from "@/models/Product";
import "@/models/Category";
import ProductDetails from "./ProductDetails";
import ProductJsonLd from "@/components/ProductJsonLd";
import { notFound } from "next/navigation";
import { getSiteSettings } from "@/lib/getSettings";

// Always render fresh product price, stock, variants, and images on every request
export const dynamic = "force-dynamic";

export async function generateMetadata({ params, searchParams }) {
  const { slug } = await params;
  const { color, size, length, nSize } = await searchParams;

  await dbConnect();
  const product = await Product.findOne({ slug }).select("name description images variants price mrp discount").lean();

  if (!product) return { title: "Product Not Found" };

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://grabszy.com";
  const plainDescription = product.description?.replace(/<[^>]*>?/gm, '').substring(0, 160) || "";
  
  // Find matching variant if params exist
  let variant = null;
  if (color || size || length || nSize) {
    variant = product.variants?.find(v => 
      (!color || v.color === color) && 
      (!size || v.size === size) && 
      (!length || v.length === length) &&
      (!nSize || v.nSize === nSize)
    );
  }

  // Determine share image: variant image -> first product image -> fallback
  const shareImage = variant?.images?.[0] || product.images?.[0] || `${siteUrl}/og-image.jpg`;
  
  const settings = await getSiteSettings();
  const brandName = settings.siteName || "GRABSZY";
  const variantText = variant ? ` (${variant.color || ''}${variant.size ? ` ${variant.size}` : ''}${variant.length ? ` ${variant.length}` : ''}${variant.nSize ? ` ${variant.nSize}` : ''})` : '';
  const title = `${product.name}${variantText} | ${brandName}`;

  // Dynamic OG image URL
  const ogImageUrl = `${siteUrl}/api/og/product?name=${encodeURIComponent(product.name)}&price=${product.price}&image=${encodeURIComponent(shareImage)}`;

  return {
    title,
    description: plainDescription,
    alternates: {
      canonical: `${siteUrl}/product/${slug}`,
    },
    openGraph: {
      title,
      description: plainDescription,
      url: `${siteUrl}/product/${slug}${color ? `?color=${color}` : ''}`,
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
        },
      ],
      type: 'article',
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description: plainDescription,
      images: [ogImageUrl],
    },
  };
}

export default async function Page({ params }) {
  const { slug } = await params;
  await dbConnect();
  
  const product = await Product.findOne({ slug })
    .populate("category")
    .populate("reviews")
    .lean();

  if (!product) {
    notFound();
  }

  let serializedProduct = null;
  try {
    serializedProduct = JSON.parse(JSON.stringify(product));
  } catch (err) {
    console.error("Serialization Error for product:", slug, err);
    notFound();
  }
  const settings = await getSiteSettings();
  const brandName = settings.siteName || "GRABSZY";
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://grabszy.com";

  return (
    <>
      <ProductJsonLd
        product={serializedProduct}
        url={`${siteUrl}/product/${slug}`}
        brandName={brandName}
        currency={settings.currency || "INR"}
      />
      <ProductDetails initialProduct={serializedProduct} />
    </>
  );
}
