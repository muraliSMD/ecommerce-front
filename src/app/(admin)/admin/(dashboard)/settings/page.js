"use client";

import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Image from "next/image";
import { api } from "@/lib/api";
import { 
  FiSave, 
  FiSettings, 
  FiDollarSign, 
  FiGlobe, 
  FiMail,
  FiTruck,
  FiPercent,
  FiSearch,
  FiImage,
  FiTag,
  FiStar,
  FiMessageCircle,
  FiGift,
  FiSmartphone
} from "react-icons/fi";
import toast from "react-hot-toast";
import { SectionLoader } from "@/components/Loader";
import { useSettingsStore } from "@/store/settingsStore";
import { compressToWebp } from "@/lib/compressToWebp";

export default function AdminSettings() {
  const queryClient = useQueryClient();
  const fetchSettings = useSettingsStore((state) => state.fetchSettings);
  const setStoreSettings = useSettingsStore((state) => state.setSettings);
  const [activeTab, setActiveTab] = useState("general");
  
  const [settings, setSettings] = useState({
    siteName: "",
    supportEmail: "",
    supportPhone: "",
    address: "",
    logo: "",
    favicon: "",
    currency: "USD",
    taxRate: 0,
    shippingCharge: 0,
    signature: "",
    paymentMethods: {
      cod: true,
      online: true,
      upi: true,
      upiId: "",
      upiMerchantName: ""
    },
    maintenanceMode: false,
    seo: {
      metaTitle: "",
      metaDescription: "",
      metaKeywords: "",
      ogImage: ""
    },
    scripts: {
      googleAnalyticsId: "",
      googleTagManagerId: "",
      facebookPixelId: "",
      customHeadScripts: "",
      customBodyScripts: ""
    },
    marketing: {
      showOfferPopup: true,
      offerCode: "",
      offerDiscount: "",
      showSignupPopup: true,
      showChatbot: true,
      whatsappNumber: "",
      instagramHandle: "",
      instagramUrl: "",
      facebookUrl: ""
    },
    appLinks: {
      android: "",
      ios: "",
      pwaEnabled: true
    }
  });

  const { data: fetchedSettings, isLoading } = useQuery({
    queryKey: ["admin-settings"],
    queryFn: async () => {
      const { data } = await api.get("/settings");
      return data;
    },
  });

  const { data: activeCoupons } = useQuery({
    queryKey: ["active-coupons"],
    queryFn: async () => {
      // Fetch all coupons (admin endpoint returns all, but we can filter or use a specific param if needed)
      // Ideally we want only active ones for the dropdown, but admins might want to select any.
      // For now, let's fetch all and filter client-side or assume admin wants to select from all.
      const { data } = await api.get("/coupons");
      return data.filter(c => c.isActive);
    },
  });

  useEffect(() => {
    if (fetchedSettings) {
      setSettings({
        siteName: fetchedSettings.siteName || "",
        supportEmail: fetchedSettings.supportEmail || "",
        supportPhone: fetchedSettings.supportPhone || "",
        address: fetchedSettings.address || "",
        logo: fetchedSettings.logo || "",
        favicon: fetchedSettings.favicon || "",
        currency: fetchedSettings.currency || "USD",
        taxRate: fetchedSettings.taxRate || 0,
        shippingCharge: fetchedSettings.shippingCharge || 0,
        signature: fetchedSettings.signature || "",
        paymentMethods: {
            cod: fetchedSettings.paymentMethods?.cod ?? true,
            online: fetchedSettings.paymentMethods?.online ?? true,
            upi: fetchedSettings.paymentMethods?.upi ?? true,
            upiId: fetchedSettings.paymentMethods?.upiId || "",
            upiMerchantName: fetchedSettings.paymentMethods?.upiMerchantName || ""
        },
        maintenanceMode: fetchedSettings.maintenanceMode || false,
        seo: {
            metaTitle: fetchedSettings.seo?.metaTitle || "",
            metaDescription: fetchedSettings.seo?.metaDescription || "",
            metaKeywords: fetchedSettings.seo?.metaKeywords || "",
            ogImage: fetchedSettings.seo?.ogImage || ""
        },
        scripts: {
            googleAnalyticsId: fetchedSettings.scripts?.googleAnalyticsId || "",
            googleTagManagerId: fetchedSettings.scripts?.googleTagManagerId || "",
            facebookPixelId: fetchedSettings.scripts?.facebookPixelId || "",
            customHeadScripts: fetchedSettings.scripts?.customHeadScripts || "",
            customBodyScripts: fetchedSettings.scripts?.customBodyScripts || ""
        },
        marketing: {
            showOfferPopup: fetchedSettings.marketing?.showOfferPopup ?? true,
            offerCode: fetchedSettings.marketing?.offerCode || "",
            offerDiscount: fetchedSettings.marketing?.offerDiscount || "",
            showSignupPopup: fetchedSettings.marketing?.showSignupPopup ?? true,
            showChatbot: fetchedSettings.marketing?.showChatbot ?? true,
            whatsappNumber: fetchedSettings.marketing?.whatsappNumber || "",
            instagramHandle: fetchedSettings.marketing?.instagramHandle || "",
            instagramUrl: fetchedSettings.marketing?.instagramUrl || "",
            facebookUrl: fetchedSettings.marketing?.facebookUrl || ""
        },
        appLinks: {
            android: fetchedSettings.appLinks?.android || "",
            ios: fetchedSettings.appLinks?.ios || "",
            pwaEnabled: fetchedSettings.appLinks?.pwaEnabled ?? true
        }
      });
    }
  }, [fetchedSettings]);

  const updateSettingsMutation = useMutation({
    mutationFn: async (data) => {
      const { data: response } = await api.put("/settings", data);
      return response;
    },
    onSuccess: (updatedData) => {
      if (updatedData) {
        queryClient.setQueryData(["admin-settings"], updatedData);
        setStoreSettings(updatedData);
      }
      queryClient.invalidateQueries({ queryKey: ["admin-settings"] });
      fetchSettings();
      toast.success("Settings updated successfully!");
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || "Failed to update settings");
    }
  });

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    if (name.startsWith("seo.")) {
        const field = name.split(".")[1];
        setSettings({
            ...settings,
            seo: { ...settings.seo, [field]: value }
        });
    } else if (name.startsWith("marketing.")) {
        const field = name.split(".")[1];
        setSettings({
            ...settings,
            marketing: { ...settings.marketing, [field]: type === 'checkbox' ? checked : value }
        });
    } else if (name.startsWith("scripts.")) {
        const field = name.split(".")[1];
        setSettings({
            ...settings,
            scripts: { ...settings.scripts, [field]: value }
        });
    } else if (name.startsWith("appLinks.")) {
        const field = name.split(".")[1];
        setSettings({
            ...settings,
            appLinks: { ...settings.appLinks, [field]: type === 'checkbox' ? checked : value }
        });
    } else {
        setSettings({ 
          ...settings, 
          [name]: type === 'checkbox' ? checked : value 
        });
    }
  };

  const handleFileUpload = async (e, field) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const toastId = toast.loading("Uploading image...");
    try {
        const optimizedFile =
          field === "favicon" && file.type === "image/x-icon"
            ? file
            : await compressToWebp(file, {
                maxSizeMB: 0.5,
                maxWidthOrHeight: field === "favicon" ? 512 : 1200,
              });

        const formData = new FormData();
        formData.append("file", optimizedFile);

        const { data } = await api.post("/upload", formData, {
            headers: { "Content-Type": "multipart/form-data" },
        });

        const updatedSettings = field.startsWith("seo.")
          ? { ...settings, seo: { ...settings.seo, [field.split(".")[1]]: data.url } }
          : { ...settings, [field]: data.url };

        setSettings(updatedSettings);
        toast.success("Image uploaded! Saving settings...", { id: toastId });

        // Persist immediately so logo/favicon updates take effect right away
        updateSettingsMutation.mutate(updatedSettings);
    } catch (err) {
        console.error("Settings image upload failed:", err);
        toast.error(err.response?.data?.message || "Upload failed", { id: toastId });
    } finally {
        e.target.value = "";
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    updateSettingsMutation.mutate(settings);
  };

  if (isLoading) return <SectionLoader className="min-h-[60vh]" />;

  const tabs = [
    { id: "general", label: "General", icon: FiSettings },
    { id: "financial", label: "Financials", icon: FiDollarSign },
    { id: "seo", label: "SEO & Metadata", icon: FiSearch },
    { id: "scripts", label: "Scripts & Tracking", icon: FiTag },
    { id: "marketing", label: "Marketing", icon: FiStar },
    { id: "app", label: "App & PWA", icon: FiSmartphone },
  ];

  return (
    <div className="max-w-4xl mx-auto pb-20">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-12">
        <div>
          <h1 className="text-4xl font-display font-bold text-gray-900">Settings</h1>
          <p className="text-gray-500 mt-2">Configure store preferences and financials.</p>
        </div>
        <button 
          onClick={handleSubmit}
          disabled={updateSettingsMutation.isPending}
          className="bg-primary hover:bg-secondary text-white px-8 py-4 rounded-2xl font-bold flex items-center gap-2 transition-all shadow-lg shadow-primary/20 active:scale-95 disabled:opacity-50"
        >
          <FiSave /> {updateSettingsMutation.isPending ? "Saving..." : "Save Changes"}
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-8 overflow-x-auto pb-2">
        {tabs.map(tab => (
            <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-6 py-3 rounded-xl font-bold transition-all whitespace-nowrap ${
                    activeTab === tab.id 
                    ? "bg-gray-900 text-white shadow-lg" 
                    : "bg-surface text-gray-400 hover:bg-white hover:text-gray-900"
                }`}
            >
                <tab.icon /> {tab.label}
            </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-8">
        
        {/* General Settings */}
        {activeTab === "general" && (
            <section className="bg-white rounded-[2.5rem] p-10 shadow-xl shadow-black/5 border border-gray-100 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <h2 className="text-2xl font-display font-bold mb-8 flex items-center gap-3">
                <FiSettings className="text-primary" /> General Configuration
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                <label className="text-sm font-bold text-gray-400 uppercase tracking-widest flex items-center gap-2">
                    <FiGlobe /> Site Name
                </label>
                <input 
                    type="text" 
                    name="siteName"
                    value={settings.siteName}
                    onChange={handleInputChange}
                    className="w-full bg-surface border border-gray-100 focus:border-primary focus:ring-4 focus:ring-primary/10 px-6 py-4 rounded-2xl outline-none transition-all"
                />
                </div>
                <div className="space-y-2">
                <label className="text-sm font-bold text-gray-400 uppercase tracking-widest flex items-center gap-2">
                    <FiMail /> Support Email
                </label>
                <input 
                    type="email" 
                    name="supportEmail"
                    value={settings.supportEmail}
                    onChange={handleInputChange}
                    className="w-full bg-surface border border-gray-100 focus:border-primary focus:ring-4 focus:ring-primary/10 px-6 py-4 rounded-2xl outline-none transition-all"
                />
                </div>

                <div className="space-y-2">
                <label className="text-sm font-bold text-gray-400 uppercase tracking-widest flex items-center gap-2">
                    <FiMessageCircle /> Support Phone
                </label>
                <input 
                    type="text" 
                    name="supportPhone"
                    value={settings.supportPhone}
                    onChange={handleInputChange}
                    className="w-full bg-surface border border-gray-100 focus:border-primary focus:ring-4 focus:ring-primary/10 px-6 py-4 rounded-2xl outline-none transition-all"
                />
                </div>

                <div className="md:col-span-2 space-y-2">
                <label className="text-sm font-bold text-gray-400 uppercase tracking-widest flex items-center gap-2">
                    <FiGlobe /> Business Address
                </label>
                <textarea 
                    name="address"
                    value={settings.address}
                    onChange={handleInputChange}
                    rows={2}
                    className="w-full bg-surface border border-gray-100 focus:border-primary focus:ring-4 focus:ring-primary/10 px-6 py-4 rounded-2xl outline-none transition-all resize-none"
                />
                </div>
                
                {/* Logo Upload */}
                <div className="space-y-2">
                    <label className="text-sm font-bold text-gray-400 uppercase tracking-widest flex items-center gap-2">
                        <FiImage /> Logo
                    </label>
                    <div className="flex gap-4 items-center">
                        <div className="w-16 h-16 bg-surface rounded-xl flex items-center justify-center border border-gray-100 overflow-hidden relative">
                             {settings.logo ? (
                                <Image 
                                    src={settings.logo} 
                                    alt="Logo" 
                                    fill
                                    className="object-contain p-1"
                                    unoptimized
                                />
                             ) : (
                                <FiImage className="text-gray-300" size={24} />
                             )}
                        </div>
                        <div className="flex-1">
                             <input 
                                type="text"
                                name="logo"
                                value={settings.logo}
                                onChange={handleInputChange}
                                placeholder="Image URL"
                                className="w-full bg-surface border border-gray-100 focus:border-primary focus:ring-4 focus:ring-primary/10 px-4 py-3 rounded-xl outline-none transition-all mb-2 text-sm"
                            />
                            <label className="inline-block bg-black text-white px-4 py-2 rounded-xl text-xs font-bold cursor-pointer hover:bg-gray-800 transition-colors">
                                Upload New Logo
                                <input 
                                    type="file" 
                                    className="hidden" 
                                    accept="image/*"
                                    onChange={(e) => handleFileUpload(e, 'logo')}
                                />
                            </label>
                        </div>
                    </div>
                </div>

                {/* Favicon Upload */}
                <div className="space-y-2">
                    <label className="text-sm font-bold text-gray-400 uppercase tracking-widest flex items-center gap-2">
                        <FiImage /> Favicon
                    </label>
                    <div className="flex gap-4 items-center">
                        <div className="w-16 h-16 bg-surface rounded-xl flex items-center justify-center border border-gray-100 overflow-hidden relative">
                             {settings.favicon ? (
                                <Image 
                                    src={settings.favicon} 
                                    alt="Favicon" 
                                    width={32}
                                    height={32}
                                    className="object-contain"
                                    unoptimized
                                />
                             ) : (
                                <FiImage className="text-gray-300" size={24} />
                             )}
                        </div>
                        <div className="flex-1">
                             <input 
                                type="text"
                                name="favicon"
                                value={settings.favicon}
                                onChange={handleInputChange}
                                placeholder="Image URL"
                                className="w-full bg-surface border border-gray-100 focus:border-primary focus:ring-4 focus:ring-primary/10 px-4 py-3 rounded-xl outline-none transition-all mb-2 text-sm"
                            />
                            <label className="inline-block bg-black text-white px-4 py-2 rounded-xl text-xs font-bold cursor-pointer hover:bg-gray-800 transition-colors">
                                Upload New Favicon
                                <input 
                                    type="file" 
                                    className="hidden" 
                                    accept="image/*"
                                    onChange={(e) => handleFileUpload(e, 'favicon')}
                                />
                            </label>
                        </div>
                    </div>
                </div>
            </div>
            </section>
        )}

        {/* Financial Settings */}
        {activeTab === "financial" && (
            <section className="bg-white rounded-[2.5rem] p-10 shadow-xl shadow-black/5 border border-gray-100 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <h2 className="text-2xl font-display font-bold mb-8 flex items-center gap-3">
                <FiDollarSign className="text-primary" /> Financials & Shipping
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                
                <div className="md:col-span-3 pb-6 border-b border-gray-100 mb-2">
                    <h3 className="font-bold text-gray-900 mb-4">Payment Methods</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="flex items-center justify-between bg-surface p-4 rounded-2xl border border-gray-100">
                            <div>
                                <p className="font-bold text-gray-900">Cash on Delivery (COD)</p>
                                <p className="text-xs text-gray-400">Allow customers to pay upon receipt</p>
                            </div>
                            <label className="relative inline-flex items-center cursor-pointer">
                                <input 
                                    type="checkbox" 
                                    checked={settings.paymentMethods?.cod ?? true}
                                    onChange={(e) => setSettings({
                                        ...settings,
                                        paymentMethods: { ...settings.paymentMethods, cod: e.target.checked }
                                    })}
                                    className="sr-only peer" 
                                />
                                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary/20 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
                            </label>
                        </div>
                        <div className="flex items-center justify-between bg-surface p-4 rounded-2xl border border-gray-100">
                            <div>
                                <p className="font-bold text-gray-900">Online Payment</p>
                                <p className="text-xs text-gray-400">Accept Credit Cards, Netbanking, Wallets</p>
                            </div>
                            <label className="relative inline-flex items-center cursor-pointer">
                                <input 
                                    type="checkbox" 
                                    checked={settings.paymentMethods?.online ?? true}
                                    onChange={(e) => setSettings({
                                        ...settings,
                                        paymentMethods: { ...settings.paymentMethods, online: e.target.checked }
                                    })}
                                    className="sr-only peer" 
                                />
                                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary/20 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
                            </label>
                        </div>
                        <div className="md:col-span-2 bg-surface p-5 rounded-2xl border border-gray-100 space-y-4">
                            <div className="flex items-center justify-between gap-4">
                                <div>
                                    <p className="font-bold text-gray-900">UPI Payment (Mobile App Redirect + Desktop QR)</p>
                                    <p className="text-xs text-gray-400">
                                        Mobile opens installed UPI apps via Razorpay Intent (auto-verified). Desktop shows your Merchant UPI QR code with UTR verification.
                                    </p>
                                </div>
                                <label className="relative inline-flex items-center cursor-pointer flex-shrink-0">
                                    <input
                                        type="checkbox"
                                        checked={settings.paymentMethods?.upi ?? true}
                                        onChange={(e) => setSettings({
                                            ...settings,
                                            paymentMethods: { ...settings.paymentMethods, upi: e.target.checked }
                                        })}
                                        className="sr-only peer"
                                    />
                                    <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary/20 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
                                </label>
                            </div>
                            {(settings.paymentMethods?.upi ?? true) && (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-gray-100">
                                    <div className="space-y-1.5">
                                        <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">
                                            Merchant UPI ID (Desktop QR)
                                        </label>
                                        <input
                                            type="text"
                                            placeholder="e.g. grabszy@okaxis or merchant@ybl"
                                            value={settings.paymentMethods?.upiId || ""}
                                            onChange={(e) => setSettings({
                                                ...settings,
                                                paymentMethods: { ...settings.paymentMethods, upiId: e.target.value }
                                            })}
                                            className="w-full bg-white border border-gray-200 focus:border-primary focus:ring-4 focus:ring-primary/10 px-4 py-3 rounded-xl outline-none text-sm"
                                        />
                                        <p className="text-[11px] text-gray-400">
                                            Use a verified Merchant UPI ID (GPay/PhonePe/Paytm Business). If empty, Desktop automatically uses Razorpay UPI QR.
                                        </p>
                                    </div>
                                    <div className="space-y-1.5">
                                        <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">
                                            Merchant Payee Name
                                        </label>
                                        <input
                                            type="text"
                                            placeholder={settings.siteName || "GRABSZY"}
                                            value={settings.paymentMethods?.upiMerchantName || ""}
                                            onChange={(e) => setSettings({
                                                ...settings,
                                                paymentMethods: { ...settings.paymentMethods, upiMerchantName: e.target.value }
                                            })}
                                            className="w-full bg-white border border-gray-200 focus:border-primary focus:ring-4 focus:ring-primary/10 px-4 py-3 rounded-xl outline-none text-sm"
                                        />
                                        <p className="text-[11px] text-gray-400">
                                            Shown as the payee name inside the customer&apos;s UPI app when scanning the QR code.
                                        </p>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                <div className="space-y-2">
                <label className="text-sm font-bold text-gray-400 uppercase tracking-widest flex items-center gap-2">
                    <FiDollarSign /> Currency
                </label>
                <select 
                    name="currency"
                    value={settings.currency}
                    onChange={handleInputChange}
                    className="w-full bg-surface border border-gray-100 focus:border-primary focus:ring-4 focus:ring-primary/10 px-6 py-4 rounded-2xl outline-none transition-all appearance-none"
                >
                    <option value="USD">USD ($)</option>
                    <option value="EUR">EUR (€)</option>
                    <option value="GBP">GBP (£)</option>
                    <option value="INR">INR (₹)</option>
                    <option value="AUD">AUD (A$)</option>
                    <option value="CAD">CAD (C$)</option>
                    <option value="JPY">JPY (¥)</option>
                    <option value="AED">AED (DH)</option>
                    <option value="SAR">SAR (SR)</option>
                    <option value="PKR">PKR (Rs)</option>
                </select>
                </div>

                <div className="space-y-2">
                <label className="text-sm font-bold text-gray-400 uppercase tracking-widest flex items-center gap-2">
                    <FiPercent /> Tax Rate (%)
                </label>
                <input 
                    type="number" 
                    name="taxRate"
                    value={settings.taxRate}
                    onChange={handleInputChange}
                    className="w-full bg-surface border border-gray-100 focus:border-primary focus:ring-4 focus:ring-primary/10 px-6 py-4 rounded-2xl outline-none transition-all"
                    step="0.01"
                />
                </div>

                <div className="space-y-2">
                <label className="text-sm font-bold text-gray-400 uppercase tracking-widest flex items-center gap-2">
                    <FiTruck /> Shipping Charge
                </label>
                <input 
                    type="number" 
                    name="shippingCharge"
                    value={settings.shippingCharge}
                    onChange={handleInputChange}
                    className="w-full bg-surface border border-gray-100 focus:border-primary focus:ring-4 focus:ring-primary/10 px-6 py-4 rounded-2xl outline-none transition-all"
                    step="0.01"
                />
                </div>

                <div className="col-span-1 md:col-span-3 space-y-2 border-t border-gray-100 pt-6 mt-2">
                    <label className="text-sm font-bold text-gray-400 uppercase tracking-widest flex items-center gap-2">
                        <FiImage /> Brand Owner Signature
                    </label>
                    <div className="flex gap-4 items-center">
                        <div className="w-32 h-16 bg-surface rounded-xl flex items-center justify-center border border-gray-100 overflow-hidden relative">
                                {settings.signature ? (
                                <Image 
                                    src={settings.signature} 
                                    alt="Signature" 
                                    fill
                                    className="object-contain p-2"
                                    unoptimized
                                />
                                ) : (
                                <span className="text-xs text-gray-400">No Signature</span>
                                )}
                        </div>
                        <div className="flex-1">
                                <input 
                                type="text"
                                name="signature"
                                value={settings.signature}
                                onChange={handleInputChange}
                                placeholder="Image URL"
                                className="w-full bg-surface border border-gray-100 focus:border-primary focus:ring-4 focus:ring-primary/10 px-4 py-3 rounded-xl outline-none transition-all mb-2 text-sm"
                            />
                            <label className="inline-block bg-black text-white px-4 py-2 rounded-xl text-xs font-bold cursor-pointer hover:bg-gray-800 transition-colors">
                                Upload Signature
                                <input 
                                    type="file" 
                                    className="hidden" 
                                    accept="image/*"
                                    onChange={(e) => handleFileUpload(e, 'signature')}
                                />
                            </label>
                        </div>
                    </div>
                    <p className="text-xs text-gray-400">This signature will appear at the bottom of customer invoices.</p>
                </div>

            </div>
            </section>
        )}

        {/* SEO Settings */}
        {activeTab === "seo" && (
            <section className="bg-white rounded-[2.5rem] p-10 shadow-xl shadow-black/5 border border-gray-100 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <h2 className="text-2xl font-display font-bold mb-8 flex items-center gap-3">
                <FiSearch className="text-primary" /> SEO & Metadata
            </h2>
            <div className="space-y-6">
                <div className="space-y-2">
                    <label className="text-sm font-bold text-gray-400 uppercase tracking-widest flex items-center gap-2">
                        <FiGlobe /> Global Meta Title
                    </label>
                    <input 
                        type="text" 
                        name="seo.metaTitle"
                        value={settings.seo.metaTitle}
                        onChange={handleInputChange}
                        placeholder="e.g. GRABSZY - Premium Fashion & Lifestyle"
                        className="w-full bg-surface border border-gray-100 focus:border-primary focus:ring-4 focus:ring-primary/10 px-6 py-4 rounded-2xl outline-none transition-all"
                    />
                    <p className="text-xs text-gray-400">Appears in the browser tab and search engine results.</p>
                </div>

                <div className="space-y-2">
                    <label className="text-sm font-bold text-gray-400 uppercase tracking-widest flex items-center gap-2">
                        <FiSettings /> Meta Description
                    </label>
                    <textarea 
                        name="seo.metaDescription"
                        value={settings.seo.metaDescription}
                        onChange={handleInputChange}
                        rows={3}
                        placeholder="A brief summary of your store..."
                        className="w-full bg-surface border border-gray-100 focus:border-primary focus:ring-4 focus:ring-primary/10 px-6 py-4 rounded-2xl outline-none transition-all resize-none"
                    />
                    <p className="text-xs text-gray-400">Recommended length: 150-160 characters.</p>
                </div>

                <div className="space-y-2">
                    <label className="text-sm font-bold text-gray-400 uppercase tracking-widest flex items-center gap-2">
                        <FiTag /> Meta Keywords
                    </label>
                    <input 
                        type="text" 
                        name="seo.metaKeywords"
                        value={settings.seo.metaKeywords}
                        onChange={handleInputChange}
                        placeholder="e.g. fashion, electronics, premium, deals"
                        className="w-full bg-surface border border-gray-100 focus:border-primary focus:ring-4 focus:ring-primary/10 px-6 py-4 rounded-2xl outline-none transition-all"
                    />
                    <p className="text-xs text-gray-400">Separate keywords with commas.</p>
                </div>

                 <div className="space-y-2">
                    <label className="text-sm font-bold text-gray-400 uppercase tracking-widest flex items-center gap-2">
                        <FiImage /> OG Image URL (Social Share)
                    </label>
                    <input 
                        type="text" 
                        name="seo.ogImage"
                        value={settings.seo.ogImage}
                        onChange={handleInputChange}
                        placeholder="https://..."
                        className="w-full bg-surface border border-gray-100 focus:border-primary focus:ring-4 focus:ring-primary/10 px-6 py-4 rounded-2xl outline-none transition-all"
                    />
                </div>
            </div>
            </section>
        )}

        {/* Scripts & Tracking Settings */}
        {activeTab === "scripts" && (
            <section className="bg-white rounded-[2.5rem] p-10 shadow-xl shadow-black/5 border border-gray-100 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <h2 className="text-2xl font-display font-bold mb-8 flex items-center gap-3">
                <FiTag className="text-primary" /> Scripts & Tracking
            </h2>
            <div className="space-y-8">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                        <label className="text-sm font-bold text-gray-400 uppercase tracking-widest flex items-center gap-2">
                            Google Analytics ID
                        </label>
                        <input 
                            type="text" 
                            name="scripts.googleAnalyticsId"
                            value={settings.scripts.googleAnalyticsId}
                            onChange={handleInputChange}
                            placeholder="G-XXXXXXXXXX"
                            className="w-full bg-surface border border-gray-100 focus:border-primary focus:ring-4 focus:ring-primary/10 px-6 py-4 rounded-2xl outline-none transition-all"
                        />
                    </div>
                    <div className="space-y-2">
                        <label className="text-sm font-bold text-gray-400 uppercase tracking-widest flex items-center gap-2">
                            Google Tag Manager ID
                        </label>
                        <input 
                            type="text" 
                            name="scripts.googleTagManagerId"
                            value={settings.scripts.googleTagManagerId}
                            onChange={handleInputChange}
                            placeholder="GTM-XXXXXXX"
                            className="w-full bg-surface border border-gray-100 focus:border-primary focus:ring-4 focus:ring-primary/10 px-6 py-4 rounded-2xl outline-none transition-all"
                        />
                    </div>
                    <div className="space-y-2">
                        <label className="text-sm font-bold text-gray-400 uppercase tracking-widest flex items-center gap-2">
                            Facebook Pixel ID
                        </label>
                        <input 
                            type="text" 
                            name="scripts.facebookPixelId"
                            value={settings.scripts.facebookPixelId}
                            onChange={handleInputChange}
                            placeholder="XXXXXXXXXXXXXXXX"
                            className="w-full bg-surface border border-gray-100 focus:border-primary focus:ring-4 focus:ring-primary/10 px-6 py-4 rounded-2xl outline-none transition-all"
                        />
                    </div>
                </div>

                <div className="space-y-4 border-t border-gray-100 pt-8">
                    <div className="space-y-2">
                        <label className="text-sm font-bold text-gray-400 uppercase tracking-widest flex items-center gap-2">
                            Custom Head Scripts
                        </label>
                        <textarea 
                            name="scripts.customHeadScripts"
                            value={settings.scripts.customHeadScripts}
                            onChange={handleInputChange}
                            rows={4}
                            placeholder="<!-- Paste your custom HTML/JS here for <head> -->"
                            className="w-full bg-surface border border-gray-100 focus:border-primary focus:ring-4 focus:ring-primary/10 px-6 py-4 rounded-2xl outline-none transition-all resize-none font-mono text-sm"
                        />
                        <p className="text-xs text-gray-400">These scripts will be injected before the closing &lt;/head&gt; tag.</p>
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-bold text-gray-400 uppercase tracking-widest flex items-center gap-2">
                            Custom Body Scripts
                        </label>
                        <textarea 
                            name="scripts.customBodyScripts"
                            value={settings.scripts.customBodyScripts}
                            onChange={handleInputChange}
                            rows={4}
                            placeholder="<!-- Paste your custom HTML/JS here for <body> -->"
                            className="w-full bg-surface border border-gray-100 focus:border-primary focus:ring-4 focus:ring-primary/10 px-6 py-4 rounded-2xl outline-none transition-all resize-none font-mono text-sm"
                        />
                        <p className="text-xs text-gray-400">These scripts will be injected after the opening &lt;body&gt; tag.</p>
                    </div>
                </div>
            </div>
            </section>
        )}

        {/* Marketing Settings */}
        {activeTab === "marketing" && (
            <section className="bg-white rounded-[2.5rem] p-10 shadow-xl shadow-black/5 border border-gray-100 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <h2 className="text-2xl font-display font-bold mb-8 flex items-center gap-3">
                <FiStar className="text-primary" /> Marketing & Engagement
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                
                {/* Popups */}
                <div className="space-y-6">
                    <h3 className="font-bold text-gray-900 border-b border-gray-100 pb-2">Popups</h3>
                    
                    <div className="flex items-center justify-between bg-surface p-4 rounded-2xl">
                        <div>
                            <p className="font-bold text-gray-900">Offer Popup</p>
                            <p className="text-xs text-gray-400">Show discount modal to new visitors</p>
                        </div>
                        <label className="relative inline-flex items-center cursor-pointer">
                            <input 
                                type="checkbox" 
                                name="marketing.showOfferPopup"
                                checked={settings.marketing.showOfferPopup}
                                onChange={handleInputChange}
                                className="sr-only peer" 
                            />
                            <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary/20 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
                        </label>
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-bold text-gray-400 uppercase tracking-widest flex items-center gap-2">
                            <FiGift /> Offer Code
                        </label>
                        <select
                            name="marketing.offerCode"
                            value={settings.marketing.offerCode}
                            onChange={(e) => {
                                handleInputChange(e);
                                const selectedCoupon = activeCoupons?.find(c => c.code === e.target.value);
                                if (selectedCoupon) {
                                    const discountText = selectedCoupon.discountType === 'percentage' 
                                        ? `${selectedCoupon.value}% OFF` 
                                        : `$${selectedCoupon.value} OFF`;
                                    
                                    setSettings(prev => ({
                                        ...prev,
                                        marketing: {
                                            ...prev.marketing,
                                            offerCode: selectedCoupon.code,
                                            offerDiscount: discountText
                                        }
                                    }));
                                }
                            }}
                            disabled={!settings.marketing.showOfferPopup}
                            className="w-full bg-surface border border-gray-100 focus:border-primary focus:ring-4 focus:ring-primary/10 px-6 py-4 rounded-2xl outline-none transition-all disabled:opacity-50 appearance-none"
                        >
                            <option value="">Select a Coupon</option>
                            {activeCoupons?.map(coupon => (
                                <option key={coupon._id} value={coupon.code}>
                                    {coupon.code} ({coupon.discountType === 'percentage' ? `${coupon.value}%` : `$${coupon.value}`})
                                </option>
                            ))}
                        </select>
                    </div>

                     <div className="space-y-2">
                        <label className="text-sm font-bold text-gray-400 uppercase tracking-widest flex items-center gap-2">
                            <FiPercent /> Offer Text
                        </label>
                        <input 
                            type="text" 
                            name="marketing.offerDiscount"
                            value={settings.marketing.offerDiscount}
                            onChange={handleInputChange}
                            placeholder="Get 10% OFF"
                            disabled={!settings.marketing.showOfferPopup}
                            className="w-full bg-surface border border-gray-100 focus:border-primary focus:ring-4 focus:ring-primary/10 px-6 py-4 rounded-2xl outline-none transition-all disabled:opacity-50"
                        />
                    </div>

                    <div className="flex items-center justify-between bg-surface p-4 rounded-2xl">
                        <div>
                            <p className="font-bold text-gray-900">Newsletter Signup</p>
                            <p className="text-xs text-gray-400">Show subscription modal</p>
                        </div>
                        <label className="relative inline-flex items-center cursor-pointer">
                            <input 
                                type="checkbox" 
                                name="marketing.showSignupPopup"
                                checked={settings.marketing.showSignupPopup}
                                onChange={handleInputChange}
                                className="sr-only peer" 
                            />
                            <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary/20 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
                        </label>
                    </div>
                </div>

                {/* Chatbot */}
                <div className="space-y-6">
                    <h3 className="font-bold text-gray-900 border-b border-gray-100 pb-2">Support</h3>
                     <div className="flex items-center justify-between bg-surface p-4 rounded-2xl">
                        <div>
                            <p className="font-bold text-gray-900">AI Chat Widget</p>
                            <p className="text-xs text-gray-400">Enable floating support assistant</p>
                        </div>
                        <label className="relative inline-flex items-center cursor-pointer">
                            <input 
                                type="checkbox" 
                                name="marketing.showChatbot"
                                checked={settings.marketing.showChatbot}
                                onChange={handleInputChange}
                                className="sr-only peer" 
                            />
                            <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary/20 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
                        </label>
                    </div>
                    
                    <div className="bg-blue-50 p-6 rounded-2xl text-blue-800 text-sm leading-relaxed">
                        <FiMessageCircle className="mb-2 text-xl" />
                        The AI Chat Widget provides automated responses for common queries like order tracking and shipping policies. Disabling this will remove the floating chat icon from the storefront.
                    </div>

                    <div className="space-y-4 pt-4 border-t border-gray-100">
                        <label className="text-sm font-bold text-gray-400 uppercase tracking-widest flex items-center gap-2">
                             WhatsApp Number
                        </label>
                        <input 
                            type="text" 
                            name="marketing.whatsappNumber"
                            value={settings.marketing.whatsappNumber}
                            onChange={handleInputChange}
                            placeholder="+91XXXXXXXXXX"
                            className="w-full bg-surface border border-gray-100 focus:border-primary focus:ring-4 focus:ring-primary/10 px-6 py-4 rounded-2xl outline-none transition-all"
                        />
                        <p className="text-xs text-gray-400 italic">Include country code (e.g., +91). This number will be used for the floating WhatsApp button.</p>
                    </div>

                    <div className="space-y-4 pt-4 border-t border-gray-100">
                        <h3 className="font-bold text-gray-900">Social Media Links</h3>

                        <div className="space-y-2">
                            <label className="text-sm font-bold text-gray-400 uppercase tracking-widest block">
                                Instagram @Tagname
                            </label>
                            <input
                                type="text"
                                name="marketing.instagramHandle"
                                value={settings.marketing.instagramHandle}
                                onChange={handleInputChange}
                                placeholder="@yourbrand"
                                className="w-full bg-surface border border-gray-100 focus:border-primary focus:ring-4 focus:ring-primary/10 px-6 py-4 rounded-2xl outline-none transition-all"
                            />
                            <p className="text-xs text-gray-400">Displayed as a clickable link in the Instagram Lookbook section.</p>
                        </div>

                        <div className="space-y-2">
                            <label className="text-sm font-bold text-gray-400 uppercase tracking-widest block">
                                Instagram Profile URL
                            </label>
                            <input
                                type="url"
                                name="marketing.instagramUrl"
                                value={settings.marketing.instagramUrl}
                                onChange={handleInputChange}
                                placeholder="https://www.instagram.com/yourbrand/"
                                className="w-full bg-surface border border-gray-100 focus:border-primary focus:ring-4 focus:ring-primary/10 px-6 py-4 rounded-2xl outline-none transition-all"
                            />
                            <p className="text-xs text-gray-400">Optional — auto-generated from @tagname if left empty.</p>
                        </div>

                        <div className="space-y-2">
                            <label className="text-sm font-bold text-gray-400 uppercase tracking-widest block">
                                Facebook Page URL
                            </label>
                            <input
                                type="url"
                                name="marketing.facebookUrl"
                                value={settings.marketing.facebookUrl}
                                onChange={handleInputChange}
                                placeholder="https://www.facebook.com/yourbrand"
                                className="w-full bg-surface border border-gray-100 focus:border-primary focus:ring-4 focus:ring-primary/10 px-6 py-4 rounded-2xl outline-none transition-all"
                            />
                        </div>
                    </div>
                </div>
            </div>
            </section>
        )}

        {/* App & PWA Settings */}
        {activeTab === "app" && (
            <section className="bg-white rounded-[2.5rem] p-10 shadow-xl shadow-black/5 border border-gray-100 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <h2 className="text-2xl font-display font-bold mb-8 flex items-center gap-3">
                <FiSmartphone className="text-primary" /> App & PWA Configuration
            </h2>
            <div className="grid grid-cols-1 gap-8">
                <div className="flex items-center justify-between bg-surface p-6 rounded-2xl border border-gray-100">
                    <div>
                        <p className="font-bold text-gray-900 text-lg">PWA Install Button</p>
                        <p className="text-sm text-gray-400">Show a sticky install button for the website (PWA)</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                        <input 
                            type="checkbox" 
                            name="appLinks.pwaEnabled"
                            checked={settings.appLinks.pwaEnabled}
                            onChange={handleInputChange}
                            className="sr-only peer" 
                        />
                        <div className="w-14 h-7 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary/20 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[4px] after:left-[4px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-6 after:w-6 after:transition-all peer-checked:bg-primary"></div>
                    </label>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                        <label className="text-sm font-bold text-gray-400 uppercase tracking-widest flex items-center gap-2">
                            Android App URL (Play Store)
                        </label>
                        <input 
                            type="text" 
                            name="appLinks.android"
                            value={settings.appLinks.android}
                            onChange={handleInputChange}
                            placeholder="https://play.google.com/store/apps/details?id=..."
                            className="w-full bg-surface border border-gray-100 focus:border-primary focus:ring-4 focus:ring-primary/10 px-6 py-4 rounded-2xl outline-none transition-all"
                        />
                    </div>
                    <div className="space-y-2">
                        <label className="text-sm font-bold text-gray-400 uppercase tracking-widest flex items-center gap-2">
                            iOS App URL (App Store)
                        </label>
                        <input 
                            type="text" 
                            name="appLinks.ios"
                            value={settings.appLinks.ios}
                            onChange={handleInputChange}
                            placeholder="https://apps.apple.com/app/..."
                            className="w-full bg-surface border border-gray-100 focus:border-primary focus:ring-4 focus:ring-primary/10 px-6 py-4 rounded-2xl outline-none transition-all"
                        />
                    </div>
                </div>
                
                <div className="bg-blue-50 p-6 rounded-2xl border border-blue-100">
                    <p className="text-blue-800 text-sm font-medium">
                        <strong>Note:</strong> These links will be used in the homepage &quot;Download our App&quot; section and footer. The PWA toggle controls the visibility of the &quot;Install Website&quot; prompt across the storefront.
                    </p>
                </div>
            </div>
            </section>
        )}
      </div>
    </div>
  );
}
