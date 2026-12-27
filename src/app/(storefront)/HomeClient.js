"use client";

import { useState, useRef } from "react";
import dynamic from "next/dynamic";
import HeroSlider from "@/components/HeroSlider";
import ProductCard from "@/components/ProductCard";
import Image from "next/image";
import { useCartStore } from "@/store/cartStore";
import { motion } from "framer-motion";
import Link from "next/link";
import {
  FiArrowRight,
  FiChevronLeft,
  FiChevronRight,
  FiTruck,
  FiShield,
  FiRefreshCw,
  FiAward,
} from "react-icons/fi";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import toast from "react-hot-toast";
import { optimizeImageUrl, BLUR_DATA_URL } from "@/lib/imageOptimizer";
import { useSettingsStore } from "@/store/settingsStore";

// Below-the-fold sections loaded dynamically to reduce initial JS bundle on home page
const AppDownloadSection = dynamic(() => import("@/components/AppDownloadSection"), {
  ssr: true,
});
const InstagramSection = dynamic(() => import("@/components/InstagramSection"), {
  ssr: false,
  loading: () => (
    <section className="py-12 md:py-16 bg-bg-main">
      <div className="container mx-auto px-4 md:px-8">
        <div className="h-[280px] rounded-2xl bg-bg-section/50 animate-pulse" />
      </div>
    </section>
  ),
});

const TRUST_PILLARS = [
  {
    icon: FiAward,
    title: "Curated Craftsmanship",
    desc: "Handpicked weaves & quality-checked styles",
  },
  {
    icon: FiTruck,
    title: "Express Pan-India Delivery",
    desc: "Fast, tracked shipping right to your door",
  },
  {
    icon: FiShield,
    title: "Instant UPI & COD",
    desc: "100% secure checkout via UPI, Cards & COD",
  },
  {
    icon: FiRefreshCw,
    title: "7-Day Easy Exchange",
    desc: "Hassle-free returns and size exchanges",
  },
];

