/**
 * Custom Next.js Image Loader
 *
 * Bypasses Next.js's server-side `/_next/image` proxy (which causes slow
 * Lambda cold starts & double-proxying on AWS Amplify/serverless) and loads
 * responsive WebP/AVIF images directly from Cloudinary's global CDN edge.
 */
export default function cloudinaryLoader({ src, width, quality }) {
  if (!src || typeof src !== "string") return src;

  const trimmed = src.trim();
  const q = quality || "auto:good";

  // 1. Cloudinary URLs — deliver directly from Cloudinary CDN at exact responsive width
  if (trimmed.includes("res.cloudinary.com") && trimmed.includes("/image/upload/")) {
    const marker = "/image/upload/";
    const idx = trimmed.indexOf(marker);
    const prefix = trimmed.slice(0, idx + marker.length);
    const rest = trimmed.slice(idx + marker.length);

    // Strip any existing single transformation segment (e.g. f_auto,q_auto:good,c_limit,w_600/)
    // so Next.js srcSet widths always apply cleanly without duplicate transforms
    const cleanedRest = /^(f_|q_|w_|h_|c_|dpr_)[^/]+\//.test(rest)
      ? rest.replace(/^[^/]+\//, "")
      : rest;

    return `${prefix}f_auto,q_${q},c_limit,w_${width}/${cleanedRest}`;
  }

  // 2. Unsplash URLs — use Unsplash's native CDN resizing & WebP delivery
  if (trimmed.includes("images.unsplash.com")) {
    try {
      const url = new URL(trimmed);
      url.searchParams.set("auto", "format");
      url.searchParams.set("w", String(width));
      url.searchParams.set("q", String(quality || 75));
      return url.toString();
    } catch {
      return trimmed;
    }
  }

  // 3. Local static assets (/uploads/..., /placeholder.png, data:, blob:)
  return trimmed;
}
