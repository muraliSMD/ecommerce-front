import imageCompression from "browser-image-compression";

/**
 * Compresses and converts a raster image File to WebP in the browser before upload.
 * Keeps uploads fast and dramatically reduces file sizes.
 * Falls back safely to the original file for SVGs, videos, or unsupported browsers.
 */
export async function compressToWebp(file, options = {}) {
  if (!file || typeof file.type !== "string") return file;
  if (!file.type.startsWith("image/") || file.type === "image/svg+xml") {
    return file;
  }

  try {
    const compressed = await imageCompression(file, {
      maxSizeMB: options.maxSizeMB ?? 0.6,
      maxWidthOrHeight: options.maxWidthOrHeight ?? 1600,
      useWebWorker: true,
      fileType: "image/webp",
      initialQuality: options.initialQuality ?? 0.82,
    });

    // Preserve a clean .webp filename for FormData uploads
    const baseName = (file.name || "image").replace(/\.[^.]+$/, "");
    return new File([compressed], `${baseName}.webp`, {
      type: "image/webp",
      lastModified: Date.now(),
    });
  } catch (error) {
    console.error("WebP compression fallback:", error);
    return file;
  }
}
