"use client";

import { useState, useRef, useEffect } from "react";
import { useSettingsStore } from "@/store/settingsStore";
import { AnimatePresence, motion } from "framer-motion";
import {
  FiMessageSquare,
  FiX,
  FiSend,
  FiHelpCircle,
  FiDownload,
  FiShoppingBag,
} from "react-icons/fi";
import { FaWhatsapp } from "react-icons/fa";
import Link from "next/link";
import Image from "next/image";
import { api } from "@/lib/api";
import usePwaInstall from "@/hooks/usePwaInstall";

function resolveProductImage(p) {
  if (!p) return "";
  if (typeof p.image === "string" && p.image.trim() !== "") return p.image.trim();
  const mainImg = (p.images || []).find(
    (img) => typeof img === "string" && img.trim() !== ""
  );
  if (mainImg) return mainImg.trim();
  const variantImg = (p.variants || [])
    .flatMap((v) => v.images || [])
    .find((img) => typeof img === "string" && img.trim() !== "");
  return variantImg ? variantImg.trim() : "";
}

function ChatProductThumb({ src, alt }) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div className="w-11 h-11 rounded-lg bg-bg-section flex items-center justify-center border border-gray-200/70 flex-shrink-0 text-primary">
        <FiShoppingBag size={16} />
      </div>
    );
  }

  return (
    <div className="w-11 h-11 rounded-lg overflow-hidden relative border border-gray-200/70 bg-gray-100 flex-shrink-0">
      <Image
        src={src}
        alt={alt || "Product"}
        fill
        sizes="48px"
        className="object-cover"
        onError={() => setFailed(true)}
      />
    </div>
  );
}

