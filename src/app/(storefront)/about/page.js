"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { FiCheck, FiAward, FiUsers, FiTrendingUp } from "react-icons/fi";
import { BLUR_DATA_URL } from "@/lib/imageOptimizer";
import { useSettingsStore } from "@/store/settingsStore";

const HERO_IMG =
  "https://images.unsplash.com/photo-1441986300917-64674bd600d8?q=80&w=1600&auto=format&fit=crop";
const STORY_IMG =
  "https://images.unsplash.com/photo-1556761175-5973dc0f32e7?q=80&w=1200&auto=format&fit=crop";

export default function AboutPage() {
  const brandName = useSettingsStore((state) => state.settings?.siteName) || "GRABSZY";
  const [heroSrc, setHeroSrc] = useState(HERO_IMG);
  const [storySrc, setStorySrc] = useState(STORY_IMG);
  const [storyLoaded, setStoryLoaded] = useState(false);

  return (
    <div className="bg-bg-main">
      {/* Hero Section */}
      <section className="relative py-16 md:py-24 overflow-hidden bg-[#0d1f18] text-white isolate">
        <div className="absolute inset-0 z-0">
          <Image
            src={heroSrc}
            alt={`About ${brandName}`}
            fill
            sizes="100vw"
            priority
            placeholder="blur"
            blurDataURL={BLUR_DATA_URL}
            onError={() => setHeroSrc("/placeholder.png")}
            className="object-cover opacity-35"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/55 via-black/45 to-black/70" />
        </div>
        <div className="container mx-auto px-4 md:px-8 relative z-10 text-center">
          <span className="text-[#d4af64] font-bold tracking-widest uppercase text-sm md:text-base mb-4 block">
            Since 1999
          </span>
          <h1 className="text-3xl md:text-5xl font-display font-bold mb-6">
            We Are <span className="text-[#d4af64]">{brandName}</span>
          </h1>
          <p className="text-gray-200 text-lg md:text-xl max-w-2xl mx-auto">
            Bridging the gap between premium quality and wholesale prices for over 25 years.
          </p>
        </div>
      </section>

      {/* Our Story */}
      <section className="py-10 md:py-16">
        <div className="container mx-auto px-4 md:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-10 md:gap-12 items-center">
            <div className="relative w-full h-[320px] sm:h-[400px] md:h-[500px] rounded-[2rem] md:rounded-[2.5rem] overflow-hidden shadow-2xl border-4 border-bg-surface bg-bg-section isolate [transform:translateZ(0)]">
              {!storyLoaded && (
                <div
                  className="absolute inset-0 flex items-center justify-center bg-bg-section/60 z-[2] pointer-events-none"
                  aria-label="Loading"
                >
                  <span className="w-7 h-7 rounded-full border-2 border-primary/20 border-t-primary dark:border-[#d4af64]/25 dark:border-t-[#d4af64] animate-spin" />
                </div>
              )}
              <Image
                src={storySrc}
                alt="Our Story"
                fill
                sizes="(max-width: 768px) 95vw, 50vw"
                priority
                placeholder="blur"
                blurDataURL={BLUR_DATA_URL}
                onLoad={() => setStoryLoaded(true)}
                onError={() => {
                  setStorySrc("/placeholder.png");
                  setStoryLoaded(true);
                }}
                className={`object-cover hover:scale-105 transition-all duration-700 ${
                  storyLoaded ? "opacity-100" : "opacity-0"
                }`}
              />
            </div>

            <div className="space-y-6">
              <h2 className="text-3xl md:text-4xl font-display font-bold text-text-main">
                25 Years of <span className="text-primary dark:text-[#d4af64]">Excellence</span>
              </h2>
              <p className="text-text-muted leading-relaxed text-base md:text-lg">
                What started as a small wholesale operation two decades ago has grown into a trusted name in the industry. For over 25 years, we have been the silent force behind many successful retailers, providing them with top-tier products at unbeatable wholesale rates.
              </p>
              <p className="text-text-muted leading-relaxed text-base md:text-lg">
                Our journey has always been defined by one core principle:{" "}
                <strong className="text-text-main">Quality shouldn&apos;t come at a premium.</strong> We believe that everyone deserves access to high-standard goods without the exorbitant markups.
              </p>

              <div className="grid grid-cols-2 gap-4 sm:gap-6 pt-4">
                <div className="bg-bg-section/50 dark:bg-bg-section/20 p-5 sm:p-6 rounded-2xl border border-border-main">
                  <h4 className="text-3xl sm:text-4xl font-bold text-primary dark:text-[#d4af64] mb-2">
                    25+
                  </h4>
                  <p className="text-xs sm:text-sm font-bold text-text-muted uppercase tracking-wide">
                    Years Experience
                  </p>
                </div>
                <div className="bg-bg-section/50 dark:bg-bg-section/20 p-5 sm:p-6 rounded-2xl border border-border-main">
                  <h4 className="text-3xl sm:text-4xl font-bold text-primary dark:text-[#d4af64] mb-2">
                    10k+
                  </h4>
                  <p className="text-xs sm:text-sm font-bold text-text-muted uppercase tracking-wide">
                    Happy Customers
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Why Choose Us */}
      <section className="py-10 md:py-16 bg-bg-section/40 dark:bg-bg-section/10">
        <div className="container mx-auto px-4 md:px-8">
          <div className="text-center max-w-3xl mx-auto mb-12 md:mb-16">
            <h2 className="text-3xl md:text-4xl font-display font-bold text-text-main mb-4">
              Why Shop With Us?
            </h2>
            <p className="text-text-muted">We bring the wholesale advantage directly to your doorstep.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8">
            <div className="bg-bg-surface p-8 rounded-3xl shadow-sm border border-border-main hover:shadow-xl hover:-translate-y-1 transition-all">
              <div className="w-14 h-14 bg-primary/10 dark:bg-[#d4af64]/15 rounded-2xl flex items-center justify-center text-primary dark:text-[#d4af64] mb-6">
                <FiAward size={28} />
              </div>
              <h3 className="text-xl font-bold text-text-main mb-3">Premium Quality</h3>
              <p className="text-text-muted leading-relaxed">
                We don&apos;t compromise. Every product is hand-picked and rigorously checked to ensure it meets our 25-year standard of excellence.
              </p>
            </div>
            <div className="bg-bg-surface p-8 rounded-3xl shadow-sm border border-border-main hover:shadow-xl hover:-translate-y-1 transition-all">
              <div className="w-14 h-14 bg-primary/10 dark:bg-[#d4af64]/15 rounded-2xl flex items-center justify-center text-primary dark:text-[#d4af64] mb-6">
                <FiTrendingUp size={28} />
              </div>
              <h3 className="text-xl font-bold text-text-main mb-3">Wholesale Rates</h3>
              <p className="text-text-muted leading-relaxed">
                By cutting out the middlemen, we pass the savings directly to you. Get the best market rates without bulk buying requirements.
              </p>
            </div>
            <div className="bg-bg-surface p-8 rounded-3xl shadow-sm border border-border-main hover:shadow-xl hover:-translate-y-1 transition-all">
              <div className="w-14 h-14 bg-primary/10 dark:bg-[#d4af64]/15 rounded-2xl flex items-center justify-center text-primary dark:text-[#d4af64] mb-6">
                <FiUsers size={28} />
              </div>
              <h3 className="text-xl font-bold text-text-main mb-3">Direct Support</h3>
              <p className="text-text-muted leading-relaxed">
                Our dedicated team is always here to assist you. Experience personalized service that only an established business can provide.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Online Launch */}
      <section className="py-10 md:py-16 overflow-hidden">
        <div className="container mx-auto px-4 md:px-8">
          <div className="bg-[#0d1f18] rounded-[2rem] md:rounded-[3rem] p-8 md:p-16 relative overflow-hidden border border-[#b88b3b]/25">
            <div className="absolute top-0 right-0 w-96 h-96 bg-[#b88b3b]/20 blur-[100px] rounded-full translate-x-1/2 -translate-y-1/2 pointer-events-none" />
            <div className="absolute bottom-0 left-0 w-96 h-96 bg-[#1e6b52]/30 blur-[100px] rounded-full -translate-x-1/2 translate-y-1/2 pointer-events-none" />

            <div className="relative z-10 text-center max-w-3xl mx-auto">
              <span className="inline-block py-1 px-3 rounded-full bg-white/10 text-[#d4af64] border border-[#d4af64]/30 text-xs font-bold uppercase tracking-widest mb-6">
                New Chapter
              </span>
              <h2 className="text-3xl md:text-5xl font-display font-bold text-white mb-6">
                Doing It For You
              </h2>
              <p className="text-gray-300 text-base md:text-lg mb-10 leading-relaxed">
                After 25 years of dominating the wholesale market, we realized it was time to evolve. We&apos;ve launched our online store to bring our extensive catalog and unmatchable prices directly to the end consumer. No more barriers, just great products.
              </p>
              <Link
                href="/shop"
                className="inline-flex items-center gap-2 bg-[#d4af64] hover:bg-[#e5c377] text-[#0d1f18] px-8 py-4 rounded-xl font-bold transition-all shadow-lg"
              >
                Explore Our Collection <FiCheck />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
