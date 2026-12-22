"use client";
import { useState } from "react";
import Image from "next/image";
import { optimizeImageUrl, BLUR_DATA_URL } from "@/lib/imageOptimizer";

export default function ZoomImage({ src, zoomAmount = 200, priority = false }) {
  const [backgroundPos, setBackgroundPos] = useState("center");
  const [isZoomed, setIsZoomed] = useState(false);

  if (!src) return null; // Prevent empty string warnings

  const displaySrc = optimizeImageUrl(src, { width: 1000 });
  const zoomedSrc = optimizeImageUrl(src, { width: 1800 });

  return (
    <div
      className="relative w-full h-full cursor-zoom-in"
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
      {/* Main image */}
      <Image
        src={displaySrc}
        alt="Product Zoom"
        fill
        priority={priority}
        fetchPriority={priority ? "high" : "auto"}
        placeholder="blur"
        blurDataURL={BLUR_DATA_URL}
        className="object-contain transition-transform duration-300"
        sizes="(max-width: 768px) 100vw, (max-width: 1200px) 55vw, 720px"
      />

      {/* Zoom overlay */}
      {isZoomed && (
        <div
          className="absolute inset-0 z-10 bg-white"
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
