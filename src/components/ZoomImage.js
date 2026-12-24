"use client";
import { useState } from "react";
import Image from "next/image";
import { BLUR_DATA_URL } from "@/lib/imageOptimizer";
import cloudinaryLoader from "@/lib/cloudinaryLoader";

export default function ZoomImage({ src, zoomAmount = 200, priority = false }) {
  const [backgroundPos, setBackgroundPos] = useState("center");
  const [isZoomed, setIsZoomed] = useState(false);
  const [loadedSrc, setLoadedSrc] = useState(null);

  if (!src) return null;

  const isLoaded = loadedSrc === src;
  const zoomedSrc = cloudinaryLoader({ src, width: 1400, quality: 80 });

  return (
    <div
      className="relative w-full h-full cursor-zoom-in bg-bg-section/40"
      style={{
        cursor: isZoomed ? "zoom-out" : "zoom-in",
      }}
      onMouseMove={(e) => {
        if (!isZoomed) return;
        const rect = e.currentTarget.getBoundingClientRect();
        const x = ((e.clientX - rect.left) / rect.width) * 100;
        const y = ((e.clientY - rect.top) / rect.height) * 100;
        setBackgroundPos(`${x}% ${y}%`);
      }}
      onMouseEnter={() => setIsZoomed(true)}
      onMouseLeave={() => {
        setIsZoomed(false);
        setBackgroundPos("center");
      }}
    >
      {/* Compact loader + soft shimmer while image is loading */}
      {!isLoaded && (
        <div
          className="absolute inset-0 bg-bg-section/50 flex items-center justify-center pointer-events-none z-[2]"
          aria-label="Loading product image"
        >
          <span className="w-7 h-7 rounded-full border-2 border-primary/20 border-t-primary dark:border-[#d4af64]/25 dark:border-t-[#d4af64] animate-spin" />
        </div>
      )}

      {/* Main image — loaded directly from Cloudinary CDN at responsive width */}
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
        className={`object-contain transition-opacity duration-200 ${
          isLoaded ? "opacity-100" : "opacity-0"
        }`}
        sizes="(max-width: 768px) 92vw, (max-width: 1200px) 50vw, 640px"
      />

      {/* Zoom overlay (desktop hover only) */}
      {isZoomed && isLoaded && (
        <div
          className="hidden md:block absolute inset-0 z-10 bg-white"
          style={{
            backgroundImage: `url(${zoomedSrc})`,
            backgroundRepeat: "no-repeat",
            backgroundSize: `${zoomAmount}%`,
            backgroundPosition: backgroundPos,
            transition: "background-position 0.05s ease-out",
          }}
        />
      )}
    </div>
  );
}
