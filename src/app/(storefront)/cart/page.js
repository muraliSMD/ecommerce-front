"use client";

import { useCartStore } from "@/store/cartStore";
import { useSettingsStore } from "@/store/settingsStore";
import CartItem from "@/components/CartItem";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { FiShoppingBag, FiArrowRight } from "react-icons/fi";
import ConfirmationModal from "@/components/ConfirmationModal";
import { useState, useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useUserStore } from "@/store/userStore";

export default function CartPage() {
  const items = useCartStore((state) => state.items);
  const addToCart = useCartStore((state) => state.addToCart);
  const removeFromCart = useCartStore((state) => state.removeFromCart);
  const isHydrated = useCartStore((state) => state.isHydrated);

  const settings = useSettingsStore((state) => state.settings);
  const formatPrice = useSettingsStore((state) => state.formatPrice);

  const { userInfo } = useUserStore();
  const queryClient = useQueryClient();

  const [itemToDelete, setItemToDelete] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Pre-fetch addresses if logged in
  useEffect(() => {
    if (userInfo?._id) {
      queryClient.prefetchQuery({
        queryKey: ["user-addresses", userInfo._id],
        queryFn: async () => {
          const { data } = await api.get("/user/addresses?limit=100");
          return data;
        },
        staleTime: 5 * 60 * 1000,
      });
    }
  }, [userInfo, queryClient]);

  const handleDeleteClick = (product, variant) => {
    setItemToDelete({ product, variant });
    setIsModalOpen(true);
  };

  const confirmDelete = () => {
    if (itemToDelete) {
      removeFromCart(itemToDelete.product, itemToDelete.variant);
      setItemToDelete(null);
    }
  };

  const total = items.reduce(
    (sum, i) => sum + (i.product ? Number(i.variant?.price ?? i.product.price ?? 0) * i.quantity : 0),
    0
  );

  if (!isHydrated) return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-primary"></div>
    </div>
  );

  if (!items.length) return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center space-y-6">
      <div className="w-24 h-24 bg-bg-section/50 dark:bg-bg-section/10 rounded-full flex items-center justify-center text-text-muted">
        <FiShoppingBag size={48} />
      </div>
      <h2 className="text-3xl font-display font-bold text-text-main">Your cart is empty</h2>
      <p className="text-text-muted">Looks like you haven&apos;t added anything to your cart yet.</p>
      <Link href="/" className="bg-primary text-white px-8 py-3 rounded-2xl font-bold hover:bg-secondary transition-all">
        Start Shopping
      </Link>
    </div>
  );

  return (
    <main className="bg-bg-main min-h-screen pt-4 pb-8 md:pb-12">
      <div className="container mx-auto px-4 md:px-8">

        <h1 className="text-2xl sm:text-3xl md:text-4xl font-display font-bold mb-5 sm:mb-8 text-text-main">Shopping Cart</h1>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-12">
          {/* Cart Items */}
          <div className="lg:col-span-8 space-y-4 sm:space-y-6">
            <AnimatePresence>
              {items.filter(item => item.product).map((item, index) => (
                <motion.div
                  key={`${item.product?._id || index}-${item.variant?.color}-${item.variant?.size}-${index}`}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ delay: index * 0.1 }}
                >
                  <CartItem
                    item={item}
                    onRemove={() => handleDeleteClick(item.product, item.variant)}
                    onIncrement={() => addToCart(item.product, 1, item.variant)}
                    onDecrement={() => addToCart(item.product, -1, item.variant)}
                  />
                </motion.div>
              ))}
            </AnimatePresence>
          </div>

          <div className="lg:col-span-4">
            <motion.div 
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="bg-bg-surface rounded-2xl sm:rounded-[2.5rem] p-5 sm:p-8 shadow-xl shadow-black/5 border border-border-main sticky top-28"
            >
              <h2 className="text-xl sm:text-2xl font-display font-bold mb-5 sm:mb-8 text-text-main">Order Summary</h2>
              
              <div className="space-y-4 mb-8">
                <div className="flex justify-between text-text-muted">
                  <span>Subtotal</span>
                  <span className="text-text-main font-bold">{formatPrice(total)}</span>
                </div>
                <div className="flex justify-between text-text-muted">
                  <span>Tax & Shipping</span>
                  <span className="text-text-muted font-medium italic">Calculated at checkout</span>
                </div>
                <div className="h-px bg-border-main my-4" />
                <div className="flex justify-between text-xl font-bold text-text-main">
                  <span>Estimated Total</span>
                  <span>{formatPrice(total)}</span>
                </div>
              </div>

              <AnimatePresence>
                {items.some(i => i.quantity > 3) && (
                  <motion.div
                    key="bulk-shipping-note"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 10 }}
                    className="mb-6 p-4 bg-orange-50 border border-orange-100 rounded-2xl text-orange-800 text-xs leading-relaxed"
                  >
                    <strong>Note:</strong> Your order contains bulk items (3+ units). These require custom manufacturing before dispatch.
                  </motion.div>
                )}
                {items.some(i => i.isPreBook) && (
                  <motion.div
                    key="pre-book-note"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 10 }}
                    className="mb-6 p-4 bg-primary/5 border border-primary/10 rounded-2xl text-primary/80 text-xs leading-relaxed"
                  >
                    <strong>Note:</strong> Your order contains pre-book items. These will be delivered within 10 days from order confirmation.
                  </motion.div>
                )}
              </AnimatePresence>

              <Link
                href="/checkout"
                className="w-full bg-primary hover:bg-secondary text-white py-5 rounded-2xl font-bold flex items-center justify-center gap-3 transition-all shadow-lg shadow-primary/20 active:scale-[0.98]"
              >
                Checkout Now <FiArrowRight />
              </Link>
              
              <p className="text-center text-xs text-text-muted mt-6 px-4">
                Prices are in {settings.currency}. Shipping and taxes calculated at checkout.
              </p>
            </motion.div>
          </div>
        </div>
      </div>

      <ConfirmationModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onConfirm={confirmDelete}
        title="Remove Item?"
        message="Are you sure you want to remove this item from your cart? You'll have to find it again if you change your mind."
        confirmText="Remove Item"
        cancelText="Keep Item"
        type="danger"
      />
    </main>
  );
}

