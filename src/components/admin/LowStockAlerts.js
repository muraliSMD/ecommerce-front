"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  FiAlertTriangle,
  FiPackage,
  FiArrowRight,
  FiCheckCircle,
  FiChevronDown,
  FiChevronUp,
  FiSearch,
  FiX,
} from "react-icons/fi";
import { optimizeImageUrl, BLUR_DATA_URL } from "@/lib/imageOptimizer";
import { getColorValue, getClosestColorName } from "@/lib/colors";

const VARIANT_LOW_THRESHOLD = 5;
const SIMPLE_LOW_THRESHOLD = 10;

function formatVariantLabel(variant) {
  const parts = [];
  if (variant.color) {
    const colorName = variant.color.startsWith("#")
      ? getClosestColorName(variant.color) || variant.color
      : variant.color;
    parts.push(colorName);
  }
  if (variant.size) parts.push(variant.size);
  if (variant.length) parts.push(variant.length);
  if (variant.age) parts.push(variant.age);
  if (variant.nSize) parts.push(variant.nSize);
  if (variant.silkType) parts.push(variant.silkType);
  return parts.length > 0 ? parts.join(" · ") : "Variant";
}

export default function LowStockAlerts({ products = [], isLoading = false }) {
  const [filter, setFilter] = useState("all"); // "all" | "out" | "low"
  const [search, setSearch] = useState("");
  const [showAll, setShowAll] = useState(false);
  const [expandedProducts, setExpandedProducts] = useState({});

  const alertItems = useMemo(() => {
    if (!Array.isArray(products)) return [];

    const items = [];

    for (const product of products) {
      const hasVariants = Array.isArray(product.variants) && product.variants.length > 0;

      if (hasVariants) {
        const affectedVariants = product.variants
          .filter((v) => Number(v.stock ?? 0) <= VARIANT_LOW_THRESHOLD)
          .sort((a, b) => Number(a.stock ?? 0) - Number(b.stock ?? 0));

        if (affectedVariants.length === 0) continue;

        const outCount = affectedVariants.filter((v) => Number(v.stock ?? 0) <= 0).length;
        const minStock = Number(affectedVariants[0]?.stock ?? 0);
        const isOutOfStock = outCount > 0;
        const primaryImage =
          affectedVariants[0]?.images?.[0] ||
          product.images?.[0] ||
          product.variants?.[0]?.images?.[0] ||
          null;

        items.push({
          product,
          hasVariants: true,
          isOutOfStock,
          outCount,
          lowCount: affectedVariants.length - outCount,
          affectedVariants,
          minStock,
          threshold: VARIANT_LOW_THRESHOLD,
          primaryImage,
        });
      } else {
        const stock = Number(product.stock ?? 0);
        if (stock > SIMPLE_LOW_THRESHOLD) continue;

        items.push({
          product,
          hasVariants: false,
          isOutOfStock: stock <= 0,
          outCount: stock <= 0 ? 1 : 0,
          lowCount: stock > 0 ? 1 : 0,
          affectedVariants: [],
          minStock: stock,
          threshold: SIMPLE_LOW_THRESHOLD,
          primaryImage: product.images?.[0] || null,
        });
      }
    }

    // Sort: Out of stock first, then lowest stock count ascending
    return items.sort((a, b) => {
      if (a.isOutOfStock !== b.isOutOfStock) return a.isOutOfStock ? -1 : 1;
      if (a.minStock !== b.minStock) return a.minStock - b.minStock;
      return b.outCount - a.outCount;
    });
  }, [products]);

  const counts = useMemo(() => {
    const out = alertItems.filter((i) => i.isOutOfStock).length;
    const low = alertItems.length - out;
    return { all: alertItems.length, out, low };
  }, [alertItems]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return alertItems.filter((item) => {
      if (filter === "out" && !item.isOutOfStock) return false;
      if (filter === "low" && item.isOutOfStock) return false;
      if (q) {
        const nameMatch = item.product.name?.toLowerCase().includes(q);
        const skuMatch = item.product.sku?.toLowerCase().includes(q);
        const catMatch = item.product.category?.name?.toLowerCase().includes(q);
        if (!nameMatch && !skuMatch && !catMatch) return false;
      }
      return true;
    });
  }, [alertItems, filter, search]);

  const visibleItems = showAll ? filteredItems : filteredItems.slice(0, 6);

  const toggleExpand = (id) => {
    setExpandedProducts((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="bg-white rounded-[2.5rem] p-6 sm:p-8 shadow-xl shadow-black/5 border border-gray-100 relative overflow-hidden">
      {/* Subtle top severity accent */}
      {counts.out > 0 ? (
        <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-red-500 via-orange-400 to-amber-400" />
      ) : counts.low > 0 ? (
        <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-amber-400 to-yellow-300" />
      ) : (
        <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-emerald-400 to-teal-400" />
      )}

      {/* Header */}
      <div className="flex items-start justify-between gap-3 mb-5">
        <div className="flex items-center gap-3.5">
          <div
            className={`p-3 rounded-2xl flex-shrink-0 ${
              counts.out > 0
                ? "bg-red-50 text-red-600 ring-1 ring-red-100"
                : counts.low > 0
                ? "bg-amber-50 text-amber-600 ring-1 ring-amber-100"
                : "bg-emerald-50 text-emerald-600 ring-1 ring-emerald-100"
            }`}
          >
            {counts.all > 0 ? <FiAlertTriangle size={22} /> : <FiCheckCircle size={22} />}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-display font-bold text-gray-900">Stock Alerts</h2>
              {counts.all > 0 && (
                <span className="inline-flex items-center justify-center px-2 py-0.5 text-[11px] font-bold rounded-full bg-gray-900 text-white">
                  {counts.all}
                </span>
              )}
            </div>
            <p className="text-xs text-gray-500 mt-0.5">
              {counts.all === 0
                ? "Inventory is well stocked"
                : "Products requiring restock attention"}
            </p>
          </div>
        </div>

        <Link
          href="/admin/products"
          className="text-xs font-bold text-gray-500 hover:text-gray-900 inline-flex items-center gap-1 mt-1 transition-colors flex-shrink-0"
        >
          Inventory <FiArrowRight size={13} />
        </Link>
      </div>

      {/* Summary KPI Strip */}
      {counts.all > 0 && (
        <div className="grid grid-cols-2 gap-3 mb-5">
          <button
            type="button"
            onClick={() => setFilter(filter === "out" ? "all" : "out")}
            className={`text-left p-3.5 rounded-2xl border transition-all ${
              filter === "out"
                ? "bg-red-50 border-red-300 ring-2 ring-red-100"
                : "bg-red-50/40 border-red-100 hover:bg-red-50/80"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-red-600">
                Out of Stock
              </span>
              <span className="w-2 h-2 rounded-full bg-red-500" />
            </div>
            <p className="text-2xl font-display font-bold text-gray-900 mt-1">{counts.out}</p>
          </button>

          <button
            type="button"
            onClick={() => setFilter(filter === "low" ? "all" : "low")}
            className={`text-left p-3.5 rounded-2xl border transition-all ${
              filter === "low"
                ? "bg-amber-50 border-amber-300 ring-2 ring-amber-100"
                : "bg-amber-50/40 border-amber-100 hover:bg-amber-50/80"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700">
                Running Low
              </span>
              <span className="w-2 h-2 rounded-full bg-amber-500" />
            </div>
            <p className="text-2xl font-display font-bold text-gray-900 mt-1">{counts.low}</p>
          </button>
        </div>
      )}

      {/* Filter Tabs & Search */}
      {counts.all > 0 && (
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-6">
          <div className="flex items-center gap-1.5 bg-gray-100/80 p-1 rounded-xl w-full md:w-auto md:min-w-[320px]">
            {[
              { id: "all", label: "All", count: counts.all },
              { id: "out", label: "Out of Stock", count: counts.out },
              { id: "low", label: "Low Stock", count: counts.low },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${
                  filter === tab.id
                    ? "bg-white text-gray-900 shadow-sm"
                    : "text-gray-500 hover:text-gray-800"
                }`}
              >
                {tab.label}
                <span className="ml-1 text-[10px] opacity-65">({tab.count})</span>
              </button>
            ))}
          </div>

          {counts.all > 4 && (
            <div className="relative w-full md:w-72">
              <FiSearch
                size={14}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search low stock by name or SKU..."
                className="w-full pl-9 pr-8 py-2 text-xs bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:bg-white focus:border-gray-400 transition-colors text-gray-800 placeholder:text-gray-400"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 p-0.5"
                >
                  <FiX size={13} />
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* List */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 animate-pulse">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-24 bg-gray-100 rounded-2xl" />
          ))}
        </div>
      ) : counts.all === 0 ? (
        <div className="text-center py-8 px-4 rounded-2xl bg-emerald-50/50 border border-emerald-100">
          <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto mb-3">
            <FiCheckCircle size={22} />
          </div>
          <p className="font-bold text-sm text-gray-900">All stock levels are healthy</p>
          <p className="text-xs text-gray-500 mt-1">
            No products or variants are currently below threshold.
          </p>
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="text-center py-8 px-4 rounded-2xl bg-gray-50 border border-gray-100">
          <p className="font-semibold text-sm text-gray-700">No matching alerts</p>
          <button
            type="button"
            onClick={() => {
              setFilter("all");
              setSearch("");
            }}
            className="text-xs font-bold text-primary hover:underline mt-1.5"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {visibleItems.map((item) => {
            const { product, hasVariants, isOutOfStock, affectedVariants, minStock, threshold, primaryImage } =
              item;
            const isExpanded = Boolean(expandedProducts[product._id]);
            const displayedVariants = isExpanded
              ? affectedVariants
              : affectedVariants.slice(0, 3);
            const hiddenVariantCount = affectedVariants.length - displayedVariants.length;

            // Progress fill percentage against threshold
            const stockPct = Math.max(0, Math.min(100, Math.round((minStock / threshold) * 100)));

            return (
              <div
                key={product._id}
                className={`p-3.5 rounded-2xl border transition-all ${
                  isOutOfStock
                    ? "bg-red-50/45 border-red-200/80 hover:border-red-300"
                    : "bg-amber-50/35 border-amber-200/70 hover:border-amber-300"
                }`}
              >
                <div className="flex items-start gap-3">
                  {/* Thumbnail */}
                  <Link
                    href={`/admin/products/edit/${product._id}`}
                    className="relative w-12 h-14 rounded-xl overflow-hidden bg-white border border-gray-200/80 flex-shrink-0 flex items-center justify-center"
                  >
                    {primaryImage ? (
                      <Image
                        src={optimizeImageUrl(primaryImage, { width: 120 })}
                        alt={product.name}
                        fill
                        sizes="48px"
                        placeholder="blur"
                        blurDataURL={BLUR_DATA_URL}
                        className="object-cover"
                      />
                    ) : (
                      <FiPackage className="text-gray-300" size={18} />
                    )}
                    <span
                      className={`absolute top-1 right-1 w-2.5 h-2.5 rounded-full ring-2 ring-white ${
                        isOutOfStock ? "bg-red-500" : "bg-amber-500"
                      }`}
                    />
                  </Link>

                  {/* Product Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <Link
                          href={`/admin/products/edit/${product._id}`}
                          className="font-bold text-sm text-gray-900 hover:text-primary transition-colors line-clamp-1 block"
                          title={product.name}
                        >
                          {product.name}
                        </Link>
                        <div className="flex flex-wrap items-center gap-1.5 mt-0.5 text-[11px] text-gray-500">
                          {product.sku && (
                            <span className="font-mono text-[10px] bg-white/80 px-1.5 py-0.5 rounded border border-gray-200/70">
                              {product.sku}
                            </span>
                          )}
                          {product.isActive === false && (
                            <span className="text-[9px] font-bold uppercase tracking-wider bg-gray-200 text-gray-700 px-1.5 py-0.5 rounded">
                              Disabled
                            </span>
                          )}
                          {product.isPreBook && (
                            <span className="text-[9px] font-bold uppercase tracking-wider bg-indigo-100 text-indigo-700 px-1.5 py-0.5 rounded">
                              Pre-Book
                            </span>
                          )}
                          {product.category?.name && (
                            <span className="truncate">{product.category.name}</span>
                          )}
                        </div>
                      </div>

                      <Link
                        href={`/admin/products/edit/${product._id}`}
                        className={`text-[11px] px-3 py-1.5 rounded-xl font-bold transition-all flex-shrink-0 shadow-xs active:scale-95 ${
                          isOutOfStock
                            ? "bg-red-600 text-white hover:bg-red-700"
                            : "bg-gray-900 text-white hover:bg-gray-800"
                        }`}
                      >
                        Restock
                      </Link>
                    </div>

                    {/* Stock Level Bar & Status */}
                    {!hasVariants ? (
                      <div className="mt-2.5">
                        <div className="flex items-center justify-between text-[11px] mb-1">
                          <span
                            className={`font-bold ${
                              isOutOfStock ? "text-red-600" : "text-amber-700"
                            }`}
                          >
                            {isOutOfStock ? "Out of stock" : `${minStock} left in stock`}
                          </span>
                          <span className="text-[10px] text-gray-400">
                            Min {threshold}
                          </span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-gray-200/80 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all ${
                              isOutOfStock ? "bg-red-500" : "bg-amber-500"
                            }`}
                            style={{ width: `${isOutOfStock ? 6 : Math.max(stockPct, 12)}%` }}
                          />
                        </div>
                      </div>
                    ) : (
                      /* Variant Breakdown Pills */
                      <div className="mt-2.5">
                        <div className="flex flex-wrap gap-1.5">
                          {displayedVariants.map((variant, idx) => {
                            const vStock = Number(variant.stock ?? 0);
                            const vOut = vStock <= 0;
                            return (
                              <span
                                key={variant._id || idx}
                                className={`inline-flex items-center gap-1.5 text-[10px] font-semibold px-2 py-1 rounded-lg border ${
                                  vOut
                                    ? "bg-red-100/80 text-red-700 border-red-200"
                                    : "bg-white text-amber-800 border-amber-200"
                                }`}
                              >
                                {variant.color && (
                                  <span
                                    className="w-2 h-2 rounded-full border border-black/15 flex-shrink-0"
                                    style={{ backgroundColor: getColorValue(variant.color) }}
                                  />
                                )}
                                <span className="truncate max-w-[110px]">
                                  {formatVariantLabel(variant)}
                                </span>
                                <span
                                  className={`font-bold px-1 rounded ${
                                    vOut
                                      ? "bg-red-600 text-white"
                                      : "bg-amber-100 text-amber-800"
                                  }`}
                                >
                                  {vOut ? "0" : vStock}
                                </span>
                              </span>
                            );
                          })}

                          {hiddenVariantCount > 0 && (
                            <button
                              type="button"
                              onClick={() => toggleExpand(product._id)}
                              className="inline-flex items-center gap-0.5 text-[10px] font-bold px-2 py-1 rounded-lg bg-white/80 hover:bg-white text-gray-600 border border-gray-200 transition-colors"
                            >
                              +{hiddenVariantCount} more
                            </button>
                          )}

                          {isExpanded && affectedVariants.length > 3 && (
                            <button
                              type="button"
                              onClick={() => toggleExpand(product._id)}
                              className="inline-flex items-center gap-0.5 text-[10px] font-bold px-2 py-1 rounded-lg bg-white/80 hover:bg-white text-gray-600 border border-gray-200 transition-colors"
                            >
                              Less
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
          </div>

          {/* Show More / Show Less */}
          {filteredItems.length > 6 && (
            <button
              type="button"
              onClick={() => setShowAll((prev) => !prev)}
              className="w-full py-2.5 mt-1 rounded-xl border border-gray-200 bg-gray-50 hover:bg-gray-100 text-xs font-bold text-gray-700 flex items-center justify-center gap-1.5 transition-colors"
            >
              {showAll ? (
                <>
                  Show fewer alerts <FiChevronUp size={14} />
                </>
              ) : (
                <>
                  Show all {filteredItems.length} alerts <FiChevronDown size={14} />
                </>
              )}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
