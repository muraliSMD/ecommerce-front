/**
 * Lightweight neutral SVG shimmer placeholder for next/image blurDataURL
 */
const shimmerSvg = `
<svg width="400" height="500" version="1.1" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="g">
      <stop stop-color="#f3f1ec" offset="20%" />
      <stop stop-color="#e8e4dc" offset="50%" />
      <stop stop-color="#f3f1ec" offset="70%" />
    </linearGradient>
  </defs>
  <rect width="400" height="500" fill="#f3f1ec" />
  <rect width="400" height="500" fill="url(#g)" />
</svg>`;

export const BLUR_DATA_URL = `data:image/svg+xml;base64,${
  typeof window === "undefined"
    ? Buffer.from(shimmerSvg).toString("base64")
    : btoa(shimmerSvg)
}`;

/**
 * Injects Cloudinary automatic format, quality, and width-limit transformations
 * into `res.cloudinary.com` image URLs so Next.js / browsers never download
 * multi-megabyte raw originals.
 *
 * Non-Cloudinary URLs and URLs that already contain transformations are returned safely.
 */
export function optimizeImageUrl(url, { width = 800, quality = "auto:good" } = {}) {
  if (!url || typeof url !== "string") return url;

  const trimmed = url.trim();
  if (!trimmed.includes("res.cloudinary.com") || !trimmed.includes("/image/upload/")) {
    return trimmed;
  }

  const marker = "/image/upload/";
  const idx = trimmed.indexOf(marker);
  if (idx === -1) return trimmed;

  const prefix = trimmed.slice(0, idx + marker.length);
  const rest = trimmed.slice(idx + marker.length);

  // Skip if already transformed (e.g., starts with f_auto, q_auto, w_, c_)
  if (/^(f_|q_|w_|h_|c_|dpr_)/.test(rest)) {
    return trimmed;
  }

  const transforms = `f_auto,q_${quality},c_limit,w_${width}`;
  return `${prefix}${transforms}/${rest}`;
}
