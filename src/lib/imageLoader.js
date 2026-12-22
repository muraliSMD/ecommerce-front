/**
 * Custom Next.js Image Loader
 *
 * Routes Cloudinary and Unsplash images directly through their native CDNs
 * with automatic format (AVIF/WebP), quality, and responsive width transforms,
 * avoiding the slow double-hop through Next.js /_next/image on serverless compute.
 */

export function getOptimizedCloudinaryUrl(src, { width, quality } = {}) {
  if (!src || typeof src !== "string") return src;
  if (!src.includes("res.cloudinary.com") || !src.includes("/image/upload/")) {
    return src;
  }

  const secureSrc = src.startsWith("http://") ? src.replace("http://", "https://") : src;
  const parts = secureSrc.split("/image/upload/");
  if (parts.length !== 2) return secureSrc;

  const transforms = ["f_auto", quality ? `q_${quality}` : "q_auto:good"];
  if (width) {
    transforms.push(`w_${width}`, "c_limit");
  }

  return `${parts[0]}/image/upload/${transforms.join(",")}/${parts[1]}`;
}

export default function imageLoader({ src, width, quality }) {
  if (!src || typeof src !== "string") return "";

  // Never modify data URLs or blob URLs
  if (src.startsWith("data:") || src.startsWith("blob:")) {
    return src;
  }

  // 1. Cloudinary: serve directly from Cloudinary's global CDN with f_auto, q_auto, and exact width
  if (src.includes("res.cloudinary.com") && src.includes("/image/upload/")) {
    return getOptimizedCloudinaryUrl(src, { width, quality });
  }

  // 2. Unsplash: serve directly from Unsplash CDN with responsive width & auto format
  if (src.includes("images.unsplash.com")) {
    try {
      const url = new URL(src);
      url.searchParams.set("w", String(width));
      url.searchParams.set("q", String(quality || 75));
      url.searchParams.set("auto", "format");
      if (!url.searchParams.has("fit")) {
        url.searchParams.set("fit", "crop");
      }
      return url.toString();
    } catch {
      return src;
    }
  }

  // 3. Local static assets (e.g., /placeholder.png, /uploads/...)
  if (src.startsWith("/")) {
    const separator = src.includes("?") ? "&" : "?";
    return `${src}${separator}w=${width}`;
  }

  return src;
}
