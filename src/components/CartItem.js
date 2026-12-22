"use client";
import Image from "next/image";
import { FiMinus, FiPlus, FiTrash2 } from "react-icons/fi";
import { useSettingsStore } from "@/store/settingsStore";
import { motion, AnimatePresence } from "framer-motion";
import { getClosestColorName, getColorValue } from "@/lib/colors";

export default function CartItem({ item, onRemove, onIncrement, onDecrement }) {
  const formatPrice = useSettingsStore((state) => state.formatPrice);
  const price = Number(item.variant?.price ?? item.product?.price ?? 0);
  const image = item.variant?.images?.[0] || item.product?.images?.[0] || "/placeholder.png";

  const resolveColorName = (color) => {
    if (!color) return "";
    if (color.startsWith("#")) {
      const name = getClosestColorName(color);
      return name || color;
    }
    return color;
  };

  return (
    <div className="group bg-bg-surface rounded-2xl sm:rounded-[2rem] p-3 sm:p-4 flex gap-3.5 sm:gap-6 items-start sm:items-center border border-border-main hover:border-primary/20 transition-all hover:shadow-xl hover:shadow-black/5">
      <div className="w-20 h-24 sm:w-28 sm:h-32 rounded-xl sm:rounded-2xl overflow-hidden bg-bg-section/30 dark:bg-bg-section/10 flex-shrink-0 relative">
        <Image 
            src={image} 
            alt={item.product?.name || "Product"} 
            fill 
            sizes="(max-width: 640px) 84px, 128px"
            className="object-cover group-hover:scale-110 transition-transform duration-500" 
        />
      </div>

      <div className="flex-grow min-w-0 space-y-2">
        <div className="flex justify-between items-start gap-2">
          <div className="min-w-0">
            <h3 className="text-sm sm:text-lg font-display font-bold text-text-main line-clamp-2 sm:line-clamp-1 leading-snug">{item.product?.name || "Unknown Product"}</h3>
            {item.variant && (
              <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1 mt-1 text-[10px] font-bold uppercase tracking-wider text-text-muted">
                {item.variant.color && (
                  <div className="flex items-center gap-1.5 bg-bg-section/60 dark:bg-bg-section/20 border border-border-main/50 px-2 py-0.5 rounded-full">
                    <span 
                      className="w-2.5 h-2.5 rounded-full border border-border-main/50 inline-block shadow-inner flex-shrink-0"
                      style={{ backgroundColor: getColorValue(item.variant.color) }}
                    />
                    <span>{resolveColorName(item.variant.color)}</span>
                  </div>
                )}
                {Object.entries(item.variant)
                  .filter(([k, v]) => v && !['color', '_id', 'stock', 'price', 'images', 'mrp', 'discount', 'sku', 'videos'].includes(k))
                  .map(([k, v]) => (
                    <span key={k} className="bg-bg-section/60 dark:bg-bg-section/20 border border-border-main/50 px-2 py-0.5 rounded-full">
                      {v}
                    </span>
                  ))
                }
              </div>
            )}
            {item.isPreBook && (
              <div className="mt-1">
                <span className="bg-primary/10 text-primary text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider border border-primary/20">
                  Pre-book
                </span>
              </div>
            )}
          </div>
          <button 
            type="button"
            onClick={onRemove}
            aria-label="Remove item"
            className="text-text-muted hover:text-red-500 transition-colors p-1.5 sm:p-2 flex-shrink-0"
          >
            <FiTrash2 size={18} />
          </button>
        </div>

        <div className="flex flex-col gap-2 pt-1 sm:pt-2">
          <div className="flex justify-between items-center gap-2 flex-wrap">
            <p className="text-base sm:text-xl font-bold text-text-main">{formatPrice(price)}</p>
            
            <div className="flex items-center bg-bg-section/40 dark:bg-bg-section/20 border border-border-main rounded-xl p-0.5 sm:p-1">
              <button 
                type="button"
                onClick={onDecrement}
                aria-label="Decrease quantity"
                className="w-7 h-7 sm:w-8 sm:h-8 flex items-center justify-center text-text-muted hover:text-primary transition-colors"
              >
                <FiMinus size={13} />
              </button>
              <span className="w-7 sm:w-8 text-center font-bold text-xs sm:text-sm text-text-main">{item.quantity}</span>
              <button 
                type="button"
                onClick={onIncrement}
                aria-label="Increase quantity"
                className="w-7 h-7 sm:w-8 sm:h-8 flex items-center justify-center text-text-muted hover:text-primary transition-colors"
              >
                <FiPlus size={13} />
              </button>
            </div>
          </div>

          <AnimatePresence>
            {item.quantity > 3 && (
              <motion.div
                key="bulk-warning"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="bg-blue-50 border border-blue-100 rounded-xl p-3 flex gap-2 text-blue-700 overflow-hidden mt-1"
              >
                <p className="text-[11px] font-medium leading-tight">
                  <strong>Bulk Order:</strong> This item requires custom manufacturing due to quantity (3+).
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

