"use client";

import Link from "next/link";
import Image from "next/image";
import { FiPlus, FiArrowRight, FiHeart, FiStar, FiShoppingBag } from "react-icons/fi";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import toast from "react-hot-toast";
import { useSettingsStore } from "@/store/settingsStore";
import { useWishlistStore } from "@/store/wishlistStore";
import { getColorValue } from "@/lib/colors";
import { optimizeImageUrl, BLUR_DATA_URL } from "@/lib/imageOptimizer";

const FALLBACK_IMG =
  "https://images.unsplash.com/photo-1523381210434-271e8be1f52b?q=80&w=800";

export default function ProductCard({ product, onAddToCart, priority = false }) {
  const [hasHovered, setHasHovered] = useState(false);
  const [loadedSrc, setLoadedSrc] = useState(null);
  const hasVariants = product.variants && product.variants.length > 1;
  const formatPrice = useSettingsStore((state) => state.formatPrice);
  const brandName = useSettingsStore((state) => state.settings?.siteName) || "GRABSZY";
  const { addItem, removeItem, isInWishlist } = useWishlistStore();
  const router = useRouter();

  const wishlisted = isInWishlist(product._id);

  const validVideos = useMemo(
    () => (product.videos || []).filter((v) => typeof v === "string" && v.trim() !== ""),
    [product.videos]
  );

  const validImages = useMemo(() => {
    const main = (product.images || []).filter(
      (img) => typeof img === "string" && img.trim() !== ""
    );
    const variantImgs = (product.variants || [])
      .flatMap((v) => v.images || [])
      .filter((img) => typeof img === "string" && img.trim() !== "");
    return [...new Set([...main, ...variantImgs])];
  }, [product.images, product.variants]);

  const primaryImage = optimizeImageUrl(validImages[0] || FALLBACK_IMG, { width: 600 });
  const secondaryImage = validImages[1] ? optimizeImageUrl(validImages[1], { width: 600 }) : null;

  const swatchColors = useMemo(() => {
    const colors = (product.variants || []).map((v) => v.color).filter(Boolean);
    if (product.color) colors.unshift(product.color);
    return [...new Set(colors)];
  }, [product.variants, product.color]);

  const isPreBook = Boolean(
    product.isPreBook || (hasVariants && product.variants.some((v) => v.isPreBook))
  );

  const isOutOfStock = hasVariants
    ? product.variants.every((v) => v.stock <= 0 && !v.isPreBook && !product.isPreBook)
    : (product.stock <= 0 && !product.isPreBook) ||
      (product.variants?.length === 1 &&
        product.variants[0].stock <= 0 &&
        !product.variants[0].isPreBook &&
        !product.isPreBook);

  const discountPercent =
    product.discount ||
    (Number(product.mrp) > Number(product.price)
      ? Math.round(((Number(product.mrp) - Number(product.price)) / Number(product.mrp)) * 100)
      : 0);

  const categoryLabel =
    product.category?.name ||
    (typeof product.category === "string" && !/^[0-9a-fA-F]{24}$/.test(product.category)
      ? product.category
      : "Collection");

  const productHref = `/product/${product.slug || product._id}`;

  const handleToggleWishlist = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (wishlisted) {
      removeItem(product._id);
      toast.success("Removed from wishlist");
    } else {
      addItem(product);
      toast.success("Saved to wishlist");
    }
  };

  return (
    <article
      onMouseEnter={() => {
        if (secondaryImage && !hasHovered) setHasHovered(true);
      }}
      className="group card-hover bg-bg-card rounded-2xl border border-border-main/80 hover:border-secondary/40 overflow-hidden relative h-full flex flex-col"
    >
      {/* Media Frame — Editorial 4:5 Fashion Portrait Ratio */}
      <div className="relative aspect-[4/5] w-full overflow-hidden bg-bg-section/60">
        <Link href={productHref} className="block w-full h-full relative">
          {validVideos.length > 0 ? (
            <video
              src={validVideos[0]}
              autoPlay
              muted
              loop
              playsInline
              preload="metadata"
              className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
            />
          ) : (
            <>
              {loadedSrc !== primaryImage && (
                <div
                  className="absolute inset-0 bg-bg-section/50 flex items-center justify-center pointer-events-none z-[2]"
                  aria-label="Loading image"
                >
                  <span className="w-6 h-6 rounded-full border-2 border-primary/20 border-t-primary dark:border-[#d4af64]/25 dark:border-t-[#d4af64] animate-spin" />
                </div>
              )}
              <Image
                src={primaryImage}
                alt={`${product.name} - ${categoryLabel} | ${brandName}`}
                fill
                sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 22vw"
                placeholder="blur"
                blurDataURL={BLUR_DATA_URL}
                onLoad={() => setLoadedSrc(primaryImage)}
                onError={() => setLoadedSrc(primaryImage)}
                className={`object-cover transition-all duration-500 ease-out group-hover:scale-105 ${
                  loadedSrc === primaryImage ? "opacity-100" : "opacity-0"
                } ${
                  secondaryImage && hasHovered ? "group-hover:opacity-0" : ""
                }`}
                priority={priority}
              />
              {secondaryImage && hasHovered && (
                <Image
                  src={secondaryImage}
                  alt={`${product.name} alternate view`}
                  fill
                  sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 22vw"
                  className="object-cover opacity-0 scale-105 group-hover:opacity-100 group-hover:scale-100 transition-all duration-700 ease-out"
                />
              )}
            </>
          )}

          {/* Subtle Editorial Vignette on Hover */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />
        </Link>

        {/* Top-Left Badges */}
        <div className="absolute top-2.5 left-2.5 flex flex-col gap-1.5 z-10 pointer-events-none">
          {discountPercent > 0 && (
            <span className="bg-primary text-white text-[10px] font-bold px-2.5 py-1 rounded-full tracking-wider shadow-sm">
              -{discountPercent}%
            </span>
          )}
          {isPreBook && (
            <span className="bg-secondary text-white text-[9px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider shadow-sm">
              Pre-Book
            </span>
          )}
        </div>

        {/* Floating Wishlist Button */}
        <button
          type="button"
          onClick={handleToggleWishlist}
          aria-label={wishlisted ? "Remove from wishlist" : "Add to wishlist"}
          className={`absolute top-2.5 right-2.5 z-10 w-8 h-8 md:w-9 md:h-9 rounded-full flex items-center justify-center backdrop-blur-md border transition-all duration-300 active:scale-90 ${
            wishlisted
              ? "bg-rose-500 text-white border-rose-500 shadow-md"
              : "bg-white/85 dark:bg-black/50 text-gray-800 dark:text-white border-white/60 dark:border-white/15 hover:bg-primary hover:text-white hover:border-primary"
          }`}
        >
          <FiHeart size={14} className={wishlisted ? "fill-current" : ""} />
        </button>

        {/* Rating Pill (Bottom-Left) */}
        {Number(product.rating) > 0 && (
          <div className="absolute bottom-2.5 left-2.5 z-10 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/90 dark:bg-black/70 backdrop-blur-md text-[10px] font-bold text-gray-900 dark:text-white shadow-sm group-hover:opacity-0 transition-opacity">
            <FiStar className="w-3 h-3 text-secondary fill-current" />
            <span>{Number(product.rating).toFixed(1)}</span>
          </div>
        )}

        {/* Out of Stock Overlay */}
        {isOutOfStock && (
          <div className="absolute inset-0 z-10 bg-black/30 backdrop-blur-[1px] flex items-center justify-center pointer-events-none">
            <span className="bg-black/75 text-white text-[10px] font-bold uppercase tracking-[0.2em] px-4 py-2 rounded-full border border-white/20">
              Sold Out
            </span>
          </div>
        )}

        {/* Desktop Hover Quick-Action Bar */}
        {!isOutOfStock && (
          <div className="hidden md:flex absolute inset-x-2.5 bottom-2.5 z-20 gap-1.5 translate-y-3 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-300">
            {hasVariants ? (
              <Link
                href={productHref}
                className="w-full py-2.5 px-3 rounded-xl bg-white/95 dark:bg-bg-surface/95 backdrop-blur-md text-gray-900 dark:text-text-main hover:bg-primary hover:text-white text-[11px] font-bold tracking-wide flex items-center justify-center gap-1.5 shadow-lg transition-colors"
              >
                {isPreBook ? "Pre-Book Options" : "Select Options"}
                <FiArrowRight size={13} />
              </Link>
            ) : (
              <>
                {!isPreBook && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      const variant = product.variants?.length === 1 ? product.variants[0] : null;
                      onAddToCart?.(product, 1, variant);
                    }}
                    className="flex-1 py-2.5 px-2.5 rounded-xl bg-white/95 dark:bg-bg-surface/95 backdrop-blur-md text-gray-900 dark:text-text-main hover:bg-primary hover:text-white text-[11px] font-bold flex items-center justify-center gap-1 shadow-lg transition-colors"
                  >
                    <FiPlus size={13} /> Add
                  </button>
                )}
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    const variant = product.variants?.length === 1 ? product.variants[0] : null;
                    onAddToCart?.(product, 1, variant);
                    router.push(isPreBook ? "/cart" : "/checkout");
                  }}
                  className="flex-1 py-2.5 px-2.5 rounded-xl bg-btn-dark text-btn-text hover:bg-primary hover:text-white text-[11px] font-bold flex items-center justify-center gap-1 shadow-lg transition-colors"
                >
                  <FiShoppingBag size={12} /> {isPreBook ? "Pre-Book" : "Buy Now"}
                </button>
              </>
            )}
          </div>
        )}
      </div>

      {/* Card Body */}
      <div className="p-3 md:p-3.5 flex flex-col justify-between flex-grow gap-2">
        <div className="space-y-1">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[10px] font-semibold text-secondary uppercase tracking-[0.14em] truncate">
              {categoryLabel}
            </p>
            {swatchColors.length > 0 && (
              <div className="flex items-center gap-1 flex-shrink-0">
                {swatchColors.slice(0, 3).map((color, idx) => (
                  <span
                    key={idx}
                    title={color}
                    className="w-2.5 h-2.5 rounded-full border border-black/15 dark:border-white/25 shadow-2xs"
                    style={{ backgroundColor: getColorValue(color) }}
                  />
                ))}
                {swatchColors.length > 3 && (
                  <span className="text-[9px] text-text-muted font-semibold">
                    +{swatchColors.length - 3}
                  </span>
                )}
              </div>
            )}
          </div>

          <Link href={productHref} className="block">
            <h3
              className="text-sm font-semibold text-text-main group-hover:text-primary transition-colors line-clamp-1 leading-snug"
              title={product.name}
            >
              {product.name}
            </h3>
          </Link>

          <div className="flex items-baseline gap-2 pt-0.5">
            <p className="text-sm font-bold text-text-main tracking-tight">
              {formatPrice(product.price)}
            </p>
            {Number(product.mrp) > Number(product.price) && (
              <p className="text-[11px] text-text-muted line-through">
                {formatPrice(product.mrp)}
              </p>
            )}
          </div>
        </div>

        {/* Mobile Compact Action Row (hidden on md+ where hover quick-bar handles it) */}
        <div className="md:hidden pt-1">
          {isOutOfStock ? (
            <span className="block w-full text-center py-1.5 rounded-lg text-[10px] font-bold bg-bg-section text-text-muted">
              Sold Out
            </span>
          ) : hasVariants ? (
            <Link
              href={productHref}
              className="flex items-center justify-center gap-1 w-full py-2 rounded-xl text-[11px] font-bold bg-btn-dark text-btn-text hover:bg-btn-dark-hover transition-colors"
            >
              {isPreBook ? "Pre-Book" : "View Options"} <FiArrowRight size={11} />
            </Link>
          ) : (
            <div className="flex gap-1.5">
              {!isPreBook && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    const variant = product.variants?.length === 1 ? product.variants[0] : null;
                    onAddToCart?.(product, 1, variant);
                  }}
                  className="flex-1 flex items-center justify-center gap-1 py-2 rounded-xl text-[11px] font-bold border border-border-main bg-bg-surface text-text-main active:scale-95"
                >
                  <FiPlus size={11} /> Add
                </button>
              )}
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  const variant = product.variants?.length === 1 ? product.variants[0] : null;
                  onAddToCart?.(product, 1, variant);
                  router.push(isPreBook ? "/cart" : "/checkout");
                }}
                className="flex-1 flex items-center justify-center gap-1 py-2 rounded-xl text-[11px] font-bold bg-btn-dark text-btn-text active:scale-95"
              >
                {isPreBook ? "Pre-Book" : "Buy"}
              </button>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
