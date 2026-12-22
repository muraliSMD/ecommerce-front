"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { FiArrowRight, FiChevronLeft, FiChevronRight } from "react-icons/fi";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { optimizeImageUrl, BLUR_DATA_URL } from "@/lib/imageOptimizer";

const POSITION_CLASSES = {
  center: "object-center",
  top: "object-top",
  bottom: "object-bottom",
};

const TEXT_ALIGN_CLASSES = {
  center: "items-center text-center justify-center",
  left: "items-start text-left justify-center",
  right: "items-end text-right justify-center",
};

const AUTOPLAY_MS = 5500;

export default function HeroSlider({ initialSlides } = {}) {
  const [index, setIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const isDraggingRef = useRef(false);

  const { data: slides, isLoading } = useQuery({
    queryKey: ["hero-slides"],
    queryFn: async () => {
      const { data } = await api.get("/hero-slides");
      return Array.isArray(data) ? data.filter((s) => s.isActive !== false) : [];
    },
    initialData: Array.isArray(initialSlides) ? initialSlides : undefined,
    staleTime: 60 * 1000,
  });

  const slideCount = slides?.length || 0;
  const safeIndex = slideCount > 0 ? index % slideCount : 0;

  useEffect(() => {
    if (slideCount > 0 && index >= slideCount) {
      setIndex(0);
    }
  }, [slideCount, index]);

  const goToNext = useCallback(() => {
    if (slideCount <= 1) return;
    setIndex((prev) => (prev + 1) % slideCount);
  }, [slideCount]);

  const goToPrev = useCallback(() => {
    if (slideCount <= 1) return;
    setIndex((prev) => (prev - 1 + slideCount) % slideCount);
  }, [slideCount]);

  // Reset autoplay timer whenever slide changes or hover pause toggles
  useEffect(() => {
    if (slideCount <= 1 || isPaused) return;
    const timer = setInterval(goToNext, AUTOPLAY_MS);
    return () => clearInterval(timer);
  }, [slideCount, isPaused, safeIndex, goToNext]);

  const handleKeyDown = (e) => {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      goToPrev();
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      goToNext();
    }
  };

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 md:px-8 pt-2 md:pt-4 pb-2">
        <div className="w-full h-[260px] sm:h-[380px] lg:h-[480px] rounded-[1.5rem] md:rounded-[2rem] bg-bg-section/60 animate-pulse" />
      </div>
    );
  }

  if (!slides || slideCount === 0) return null;

  const currentSlide = slides[safeIndex];
  const fitMode = currentSlide.fitMode || "natural";
  const positionClass = POSITION_CLASSES[currentSlide.imagePosition] || "object-center";
  const alignClass = TEXT_ALIGN_CLASSES[currentSlide.textAlign] || TEXT_ALIGN_CLASSES.center;
  const isNatural = fitMode === "natural";
  const showOverlay = currentSlide.showOverlay !== false;
  const targetHref =
    currentSlide.link && currentSlide.link.trim() && currentSlide.link !== "#"
      ? currentSlide.link.trim()
      : "/shop";
  const ctaLabel = currentSlide.ctaText?.trim() || "Shop Collection";
  const desktopImage = optimizeImageUrl(currentSlide.image, { width: 1440 });
  const mobileImage = currentSlide.mobileImage?.trim()
    ? optimizeImageUrl(currentSlide.mobileImage.trim(), { width: 800 })
    : desktopImage;

  const renderSlideVisual = (imgSrc, extraVisibilityClass = "") => {
    if (isNatural) {
      return (
        <div className={`relative w-full ${extraVisibilityClass}`}>
          <Image
            src={imgSrc}
            alt={currentSlide.title || "Banner"}
            width={1440}
            height={560}
            sizes="(max-width: 1024px) 100vw, 1440px"
            placeholder="blur"
            blurDataURL={BLUR_DATA_URL}
            className={`w-full h-auto min-h-[250px] sm:min-h-[340px] max-h-[340px] sm:max-h-[440px] lg:max-h-[520px] block object-cover ${positionClass} select-none pointer-events-none`}
            priority={safeIndex === 0}
            fetchPriority={safeIndex === 0 ? "high" : "auto"}
          />
        </div>
      );
    }

    if (fitMode === "cover") {
      return (
        <div className={`relative w-full h-full ${extraVisibilityClass}`}>
          <Image
            src={imgSrc}
            alt={currentSlide.title || "Banner"}
            fill
            sizes="(max-width: 1024px) 100vw, 1440px"
            placeholder="blur"
            blurDataURL={BLUR_DATA_URL}
            className={`object-cover ${positionClass} select-none pointer-events-none`}
            priority={safeIndex === 0}
            fetchPriority={safeIndex === 0 ? "high" : "auto"}
          />
        </div>
      );
    }

    // "contain": ambient blurred backdrop + uncropped foreground image
    return (
      <div className={`relative w-full h-full overflow-hidden bg-bg-section/30 dark:bg-bg-section/20 ${extraVisibilityClass}`}>
        <Image
          src={optimizeImageUrl(currentSlide.image, { width: 120, quality: "auto:low" })}
          alt=""
          aria-hidden="true"
          fill
          sizes="100vw"
          className="object-cover scale-110 blur-2xl opacity-45 dark:opacity-35 select-none pointer-events-none"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/5 via-transparent to-black/10 pointer-events-none" />
        <Image
          src={imgSrc}
          alt={currentSlide.title || "Banner"}
          fill
          sizes="(max-width: 1024px) 100vw, 1440px"
          placeholder="blur"
          blurDataURL={BLUR_DATA_URL}
          className={`object-contain ${positionClass} select-none pointer-events-none drop-shadow-sm`}
          priority={safeIndex === 0}
          fetchPriority={safeIndex === 0 ? "high" : "auto"}
        />
      </div>
    );
  };

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Featured Promotions"
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={() => setIsPaused(false)}
      className="w-full bg-bg-main pt-2 md:pt-4 pb-2 outline-none"
    >
      <div className="container mx-auto px-4 md:px-8 relative">
        <div
          className={`relative w-full ${
            isNatural
              ? ""
              : "h-[280px] sm:h-[400px] lg:h-[500px]"
          } rounded-[1.25rem] md:rounded-[2rem] overflow-hidden group border border-border-main/80 shadow-lg shadow-black/10 bg-bg-surface`}
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={currentSlide._id || safeIndex}
              className={`${
                isNatural ? "relative w-full" : "absolute inset-0 w-full h-full"
              } cursor-grab active:cursor-grabbing`}
              initial={{ opacity: 0.25 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0.25 }}
              transition={{ duration: 0.45, ease: "easeInOut" }}
              drag={slideCount > 1 ? "x" : false}
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.18}
              onDragStart={() => {
                isDraggingRef.current = true;
              }}
              onDragEnd={(_e, { offset, velocity }) => {
                const swipe = Math.abs(offset.x) * velocity.x;
                if (swipe < -6000 || offset.x < -60) {
                  goToNext();
                } else if (swipe > 6000 || offset.x > 60) {
                  goToPrev();
                }
                setTimeout(() => {
                  isDraggingRef.current = false;
                }, 120);
              }}
            >
              <div className="block w-full h-full relative">
                {mobileImage !== desktopImage ? (
                  <>
                    {renderSlideVisual(mobileImage, "block md:hidden")}
                    {renderSlideVisual(desktopImage, "hidden md:block")}
                  </>
                ) : (
                  renderSlideVisual(desktopImage)
                )}

                {/* Editorial Centered / Aligned Content Overlay */}
                {showOverlay ? (
                  <div
                    className={`absolute inset-0 bg-gradient-to-b from-black/30 via-black/35 to-black/55 flex flex-col px-12 py-5 sm:px-14 sm:py-10 md:p-14 ${alignClass}`}
                  >
                    <motion.div
                      initial={{ opacity: 0, y: 16 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.5, delay: 0.1 }}
                      className={`max-w-xl flex flex-col gap-2 sm:gap-3.5 ${
                        currentSlide.textAlign === "left"
                          ? "items-start"
                          : currentSlide.textAlign === "right"
                          ? "items-end"
                          : "items-center"
                      }`}
                    >
                      <span className="inline-flex items-center gap-1.5 px-3 py-0.5 sm:px-3.5 sm:py-1 rounded-full bg-black/35 backdrop-blur-md border border-[#d4af64]/45 text-[#f3dfb0] text-[9px] sm:text-[11px] font-bold uppercase tracking-[0.18em] sm:tracking-[0.22em]">
                        ✦ {currentSlide.badgeText?.trim() || "New Season Edit"}
                      </span>

                      {currentSlide.title && (
                        <h2 className="text-xl sm:text-4xl md:text-5xl lg:text-6xl font-display font-semibold text-[#faf6ee] drop-shadow-md leading-[1.1]">
                          {currentSlide.title}
                        </h2>
                      )}

                      {currentSlide.subtitle && (
                        <p className="text-[11px] sm:text-sm md:text-base text-white/90 max-w-md line-clamp-2 drop-shadow">
                          {currentSlide.subtitle}
                        </p>
                      )}

                      <div className="pt-1 sm:pt-2">
                        <Link
                          href={targetHref}
                          onClick={(e) => {
                            if (isDraggingRef.current) e.preventDefault();
                          }}
                          className="inline-flex items-center gap-2 bg-[#d4af64] hover:bg-[#e5c377] text-[#0d1f18] px-5 py-2 sm:px-8 sm:py-3.5 rounded-full text-[10px] sm:text-xs font-bold uppercase tracking-[0.14em] sm:tracking-[0.16em] shadow-xl shadow-black/25 hover:scale-105 active:scale-95 transition-all"
                        >
                          {ctaLabel}
                          <FiArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                        </Link>
                      </div>
                    </motion.div>
                  </div>
                ) : (
                  <Link
                    href={targetHref}
                    onClick={(e) => {
                      if (isDraggingRef.current) e.preventDefault();
                    }}
                    className="absolute inset-0 z-[5]"
                    aria-label={currentSlide.title || "View promotion"}
                  />
                )}
              </div>
            </motion.div>
          </AnimatePresence>

          {/* Navigation Arrows */}
          {slideCount > 1 && (
            <>
              <div className="absolute inset-y-0 left-2 sm:left-4 flex items-center opacity-85 md:opacity-0 md:group-hover:opacity-100 transition-opacity z-20 pointer-events-none">
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    goToPrev();
                  }}
                  className="pointer-events-auto w-8 h-8 sm:w-10 sm:h-10 md:w-11 md:h-11 bg-bg-surface/85 hover:bg-bg-surface text-text-main rounded-full flex items-center justify-center shadow-lg backdrop-blur-md border border-border-main/60 transition-all active:scale-95"
                  aria-label="Previous Slide"
                >
                  <FiChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
                </button>
              </div>
              <div className="absolute inset-y-0 right-2 sm:right-4 flex items-center opacity-85 md:opacity-0 md:group-hover:opacity-100 transition-opacity z-20 pointer-events-none">
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    goToNext();
                  }}
                  className="pointer-events-auto w-8 h-8 sm:w-10 sm:h-10 md:w-11 md:h-11 bg-bg-surface/85 hover:bg-bg-surface text-text-main rounded-full flex items-center justify-center shadow-lg backdrop-blur-md border border-border-main/60 transition-all active:scale-95"
                  aria-label="Next Slide"
                >
                  <FiChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
                </button>
              </div>
            </>
          )}

          {/* Subtle slide counter pill on desktop */}
          {slideCount > 1 && (
            <div className="hidden sm:flex absolute bottom-3 right-4 z-20 px-2.5 py-1 rounded-full bg-black/45 text-white text-[11px] font-semibold backdrop-blur-md">
              {safeIndex + 1} / {slideCount}
            </div>
          )}
        </div>

        {/* Pagination Dots */}
        {slideCount > 1 && (
          <div className="flex justify-center items-center gap-2 mt-3.5" role="tablist" aria-label="Slide navigation">
            {slides.map((slide, i) => (
              <button
                key={slide._id || i}
                type="button"
                role="tab"
                aria-selected={i === safeIndex}
                onClick={() => setIndex(i)}
                className={`h-2 rounded-full transition-all duration-300 ${
                  i === safeIndex
                    ? "w-8 bg-primary shadow-sm shadow-primary/30"
                    : "w-2 bg-text-muted/25 hover:bg-text-muted/50"
                }`}
                aria-label={`Go to slide ${i + 1}`}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
