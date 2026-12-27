import { create } from "zustand";
import { persist } from "zustand/middleware";
import { api } from "@/lib/api";

export const CURRENCY_SYMBOLS = {
  USD: "$",
  EUR: "€",
  GBP: "£",
  INR: "₹",
  AUD: "A$",
  CAD: "C$",
  JPY: "¥",
  CNY: "¥",
  AED: "DH ",
  SAR: "SR ",
  PKR: "Rs. ",
  BDT: "৳",
};

export const useSettingsStore = create(
  persist(
    (set, get) => ({
      settings: {
        currency: "USD",
        taxRate: 0,
        shippingCharge: 0,
        siteName: "GRABSZY",
        isAppActive: true,
        deactivatedTitle: "Service Temporarily Unavailable",
        deactivatedMessage: "This web application is currently deactivated. Please contact the administrator for assistance.",
        supportEmail: "support@grabszy.com",
        supportPhone: "+91 8610773865",
        address: "54/1 Ottar Street, Omalur, Salem 636455, Tamil Nadu, India",
        paymentMethods: {
          cod: true,
          online: true,
          upi: true,
          upiId: "",
          upiMerchantName: ""
        },
        marketing: {
          showChatbot: true,
          whatsappNumber: "",
          instagramHandle: "",
          instagramUrl: "",
          facebookUrl: "",
        },
        appLinks: {
          android: "",
          ios: "",
          pwaEnabled: true
        }
      },
      isLoading: false,

      setSettings: (data) => {
        if (data && Object.keys(data).length > 0) {
          set((state) => ({
            settings: { ...state.settings, ...data },
            isLoading: false,
          }));
        }
      },

      fetchSettings: async () => {
        set({ isLoading: true });
        try {
          const { data } = await api.get("/settings");
          set({ settings: data, isLoading: false });
        } catch (error) {
          console.error("Failed to fetch settings:", error);
          set({ isLoading: false });
        }
      },

      getCurrencySymbol: () => {
        const { currency } = get().settings;
        return CURRENCY_SYMBOLS[currency] || "$";
      },

      formatPrice: (amount) => {
        const { currency } = get().settings;
        const symbol = CURRENCY_SYMBOLS[currency] || "$";
        return `${symbol}${Number(amount || 0).toFixed(2)}`;
      }
    }),
    {
      name: "settings-storage",
    }
  )
);
