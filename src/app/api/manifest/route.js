import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import Settings from "@/models/Settings";

export const dynamic = "force-dynamic";

function buildSquarePngIcon(url, size) {
  if (!url || typeof url !== "string") return null;
  const trimmed = url.trim();
  if (!trimmed) return null;

  // Convert Cloudinary logo/favicon into a crisp square PNG icon for Android/iOS home screens
  if (trimmed.includes("res.cloudinary.com") && trimmed.includes("/image/upload/")) {
    const marker = "/image/upload/";
    const idx = trimmed.indexOf(marker);
    const prefix = trimmed.slice(0, idx + marker.length);
    const rest = trimmed.slice(idx + marker.length);
    const cleanedRest = /^(f_|q_|w_|h_|c_|dpr_|b_)[^/]+\//.test(rest)
      ? rest.replace(/^[^/]+\//, "")
      : rest;
    return `${prefix}f_png,w_${size},h_${size},c_pad,b_white/${cleanedRest}`;
  }

  return trimmed;
}

export async function GET() {
  let settings = {};
  try {
    await dbConnect();
    const doc = await Settings.findOne().lean();
    if (doc) settings = doc;
  } catch (error) {
    console.error("Failed to load settings for manifest:", error.message);
  }

  const brandName = (settings.siteName || "GRABSZY").trim();
  const description =
    settings.seo?.metaDescription ||
    `Experience online shopping with ${brandName}.`;

  // Prefer uploaded logo (or favicon) for mobile app icon, with static fallback
  const iconSource = settings.logo?.trim() || settings.favicon?.trim() || "";
  const icon192 = buildSquarePngIcon(iconSource, 192) || "/icons/icon-192x192.png";
  const icon512 = buildSquarePngIcon(iconSource, 512) || "/icons/icon-512x512.png";

  const manifest = {
    name: settings.seo?.metaTitle || brandName,
    short_name: brandName.slice(0, 18),
    description,
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#ffffff",
    theme_color: "#0f4c3a",
    icons: [
      {
        src: icon192,
        sizes: "192x192",
        type: "image/png",
        purpose: "any maskable",
      },
      {
        src: icon512,
        sizes: "512x512",
        type: "image/png",
        purpose: "any maskable",
      },
    ],
  };

  return new NextResponse(JSON.stringify(manifest), {
    status: 200,
    headers: {
      "Content-Type": "application/manifest+json; charset=utf-8",
      "Cache-Control": "no-store, max-age=0",
    },
  });
}
