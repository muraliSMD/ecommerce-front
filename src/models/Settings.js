import mongoose from "mongoose";

const settingsSchema = new mongoose.Schema({
  siteName: { type: String, default: "GRABSZY" },
  supportEmail: { type: String, default: "support@grabszy.com" },
  supportPhone: { type: String, default: "+91 8610773865" },
  address: { type: String, default: "54/1 Ottar Street, Omalur, Salem 636455, Tamil Nadu, India" },
  logo: { type: String, default: "" },
  favicon: { type: String, default: "" },
  
  // Financial Settings
  currency: { type: String, default: "USD" },
  taxRate: { type: Number, default: 0 }, // Percentage
  shippingCharge: { type: Number, default: 0 }, // Flat rate
  signature: { type: String, default: "" }, // URL to signature image
  
  // Payment Methods
  paymentMethods: {
    cod: { type: Boolean, default: true },
    online: { type: Boolean, default: true },
    upi: { type: Boolean, default: true },
    upiId: { type: String, default: "" },
    upiMerchantName: { type: String, default: "" }
  },
  
  // Feature Toggles & Superadmin App Control
  maintenanceMode: { type: Boolean, default: false },
  isAppActive: { type: Boolean, default: true },
  deactivatedTitle: { type: String, default: "Service Temporarily Unavailable" },
  deactivatedMessage: { type: String, default: "This web application is currently deactivated. Please contact the administrator for assistance." },

  // SEO Settings
  seo: {
    metaTitle: { type: String, default: "GRABSZY - Premium E-commerce" },
    metaDescription: { type: String, default: "Shop the best products at GRABSZY." },
    metaKeywords: { type: String, default: "e-commerce, fashion, electronics" },
    ogImage: { type: String, default: "" },
  },

  // Third-party Scripts & Tracking
  scripts: {
    googleAnalyticsId: { type: String, default: "" },
    googleTagManagerId: { type: String, default: "" },
    facebookPixelId: { type: String, default: "" },
    customHeadScripts: { type: String, default: "" },
    customBodyScripts: { type: String, default: "" },
  },

  // Marketing & Support
  marketing: {
    showOfferPopup: { type: Boolean, default: true },
    offerCode: { type: String, default: "WELCOME10" },
    offerDiscount: { type: String, default: "10% OFF" },
    showSignupPopup: { type: Boolean, default: true },
    showChatbot: { type: Boolean, default: true },
    whatsappNumber: { type: String, default: "" },
    instagramHandle: { type: String, default: "" },
    instagramUrl: { type: String, default: "" },
    facebookUrl: { type: String, default: "" },
  },

  // App Links & PWA
  appLinks: {
    android: { type: String, default: "" },
    ios: { type: String, default: "" },
    pwaEnabled: { type: Boolean, default: true }
  }
}, { timestamps: true });

// Singleton pattern logic could be handled in service layer, 
// here we just define the schema.
export default mongoose.models.Settings || mongoose.model("Settings", settingsSchema);
