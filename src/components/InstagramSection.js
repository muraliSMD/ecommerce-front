"use client";

import React, { useRef } from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import { FiInstagram, FiChevronLeft, FiChevronRight } from "react-icons/fi";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { optimizeImageUrl, BLUR_DATA_URL } from "@/lib/imageOptimizer";
import { useSettingsStore } from "@/store/settingsStore";

const InstagramSection = () => {
  const scrollRef = useRef(null);
  const settings = useSettingsStore((state) => state.settings);

  const rawHandle = (settings?.marketing?.instagramHandle || "").trim();
  const cleanHandle = rawHandle.replace(/^@+/, "");
  const displayHandle = cleanHandle ? `@${cleanHandle}` : "";
  const instagramUrl =
    (settings?.marketing?.instagramUrl || "").trim() ||
    (cleanHandle ? `https://www.instagram.com/${cleanHandle}/` : "https://www.instagram.com/");

  const { data: galleryItems } = useQuery({
    queryKey: ["gallery-instagram"],
    queryFn: async () => {
      const { data } = await api.get("/gallery?activeOnly=true");
      return data;
    },
  });

  const scroll = (direction) => {
    if (scrollRef.current) {
      const { scrollLeft } = scrollRef.current;
      const scrollTo = direction === "left" ? scrollLeft - 320 : scrollLeft + 320;
      scrollRef.current.scrollTo({ left: scrollTo, behavior: "smooth" });
    }
  };

  const placeholders = [
    "https://images.unsplash.com/photo-1483985988355-763728e1935b?q=80&w=2070",
    "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?q=80&w=2070",
    "https://images.unsplash.com/photo-1517841905240-472988babdf9?q=80&w=2070",
    "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?q=80&w=2070",
    "https://images.unsplash.com/photo-1509631179647-0177331693ae?q=80&w=2070",
    "https://images.unsplash.com/photo-1552346154-21d32810aba3?q=80&w=2070",
  ];

  const displayItems =
    galleryItems?.length > 0
      ? galleryItems
      : placeholders.map((url, i) => ({ _id: i, imageUrl: url }));

  return (
    <section className="py-12 md:py-16 bg-bg-main overflow-hidden">
      <div className="container mx-auto px-4 md:px-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-secondary">
              <FiInstagram size={16} />
              <span className="text-[11px] font-bold tracking-[0.22em] uppercase">
                Community Lookbook
              </span>
            </div>
            <h2 className="text-3xl md:text-5xl font-display font-semibold text-text-main">
              Styled by You
            </h2>
            <p className="text-text-muted text-sm md:text-base max-w-xl">
              {displayHandle ? (
                <>
                  Tag{" "}
                  <a
                    href={instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary dark:text-[#d4af64] font-bold hover:underline"
                  >
                    {displayHandle}
                  </a>{" "}
                  for a chance to be featured in our editorial gallery.
                </>
              ) : (
                "Follow our community lookbook for daily styling inspiration."
              )}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden md:flex items-center gap-2 mr-2">
              <button
                type="button"
                onClick={() => scroll("left")}
                aria-label="Scroll Instagram left"
                className="w-10 h-10 rounded-full border border-border-main bg-bg-surface flex items-center justify-center hover:bg-primary hover:text-white hover:border-primary transition-all active:scale-90"
              >
                <FiChevronLeft size={18} />
              </button>
              <button
                type="button"
                onClick={() => scroll("right")}
                aria-label="Scroll Instagram right"
                className="w-10 h-10 rounded-full border border-border-main bg-bg-surface flex items-center justify-center hover:bg-primary hover:text-white hover:border-primary transition-all active:scale-90"
              >
                <FiChevronRight size={18} />
              </button>
            </div>
            <a
              href={instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2.5 bg-btn-dark text-btn-text px-6 py-3 rounded-full text-xs font-bold uppercase tracking-[0.14em] hover:bg-btn-dark-hover transition-all shadow-md active:scale-95 whitespace-nowrap"
            >
              <FiInstagram size={15} />
              Follow Us
            </a>
          </div>
        </div>

        {/* Scrollable Editorial Feed */}
        <div
          ref={scrollRef}
          className="flex gap-4 md:gap-5 overflow-x-auto no-scrollbar snap-x snap-mandatory pb-4 -mx-4 px-4 md:mx-0 md:px-0"
        >
          {displayItems.map((item, idx) => {
            const Content = (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: Math.min(idx * 0.06, 0.3), duration: 0.5 }}
                className="w-[46%] min-w-[165px] md:min-w-[230px] md:w-[230px] aspect-[4/5] rounded-2xl overflow-hidden relative group cursor-pointer snap-start flex-shrink-0 border border-border-main/60"
              >
                <Image
                  src={optimizeImageUrl(item.imageUrl, { width: 500 })}
                  alt={item.caption || "Instagram Post"}
                  fill
                  sizes="(max-width: 768px) 220px, 260px"
                  placeholder="blur"
                  blurDataURL={BLUR_DATA_URL}
                  className="object-cover transition-transform duration-700 group-hover:scale-108"
                />

                <div className="absolute inset-0 bg-[#0d1f18]/55 opacity-0 group-hover:opacity-100 transition-all duration-400 flex flex-col items-center justify-center text-white p-5 backdrop-blur-[2px]">
                  <div className="bg-white/15 p-3.5 rounded-full backdrop-blur-md mb-3 transform translate-y-3 group-hover:translate-y-0 transition-transform duration-400 border border-white/20">
                    <FiInstagram size={20} />
                  </div>
                  {item.caption && (
                    <p className="text-center text-xs font-medium line-clamp-3 transform translate-y-3 group-hover:translate-y-0 transition-transform duration-400">
                      {item.caption}
                    </p>
                  )}
                  <span className="mt-4 text-[10px] font-bold uppercase tracking-[0.16em] text-[#d4af64] border border-[#d4af64]/40 px-3.5 py-1.5 rounded-full">
                    {item.externalLink ? "View on Instagram" : "View Look"}
                  </span>
                </div>
              </motion.div>
            );

            if (item.externalLink) {
              return (
                <a
                  key={item._id}
                  href={item.externalLink}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {Content}
                </a>
              );
            }

            return <React.Fragment key={item._id}>{Content}</React.Fragment>;
          })}
        </div>
      </div>
    </section>
  );
};

export default InstagramSection;