export default function ChatWidget() {
  const { settings, isLoading, formatPrice } = useSettingsStore();
  const { isInstallable, install } = usePwaInstall();
  const [isOpen, setIsOpen] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [messages, setMessages] = useState([
    { type: "bot", text: "Hi there! 👋 How can I help you today?" },
  ]);
  const [trendingProducts, setTrendingProducts] = useState([]);
  const [recentViews, setRecentViews] = useState([]);
  const [recentSearches, setRecentSearches] = useState([]);
  const [inputText, setInputText] = useState("");
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isOpen]);

  // Fetch Trending and Recent Views on Open (and backfill missing images for older localStorage entries)
  useEffect(() => {
    if (!isOpen) return;

    let cancelled = false;

    const fetchData = async () => {
      try {
        const { data } = await api.get("/products?limit=5&isFeatured=true");
        if (!cancelled) setTrendingProducts(Array.isArray(data) ? data : []);

        const rawViews = JSON.parse(localStorage.getItem("recent_views") || "[]");
        const topViews = Array.isArray(rawViews) ? rawViews.slice(0, 3) : [];
        if (!cancelled) setRecentViews(topViews);

        // Heal any recent_views entries missing an image (e.g., variant-only products)
        const needsHydration = topViews.some((v) => !resolveProductImage(v));
        if (needsHydration && topViews.length > 0) {
          const hydrated = await Promise.all(
            topViews.map(async (v) => {
              if (resolveProductImage(v)) return v;
              try {
                const key = v.slug || v.id;
                if (!key) return v;
                const { data: prod } = await api.get(`/products/${key}`);
                const healedImg = resolveProductImage(prod);
                return {
                  ...v,
                  image: healedImg || v.image || "",
                  price: prod?.price ?? v.price,
                  slug: prod?.slug || v.slug,
                };
              } catch {
                return v;
              }
            })
          );

          if (!cancelled) {
            setRecentViews(hydrated);
            const rest = rawViews.slice(3);
            localStorage.setItem("recent_views", JSON.stringify([...hydrated, ...rest]));
          }
        }

        const searches = JSON.parse(localStorage.getItem("recent_searches") || "[]");
        if (!cancelled) setRecentSearches(Array.isArray(searches) ? searches.slice(0, 3) : []);
      } catch (err) {
        console.error("Failed to fetch chatbot data:", err);
      }
    };

    fetchData();
    return () => {
      cancelled = true;
    };
  }, [isOpen]);

  const showChatbot = settings?.marketing?.showChatbot ?? true;
  const showWhatsapp = !!settings?.marketing?.whatsappNumber;
  const pwaEnabled = settings.appLinks?.pwaEnabled ?? true;

  if (isLoading || (!showChatbot && !showWhatsapp && !(isInstallable && pwaEnabled))) {
    return null;
  }

  const suggestions = [
    { label: "Trending Now 🔥", action: "trending" },
    { label: "Recently Viewed 🕒", action: "recent" },
    { label: "Where is my order?", action: "order_status" },
    { label: "Contact Support", action: "contact" },
  ];

  const triggerBotAction = (action) => {
    setTimeout(() => {
      let botResponse = "";

      switch (action) {
        case "order_status":
          botResponse =
            "You can track your order status in your Account Dashboard under 'My Orders'. Would you like me to take you there?";
          break;
        case "trending":
          botResponse =
            trendingProducts.length > 0
              ? "Here are some of our hottest selling products right now:"
              : "We're currently updating our trending list. Check back soon!";
          break;
        case "recent":
          botResponse =
            recentViews.length > 0
              ? "Here are the items you recently looked at:"
              : "You haven't viewed any products recently. Start exploring our collection!";
          break;
        case "contact":
          botResponse = `You can reach our support team at ${settings.supportEmail}. We usually reply within 24 hours.`;
          break;
        default:
          botResponse = "I'm not sure about that. Please contact support.";
      }

      setMessages((prev) => [
        ...prev,
        {
          type: "bot",
          text: botResponse,
          action,
          actionLink: action === "order_status" ? "/account/orders" : null,
        },
      ]);
    }, 500);
  };

  const handleSuggestionClick = (suggestion) => {
    setMessages((prev) => [...prev, { type: "user", text: suggestion.label }]);
    triggerBotAction(suggestion.action);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!inputText.trim()) return;

    const userText = inputText.trim();
    setMessages((prev) => [...prev, { type: "user", text: userText }]);
    setInputText("");

    const lowerText = userText.toLowerCase();
    if (
      lowerText.includes("trending") ||
      lowerText.includes("best") ||
      lowerText.includes("selling")
    ) {
      triggerBotAction("trending");
      return;
    }
    if (lowerText.includes("recent") || lowerText.includes("history")) {
      triggerBotAction("recent");
      return;
    }
    if (lowerText.includes("order") || lowerText.includes("track")) {
      triggerBotAction("order_status");
      return;
    }

    setTimeout(() => {
      setMessages((prev) => [
        ...prev,
        {
          type: "bot",
          text: "I'm a support bot. For specific product questions, try the 'Trending' or 'Recently Viewed' buttons!",
        },
      ]);
    }, 500);
  };

  return (
    <div className="fixed right-3 sm:right-6 bottom-[max(1rem,env(safe-area-inset-bottom))] sm:bottom-6 z-[90] flex flex-col items-end gap-3 sm:gap-4">
      {/* Backdrop (Close menu on click outside) */}
      <AnimatePresence>
        {isMenuOpen && !isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsMenuOpen(false)}
            className="fixed inset-0 bg-transparent z-[-1]"
          />
        )}
      </AnimatePresence>

      {/* Chat Window */}
      <AnimatePresence>
        {isOpen && showChatbot && (
          <motion.div
            initial={{ opacity: 0, scale: 0.85, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.85, y: 20 }}
            className="bg-white rounded-[1.5rem] sm:rounded-[2rem] shadow-2xl shadow-black/20 w-[calc(100vw-2rem)] sm:w-96 max-w-sm overflow-hidden border border-gray-100"
          >
            {/* Header */}
            <div className="bg-primary p-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-white/15 rounded-full flex items-center justify-center backdrop-blur-sm">
                  <FiHelpCircle className="text-white text-xl" />
                </div>
                <div>
                  <p className="font-bold text-white text-sm">Support Assistant</p>
                  <p className="text-white/70 text-[10px] flex items-center gap-1">
                    <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse" /> Online
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-2 hover:bg-white/10 rounded-full transition-colors text-white"
                aria-label="Close Support Assistant"
              >
                <FiX />
              </button>
            </div>

            {/* Messages */}
            <div className="h-80 overflow-y-auto p-4 space-y-4 bg-gray-50">
              {messages.map((msg, idx) => (
                <div
                  key={idx}
                  className={`flex ${msg.type === "user" ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[85%] p-3 rounded-2xl text-sm ${
                      msg.type === "user"
                        ? "bg-gray-900 text-white rounded-br-none"
                        : "bg-white text-gray-700 shadow-sm border border-gray-100 rounded-bl-none"
                    }`}
                  >
                    <p>{msg.text}</p>

                    {msg.action === "trending" && trendingProducts.length > 0 && (
                      <div className="mt-3 space-y-2">
                        {trendingProducts.map((p) => (
                          <Link
                            key={p._id}
                            href={`/product/${p.slug || p._id}`}
                            onClick={() => setIsOpen(false)}
                            className="flex items-center gap-2.5 p-2 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors border border-gray-100"
                          >
                            <ChatProductThumb src={resolveProductImage(p)} alt={p.name} />
                            <div className="min-w-0 flex-1">
                              <p className="text-xs font-bold text-gray-900 truncate">{p.name}</p>
                              <p className="text-[11px] text-primary font-bold">
                                {formatPrice(p.price)}
                              </p>
                            </div>
                          </Link>
                        ))}
                      </div>
                    )}

                    {msg.action === "recent" && recentViews.length > 0 && (
                      <div className="mt-3 space-y-2">
                        {recentViews.map((p) => (
                          <Link
                            key={p.id}
                            href={`/product/${p.slug || p.id}`}
                            onClick={() => setIsOpen(false)}
                            className="flex items-center gap-2.5 p-2 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors border border-gray-100"
                          >
                            <ChatProductThumb src={resolveProductImage(p)} alt={p.name} />
                            <div className="min-w-0 flex-1">
                              <p className="text-xs font-bold text-gray-900 truncate">{p.name}</p>
                              {p.price !== undefined && (
                                <p className="text-[11px] text-primary font-bold">
                                  {formatPrice(p.price)}
                                </p>
                              )}
                            </div>
                          </Link>
                        ))}
                      </div>
                    )}

                    {msg.actionLink && (
                      <Link
                        href={msg.actionLink}
                        onClick={() => setIsOpen(false)}
                        className="block mt-2 text-primary font-bold hover:underline"
                      >
                        {msg.action === "link" ? "View Results →" : "Go to Orders →"}
                      </Link>
                    )}
                  </div>
                </div>
              ))}
              <div ref={messagesEndRef} />
            </div>

            {/* Suggestions / Input */}
            <div className="p-4 bg-white border-t border-gray-100">
              <div className="flex flex-wrap gap-2 mb-4">
                {suggestions.map((suggestion, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleSuggestionClick(suggestion)}
                    className="px-3 py-1.5 bg-gray-50 hover:bg-primary/10 hover:text-primary text-gray-600 rounded-lg text-xs font-bold transition-colors border border-gray-100"
                  >
                    {suggestion.label}
                  </button>
                ))}
              </div>

              {recentSearches.length > 0 && (
                <div className="mb-4">
                  <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2">
                    Based on your searches
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {recentSearches.map((s, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => {
                          setMessages((prev) => [
                            ...prev,
                            { type: "user", text: `I'm looking for ${s}` },
                          ]);
                          setTimeout(() => {
                            setMessages((prev) => [
                              ...prev,
                              {
                                type: "bot",
                                text: `Check out our ${s} collection!`,
                                action: "link",
                                actionLink: `/shop?search=${encodeURIComponent(s)}`,
                              },
                            ]);
                          }, 500);
                        }}
                        className="px-2 py-1 bg-primary/5 text-primary rounded-lg text-[10px] font-bold border border-primary/10"
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Chat Input */}
              <form onSubmit={handleSubmit} className="flex gap-2">
                <input
                  type="text"
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  placeholder="Type a message..."
                  className="flex-1 bg-gray-50 border border-gray-100 rounded-xl px-4 py-2 text-sm text-gray-900 outline-none focus:border-primary transition-all"
                />
                <button
                  type="submit"
                  className="w-10 h-10 bg-gray-900 text-white rounded-xl flex items-center justify-center hover:bg-primary transition-colors"
                  aria-label="Send message"
                >
                  <FiSend size={18} />
                </button>
              </form>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Expanding Menu Items */}
      <AnimatePresence>
        {isMenuOpen && !isOpen && (
          <motion.div
            initial="hidden"
            animate="visible"
            exit="hidden"
            variants={{
              visible: { transition: { staggerChildren: 0.1, staggerDirection: -1 } },
              hidden: { transition: { staggerChildren: 0.05, staggerDirection: 1 } },
            }}
            className="flex flex-col items-end gap-3 mb-2"
          >
            {/* PWA Install Button */}
            {isInstallable && pwaEnabled && (
              <motion.div
                variants={{
                  hidden: { opacity: 0, y: 10, scale: 0.8 },
                  visible: { opacity: 1, y: 0, scale: 1 },
                }}
                className="flex items-center gap-3 group"
              >
                <span className="bg-black/80 text-white text-[10px] font-bold px-3 py-1.5 rounded-full lg:opacity-0 lg:group-hover:opacity-100 transition-opacity whitespace-nowrap shadow-xl">
                  Install Website
                </span>
                <button
                  type="button"
                  onClick={() => {
                    install();
                    setIsMenuOpen(false);
                  }}
                  className="w-11 h-11 bg-primary text-white rounded-full shadow-lg shadow-primary/20 flex items-center justify-center hover:scale-110 transition-transform active:scale-95 relative"
                  aria-label="Install App"
                >
                  <FiDownload size={20} className="animate-bounce z-10" />
                  <span className="absolute inset-0 block animate-ping rounded-full bg-primary/30" />
                </button>
              </motion.div>
            )}

            {/* WhatsApp Button */}
            {settings?.marketing?.whatsappNumber && (
              <motion.div
                variants={{
                  hidden: { opacity: 0, y: 10, scale: 0.8 },
                  visible: { opacity: 1, y: 0, scale: 1 },
                }}
                className="flex items-center gap-3 group"
              >
                <span className="bg-black/80 text-white text-[10px] font-bold px-3 py-1.5 rounded-full lg:opacity-0 lg:group-hover:opacity-100 transition-opacity whitespace-nowrap shadow-xl">
                  WhatsApp Support
                </span>
                <a
                  href={`https://wa.me/${settings.marketing.whatsappNumber.replace(/\D/g, "")}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setIsMenuOpen(false)}
                  className="w-11 h-11 bg-[#25D366] text-white rounded-full shadow-xl shadow-green-500/20 flex items-center justify-center hover:scale-110 transition-transform active:scale-95 animate-bounce"
                  title="Chat on WhatsApp"
                >
                  <FaWhatsapp size={24} />
                </a>
              </motion.div>
            )}

            {/* Live Chat Sub-button */}
            {showChatbot && (
              <motion.div
                variants={{
                  hidden: { opacity: 0, y: 10, scale: 0.8 },
                  visible: { opacity: 1, y: 0, scale: 1 },
                }}
                className="flex items-center gap-3 group"
              >
                <span className="bg-black/80 text-white text-[10px] font-bold px-3 py-1.5 rounded-full lg:opacity-0 lg:group-hover:opacity-100 transition-opacity whitespace-nowrap shadow-xl">
                  Live Assistant
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setIsOpen(true);
                    setIsMenuOpen(false);
                  }}
                  className="w-11 h-11 bg-gray-900 text-white rounded-full shadow-xl shadow-black/20 flex items-center justify-center hover:scale-110 transition-transform active:scale-95"
                  aria-label="Open Live Assistant"
                >
                  <FiMessageSquare size={20} />
                </button>
              </motion.div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Trigger Button */}
      <button
        type="button"
        onClick={() => {
          if (isOpen) {
            setIsOpen(false);
          } else {
            setIsMenuOpen(!isMenuOpen);
          }
        }}
        className={`w-11 h-11 text-white rounded-full shadow-xl transition-all duration-300 active:scale-95 relative flex items-center justify-center ${
          isOpen || isMenuOpen ? "bg-gray-900 rotate-0" : "bg-primary"
        }`}
        aria-label="Toggle Support Menu"
      >
        <AnimatePresence mode="wait">
          {isOpen || isMenuOpen ? (
            <motion.div
              key="close"
              initial={{ scale: 0, rotate: -90 }}
              animate={{ scale: 1, rotate: 0 }}
              exit={{ scale: 0, rotate: 90 }}
            >
              <FiX size={20} />
            </motion.div>
          ) : (
            <motion.div
              key="trigger"
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0 }}
              className="relative"
            >
              <div className="relative">
                <FiHelpCircle size={22} />
                <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-primary" />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </button>
    </div>
  );
}