const CollectionSlider = ({ collection }) => {
  const addToCart = useCartStore((state) => state.addToCart);
  const sliderRef = useRef(null);

  const scroll = (direction) => {
    if (sliderRef.current) {
      const { scrollLeft, clientWidth } = sliderRef.current;
      const scrollTo =
        direction === "left"
          ? scrollLeft - clientWidth * 0.7
          : scrollLeft + clientWidth * 0.7;
      sliderRef.current.scrollTo({ left: scrollTo, behavior: "smooth" });
    }
  };

  return (
    <section className="container mx-auto py-8 md:py-12 px-4 md:px-8">
      <div className="bg-bg-section/70 dark:bg-bg-section/40 rounded-[2rem] md:rounded-[2.5rem] p-5 sm:p-8 md:p-10 border border-border-main relative overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div className="space-y-1.5">
            <span className="text-[11px] font-bold uppercase tracking-[0.22em] text-secondary block">
              Curated Edit
            </span>
            <h2 className="text-3xl md:text-4xl font-display font-semibold text-text-main leading-tight">
              {collection.name}
            </h2>
            {collection.description && (
              <p className="text-text-muted text-sm md:text-base max-w-xl">
                {collection.description}
              </p>
            )}
          </div>

          <div className="flex items-center gap-3 self-start sm:self-auto">
            <Link
              href="/shop"
              className="text-xs font-bold uppercase tracking-[0.14em] text-primary hover:text-secondary transition-colors inline-flex items-center gap-1.5 mr-2"
            >
              View All <FiArrowRight size={14} />
            </Link>
            <button
              type="button"
              onClick={() => scroll("left")}
              className="w-10 h-10 bg-bg-surface text-text-main rounded-full flex items-center justify-center hover:bg-primary hover:text-white transition-colors shadow-sm active:scale-95 border border-border-main"
              aria-label="Scroll collections left"
              title="Scroll Left"
            >
              <FiChevronLeft className="text-lg" />
            </button>
            <button
              type="button"
              onClick={() => scroll("right")}
              className="w-10 h-10 bg-btn-dark text-btn-text rounded-full flex items-center justify-center hover:bg-btn-dark-hover transition-colors shadow-md active:scale-95"
              aria-label="Scroll collections right"
              title="Scroll Right"
            >
              <FiChevronRight className="text-lg" />
            </button>
          </div>
        </div>

        <div
          ref={sliderRef}
          className="flex gap-4 md:gap-6 overflow-x-auto no-scrollbar pb-2 snap-x snap-mandatory"
          style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
        >
          {collection.products.map((p) => (
            <div
              key={p._id}
              className="w-[185px] sm:w-[215px] md:w-[245px] flex-shrink-0 snap-start"
            >
              <ProductCard
                product={p}
                onAddToCart={(prod, qty = 1, variant) => addToCart(prod, qty, variant)}
              />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default function HomeClient({
  initialSlides = [],
  initialCategories = [],
  initialFeaturedProducts = [],
  initialCollections = [],
}) {
  const addToCart = useCartStore((state) => state.addToCart);
  const brandName = useSettingsStore((state) => state.settings?.siteName) || "GRABSZY";
  const categorySliderRef = useRef(null);
  const [email, setEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubscribe = async (e) => {
    e?.preventDefault();
    const trimmed = email.trim();
    if (!trimmed) {
      toast.error("Please enter your email");
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    if (!emailRegex.test(trimmed)) {
      toast.error("Please enter a valid email");
      return;
    }

    try {
      setIsSubmitting(true);
      const { data } = await api.post("/newsletter/subscribe", { email: trimmed });
      toast.success(data.message || `Welcome to the ${brandName} Club!`);
      setEmail("");
    } catch (error) {
      toast.error(error.response?.data?.message || "Subscription failed");
    } finally {
      setIsSubmitting(false);
    }
  };

  const scrollCategories = (direction) => {
    if (categorySliderRef.current) {
      const { scrollLeft, clientWidth } = categorySliderRef.current;
      const scrollTo =
        direction === "left"
          ? scrollLeft - clientWidth * 0.65
          : scrollLeft + clientWidth * 0.65;
      categorySliderRef.current.scrollTo({ left: scrollTo, behavior: "smooth" });
    }
  };

  // Hydrated from SSR; stays fresh in background without blocking initial paint
  const { data: categories, isLoading: isCategoriesLoading } = useQuery({
    queryKey: ["categories-home"],
    queryFn: async () => {
      const { data } = await api.get("/categories");
      return data;
    },
    initialData: initialCategories.length > 0 ? initialCategories : undefined,
  });

  const { data: featuredProducts } = useQuery({
    queryKey: ["products", { isFeatured: true, limit: 10 }],
    queryFn: async () => {
      const { data } = await api.get("/products?isFeatured=true&limit=10");
      return data;
    },
    initialData: initialFeaturedProducts.length > 0 ? initialFeaturedProducts : undefined,
  });

  const { data: collections, isLoading: isCollectionsLoading } = useQuery({
    queryKey: ["collections-home"],
    queryFn: async () => {
      const { data } = await api.get("/collections");
      return data;
    },
    initialData: initialCollections.length > 0 ? initialCollections : undefined,
  });

  const displayCategories =
    categories?.filter((c) => c.level > 0 && c.isActive !== false) || [];

  return (
    <main className="bg-bg-main min-h-screen">
      <h1 className="sr-only">{brandName} | Premium Clothing &amp; Lifestyle - Online Fashion Store</h1>

      {/* 1. Hero Banner Slider */}
      <HeroSlider initialSlides={initialSlides} />

      {/* 2. Luxury Trust & Value Bar */}
      <section className="container mx-auto px-3 sm:px-4 md:px-8 pt-3 pb-6 md:py-8">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4 md:gap-5">
          {TRUST_PILLARS.map((item, idx) => (
            <div
              key={idx}
              className="flex flex-col sm:flex-row items-start sm:items-center gap-2 sm:gap-3.5 p-3.5 sm:p-5 rounded-2xl bg-bg-surface border border-border-main/90 shadow-2xs"
            >
              <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl bg-primary/10 dark:bg-[#d4af64]/15 text-primary dark:text-[#d4af64] flex items-center justify-center flex-shrink-0">
                <item.icon size={18} />
              </div>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-bold text-text-main leading-snug">
                  {item.title}
                </p>
                <p className="text-[11px] text-text-muted leading-snug mt-0.5 line-clamp-2">
                  {item.desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Editorial Shop by Category */}
      <section className="container mx-auto py-8 md:py-12 px-4 md:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div className="space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-[0.22em] text-secondary block">
              Discover Styles
            </span>
            <h2 className="text-3xl md:text-5xl font-display font-semibold text-text-main">
              Shop by Category
            </h2>
          </div>

          <div className="flex items-center gap-2.5 self-start sm:self-auto">
            <Link
              href="/shop"
              className="text-xs font-bold uppercase tracking-[0.14em] text-primary hover:text-secondary transition-colors inline-flex items-center gap-1.5 mr-2"
            >
              All Categories <FiArrowRight size={14} />
            </Link>
            <button
              type="button"
              onClick={() => scrollCategories("left")}
              className="w-10 h-10 bg-bg-surface text-text-main rounded-full flex items-center justify-center hover:bg-primary hover:text-white transition-colors shadow-sm active:scale-95 border border-border-main"
              aria-label="Scroll categories left"
              title="Scroll Left"
            >
              <FiChevronLeft className="text-lg" />
            </button>
            <button
              type="button"
              onClick={() => scrollCategories("right")}
              className="w-10 h-10 bg-btn-dark text-btn-text rounded-full flex items-center justify-center hover:bg-btn-dark-hover transition-colors shadow-md active:scale-95"
              aria-label="Scroll categories right"
              title="Scroll Right"
            >
              <FiChevronRight className="text-lg" />
            </button>
          </div>
        </div>

        {isCategoriesLoading ? (
          <div className="flex gap-4 md:gap-5 overflow-x-auto no-scrollbar pb-4">
            {[...Array(6)].map((_, i) => (
              <div
                key={i}
                className="w-[140px] sm:w-[165px] md:w-[195px] aspect-[3/4] flex-shrink-0 bg-bg-section rounded-2xl animate-pulse"
              />
            ))}
          </div>
        ) : (
          <div
            ref={categorySliderRef}
            className="flex gap-4 md:gap-5 overflow-x-auto no-scrollbar pb-3 snap-x snap-mandatory"
            style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
          >
            {displayCategories.map((cat, i) => (
              <Link
                href={`/shop?category=${cat.slug || cat.name}`}
                key={cat._id}
                className="group w-[140px] sm:w-[165px] md:w-[195px] flex-shrink-0 snap-start"
              >
                <motion.div
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: Math.min(i * 0.05, 0.35), duration: 0.45 }}
                  className="relative w-full aspect-[3/4] rounded-2xl overflow-hidden shadow-sm group-hover:shadow-xl transition-all duration-500 border border-border-main bg-bg-section"
                >
                  {cat.image ? (
                    <Image
                      src={optimizeImageUrl(cat.image, { width: 420 })}
                      alt={cat.name}
                      fill
                      sizes="(max-width: 640px) 150px, 210px"
                      placeholder="blur"
                      blurDataURL={BLUR_DATA_URL}
                      className="object-cover transition-transform duration-700 ease-out group-hover:scale-108"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary/15 to-secondary/15 text-text-main font-display text-2xl font-semibold text-center p-4">
                      {cat.name}
                    </div>
                  )}

                  {/* Rich Bottom Editorial Gradient */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />

                  <div className="absolute inset-x-0 bottom-0 p-3.5 md:p-4 text-white">
                    <h3
                      title={cat.name}
                      className="text-lg md:text-xl font-display font-semibold leading-tight truncate group-hover:text-[#e7c986] transition-colors"
                    >
                      {cat.name}
                    </h3>
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.16em] text-white/80 group-hover:text-white mt-1">
                      Explore <FiArrowRight className="w-3 h-3 group-hover:translate-x-1 transition-transform" />
                    </span>
                  </div>
                </motion.div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* 4. Featured Products — Curated Editorial Grid */}
      {featuredProducts?.length > 0 && (
        <section className="py-12 md:py-16 bg-bg-section/50 dark:bg-bg-section/25 border-y border-border-main/70">
          <div className="container mx-auto px-4 md:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
              <div className="space-y-1.5">
                <span className="text-[11px] font-bold uppercase tracking-[0.22em] text-secondary block">
                  Signature Selection
                </span>
                <motion.h2
                  initial={{ opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5 }}
                  className="text-3xl md:text-5xl font-display font-semibold text-text-main"
                >
                  Featured Pieces
                </motion.h2>
              </div>

              <Link
                href="/shop"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full border border-text-main/20 hover:border-primary hover:bg-primary hover:text-white text-text-main text-xs font-bold uppercase tracking-[0.14em] transition-all self-start sm:self-auto"
              >
                Explore All Products <FiArrowRight size={14} />
              </Link>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3.5 sm:gap-5">
              {featuredProducts.map((p, i) => (
                <motion.div
                  key={p._id}
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: Math.min(i * 0.06, 0.35), duration: 0.45 }}
                >
                  <ProductCard
                    product={p}
                    priority={i < 4}
                    onAddToCart={(prod, qty = 1, variant) => addToCart(prod, qty, variant)}
                  />
                </motion.div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 5. Editorial Atelier Spotlight Banner */}
      <section className="container mx-auto py-8 md:py-16 px-4 md:px-8">
        <div className="relative rounded-[1.5rem] sm:rounded-[2rem] md:rounded-[2.75rem] overflow-hidden bg-[#0d1f18] text-white border border-[#b88b3b]/25 shadow-2xl shadow-black/15">
          {/* Warm Gold & Emerald Glows */}
          <div className="absolute -top-24 -right-24 w-96 h-96 bg-[#b88b3b]/25 rounded-full blur-[110px] pointer-events-none" />
          <div className="absolute -bottom-24 -left-24 w-96 h-96 bg-[#1e6b52]/35 rounded-full blur-[110px] pointer-events-none" />

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 lg:gap-12 items-center p-5 sm:p-10 md:p-16">
            <div className="lg:col-span-7 space-y-5">
              <span className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.25em] text-[#d4af64]">
                ✦ The {brandName} Atelier
              </span>
              <h2 className="text-3xl sm:text-4xl md:text-6xl font-display font-semibold leading-[1.08] text-[#faf6ee]">
                Timeless Weaves,{" "}
                <span className="italic text-[#d4af64] font-normal">Modern Silhouettes</span>
              </h2>
              <p className="text-sm sm:text-base md:text-lg text-[#d6dfd9] max-w-xl leading-relaxed">
                From heritage silk sarees and festive ensembles to effortlessly refined everyday wear — every piece is hand-selected for rich drape, authentic detailing, and lasting comfort.
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                <Link
                  href="/shop"
                  className="inline-flex items-center gap-2.5 bg-[#d4af64] hover:bg-[#e1be74] text-[#0d1f18] px-7 py-3.5 rounded-full text-xs font-bold uppercase tracking-[0.14em] transition-all shadow-lg shadow-black/20 active:scale-95"
                >
                  Shop Collection <FiArrowRight size={15} />
                </Link>
                <Link
                  href="/about"
                  className="inline-flex items-center gap-2 bg-white/8 hover:bg-white/15 text-white border border-white/20 px-7 py-3.5 rounded-full text-xs font-bold uppercase tracking-[0.14em] transition-all"
                >
                  Our Story
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5 grid grid-cols-2 gap-3.5 sm:gap-4">
              {[
                { stat: "100%", label: "Quality Inspected", sub: "Every garment checked before dispatch" },
                { stat: "20K+", label: "Pin Codes Served", sub: "Express delivery across India" },
                { stat: "UPI", label: "Instant Checkout", sub: "Direct UPI app, Cards & COD" },
                { stat: "7-Day", label: "Easy Exchanges", sub: "Shop with total confidence" },
              ].map((card, i) => (
                <div
                  key={i}
                  className="p-5 rounded-2xl bg-white/[0.06] backdrop-blur-md border border-white/10 space-y-1.5"
                >
                  <p className="text-2xl sm:text-3xl font-display font-bold text-[#d4af64]">
                    {card.stat}
                  </p>
                  <p className="text-xs font-bold uppercase tracking-wider text-white">
                    {card.label}
                  </p>
                  <p className="text-[11px] text-[#b9c6be] leading-relaxed">{card.sub}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 6. Dynamic Collections Sections */}
      {isCollectionsLoading ? (
        <section className="container mx-auto py-8 px-4 md:px-8">
          <div className="animate-pulse bg-bg-section rounded-[2.5rem] p-8 h-[420px]" />
        </section>
      ) : (
        collections
          ?.filter((collection) => collection.products && collection.products.length > 0)
          .map((collection) => <CollectionSlider key={collection._id} collection={collection} />)
      )}

      {/* 7. App Download Section */}
      <AppDownloadSection />

      {/* 8. Instagram Feed */}
      <InstagramSection />

      {/* 9. Luxury Newsletter Section */}
      <section className="container mx-auto py-8 md:py-14 px-4 md:px-8">
        <div className="bg-[#10221b] rounded-[1.5rem] sm:rounded-[2rem] md:rounded-[2.75rem] p-6 sm:p-12 md:p-16 text-center text-white relative overflow-hidden border border-[#b88b3b]/25 shadow-2xl shadow-black/20">
          <div className="absolute top-0 right-0 w-96 h-96 bg-[#b88b3b]/20 rounded-full blur-[110px] -mr-48 -mt-48 pointer-events-none" />
          <div className="absolute bottom-0 left-0 w-96 h-96 bg-[#0f4c3a]/40 rounded-full blur-[110px] -ml-48 -mb-48 pointer-events-none" />

          <div className="relative z-10 max-w-2xl mx-auto space-y-5">
            <span className="text-[11px] font-bold uppercase tracking-[0.25em] text-[#d4af64] block">
              Private Invitations &amp; Drops
            </span>
            <motion.h2
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5 }}
              className="text-3xl sm:text-4xl md:text-5xl font-display font-semibold leading-tight text-[#faf6ee]"
            >
              Join the {brandName} Club
            </motion.h2>
            <p className="text-[#c5d1ca] text-sm sm:text-base max-w-lg mx-auto leading-relaxed">
              Receive early access to festive launches, styling notes, and members-only privileges straight to your inbox.
            </p>

            <form
              onSubmit={handleSubscribe}
              className="flex flex-col sm:flex-row gap-3 max-w-lg mx-auto w-full pt-3"
            >
              <input
                type="email"
                placeholder="Enter your email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="bg-white/10 border border-white/20 rounded-full px-6 py-3.5 flex-grow focus:outline-none focus:border-[#d4af64] focus:ring-2 focus:ring-[#d4af64]/30 text-white placeholder-[#a6b5ac] text-sm"
              />
              <button
                type="submit"
                disabled={isSubmitting}
                className={`bg-[#d4af64] hover:bg-[#e1be74] text-[#0d1f18] px-8 py-3.5 rounded-full text-xs font-bold uppercase tracking-[0.14em] transition-all active:scale-95 whitespace-nowrap shadow-lg ${
                  isSubmitting ? "opacity-70 cursor-not-allowed" : ""
                }`}
              >
                {isSubmitting ? "Joining..." : "Subscribe"}
              </button>
            </form>
          </div>
        </div>
      </section>
    </main>
  );
}
