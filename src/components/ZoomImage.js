"use client";
import { useState, useEffect } from "react";
import Image from "next/image";
import { BLUR_DATA_URL } from "@/lib/imageOptimizer";
import cloudinaryLoader from "@/lib/cloudinaryLoader";

export default function ZoomImage({ src, zoomAmount = 220, priority = false }) {
  const [origin, setOrigin] = useState("50% 50%");
  const [isZoomed, setIsZoomed] = useState(false);
  const [loadedSrc, setLoadedSrc] = useState(null);
  const [loadedZoomSrc, setLoadedZoomSrc] = useState(null);

  const zoomedSrc = src ? cloudinaryLoader({ src, width: 1400, quality: 80 }) : "";
  const isLoaded = loadedSrc === src;
  const isZoomHiResReady = loadedZoomSrc === zoomedSrc;
  const scaleFactor = Math.max(1.5, zoomAmount / 100);

  // Preload the high-res zoom image only when hovered, without blocking or hiding the current image
  useEffect(() => {
    if (!isZoomed || !zoomedSrc || isZoomHiResReady) return;
    let cancelled = false;
    const img = new window.Image();
    img.onload = () => {
      if (!cancelled) setLoadedZoomSrc(zoomedSrc);
    };
    img.src = zoomedSrc;
    return () => {
      cancelled = true;
    };
  }, [isZoomed, zoomedSrc, isZoomHiResReady]);

  if (!src) return null;

  return (
    <div
      className="relative w-full h-full overflow-hidden cursor-zoom-in bg-bg-section/40"
      style={{
        cursor: isZoomed ? "zoom-out" : "zoom-in",
      }}
      onMouseMove={(e) => {
        if (!isZoomed) return;
        const rect = e.currentTarget.getBoundingClientRect();
        const x = ((e.clientX - rect.left) / rect.width) * 100;
        const y = ((e.clientY - rect.top) / rect.height) * 100;
        setOrigin(`${x}% ${y}%`);
      }}
      onMouseEnter={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        const x = ((e.clientX - rect.left) / rect.width) * 100;
        const y = ((e.clientY - rect.top) / rect.height) * 100;
        setOrigin(`${x}% ${y}%`);
        setIsZoomed(true);
      }}
      onMouseLeave={() => {
        setIsZoomed(false);
        setOrigin("50% 50%");
      }}
    >
      {/* Compact loader while main image is loading */}
      {!isLoaded && (
        <div
          className="absolute inset-0 bg-bg-section/50 flex items-center justify-center pointer-events-none z-[2]"
          aria-label="Loading product image"
        >
          <span className="w-7 h-7 rounded-full border-2 border-primary/20 border-t-primary dark:border-[#d4af64]/25 dark:border-t-[#d4af64] animate-spin" />
        </div>
      )}

      {/* Main image — zooms instantaneously on desktop hover with zero white flash */}
      <Image
        src={src}
        alt="Product Zoom"
        fill
        quality={75}
        priority={priority}
        fetchPriority={priority ? "high" : "auto"}
        loading={priority ? "eager" : "lazy"}
        placeholder="blur"
        blurDataURL={BLUR_DATA_URL}
        onLoad={() => setLoadedSrc(src)}
        onError={() => setLoadedSrc(src)}
        style={{
          transformOrigin: origin,
          transform: isZoomed && isLoaded ? `scale(${scaleFactor})` : "scale(1)",
        }}
        className={`object-contain transition-opacity duration-200 md:transition-transform md:duration-100 md:ease-out will-change-transform ${
          isLoaded ? "opacity-100" : "opacity-0"
        }`}
        sizes="(max-width: 768px) 92vw, (max-width: 1200px) 50vw, 640px"
      />

      {/* High-res zoom layer — ONLY shown once fully loaded so it never flashes white */}
      {isZoomed && isLoaded && isZoomHiResReady && (
        <div
          className="hidden md:block absolute inset-0 z-10 pointer-events-none bg-bg-surface"
          style={{
            backgroundImage: `url(${zoomedSrc})`,
            backgroundRepeat: "no-repeat",
            backgroundSize: `${zoomAmount}%`,
            backgroundPosition: origin,
          }}
        />
      )}
    </div>
  );
}
