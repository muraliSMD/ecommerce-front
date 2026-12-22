"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useCartStore } from "@/store/cartStore";
import { motion, AnimatePresence } from "framer-motion";
import { FiCreditCard, FiTruck, FiCheckCircle, FiShield, FiTag, FiX, FiPlus, FiHome, FiBriefcase, FiMapPin, FiEdit2, FiTrash2, FiSmartphone } from "react-icons/fi";
import UpiQrModal from "@/components/UpiQrModal";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Image from "next/image";
import toast from "react-hot-toast";
import { useSettingsStore } from "@/store/settingsStore";
import { useUserStore } from "@/store/userStore";
import Confetti from "react-confetti";
import { useWindowSize } from "react-use";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { format } from "date-fns";
import { getClosestColorName, getColorValue } from "@/lib/colors";

export default function CheckoutPage() {
  const router = useRouter();
  const items = useCartStore((state) => state.items);
  const clearCart = useCartStore((state) => state.clearCart);
  const isHydrated = useCartStore((state) => state.isHydrated);

  const resolveColorName = (color) => {
    if (!color) return "";
    if (color.startsWith("#")) {
      const name = getClosestColorName(color);
      return name || color;
    }
    return color;
  };

  // Address State
  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState(null);
  const [showAddressForm, setShowAddressForm] = useState(false);
  
  const [formData, setFormData] = useState({
     name: "",
     email: "",
     phone: "",
     address1: "",
     address2: "",
     address3: "",
     city: "",
     state: "",
     pincode: "",
     landmark: "",
     label: "Home"
  });

  // Derived state for back-compat if needed, or just use selected address
  const selectedAddress = addresses.find(a => a._id === selectedAddressId);
  // Default to form data if no address selected (guest or new address)
  const billingDetail = selectedAddress || formData; 
  const [paymentMethod, setPaymentMethod] = useState("COD");
  const [paymentSubMethod, setPaymentSubMethod] = useState("UPI");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [isUpiModalOpen, setIsUpiModalOpen] = useState(false);
  const [pendingUpiOrder, setPendingUpiOrder] = useState(null);

  useEffect(() => {
    const detectMobile = () => {
      const ua = navigator.userAgent || "";
      const isMobileUA = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua);
      const isSmallTouch = window.innerWidth <= 768 && ("ontouchstart" in window || navigator.maxTouchPoints > 0);
      setIsMobile(isMobileUA || isSmallTouch);
    };
    detectMobile();
    window.addEventListener("resize", detectMobile);
    return () => window.removeEventListener("resize", detectMobile);
  }, []);

  const settings = useSettingsStore((state) => state.settings);
  const formatPrice = useSettingsStore((state) => state.formatPrice);
  const getCurrencySymbol = useSettingsStore((state) => state.getCurrencySymbol);
  const { userInfo, setAuthModalOpen, token } = useUserStore();

  // Coupon State
  const [couponCode, setCouponCode] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponError, setCouponError] = useState("");
  const [isValidatingCoupon, setIsValidatingCoupon] = useState(false);
  const [isCouponsModalOpen, setIsCouponsModalOpen] = useState(false);
  const [isOrderPlaced, setIsOrderPlaced] = useState(false);
  const [hasAttemptedPurchase, setHasAttemptedPurchase] = useState(false);
  
  const hasBulk = items.some(i => i.quantity >= 3);
  const hasPreBook = items.some(i => i.isPreBook);

  const subtotal = items.reduce(
    (sum, i) => sum + (i.product ? (i.price ?? (i.variant?.price ?? i.product.price)) * i.quantity : 0),
    0
  );

  const shippingCost = settings.shippingCharge || 0;
  const taxAmount = (subtotal * (settings.taxRate || 0)) / 100;
  const total = subtotal + shippingCost + taxAmount;



  // Fetch Available Coupons
  const { data: availableCoupons, isLoading: isLoadingCoupons } = useQuery({
    queryKey: ["available-coupons", userInfo?._id], // Refetch when user changes
    queryFn: async () => {
        // Only fetch if user is logged in, otherwise empty list (or could fetch public coupons)
        // Adjust API to handle public coupons if needed, but for now assuming user-specific logic is key
        const { data } = await api.get("/coupons?available=true");
        return data;
    },
    enabled: !!userInfo, // Only fetch if logged in
  });

  // Fetch User Addresses
  const { data: userAddresses, isLoading: isLoadingAddresses, refetch: refetchAddresses } = useQuery({
    queryKey: ["user-addresses", userInfo?._id],
    queryFn: async () => {
        const { data } = await api.get("/user/addresses?limit=100"); 
        return data;
    },
    enabled: !!userInfo,
    staleTime: 5 * 60 * 1000,
  });

  useEffect(() => {
    if (userAddresses) {
        setAddresses(userAddresses);
        if (userAddresses.length > 0) {
            if (!selectedAddressId) {
                const defaultAddr = userAddresses.find(a => a.isDefault);
                setSelectedAddressId(defaultAddr ? defaultAddr._id : userAddresses[0]._id);
            }
            setShowAddressForm(false);
        } else {
            setShowAddressForm(true);
        }
    }
    // Pre-fill email from userInfo if not already set
    if (userInfo?.email && !formData.email) {
        setFormData(prev => ({ ...prev, email: userInfo.email }));
    }
  }, [userAddresses, selectedAddressId, userInfo, formData.email]);

  // Update payment method based on settings
  useEffect(() => {
     if (settings.paymentMethods) {
         const codEnabled = settings.paymentMethods.cod ?? true;
         const onlineEnabled = settings.paymentMethods.online ?? true;
         const upiEnabled = settings.paymentMethods.upi ?? true;

         const pickFallback = () => {
             if (upiEnabled) return "UPI";
             if (onlineEnabled) return "Online";
             if (codEnabled) return "COD";
             return "";
         };

         if (!codEnabled && paymentMethod === "COD") {
             setPaymentMethod(pickFallback());
         } else if (!onlineEnabled && paymentMethod === "Online") {
             setPaymentMethod(pickFallback());
         } else if (!upiEnabled && paymentMethod === "UPI") {
             setPaymentMethod(pickFallback());
         }
     }
  }, [settings.paymentMethods, paymentMethod]);

  const handleInputChange = (e) => {
     setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSaveAddress = async () => {
      // Basic validation
      if(!formData.name || !formData.phone || !formData.address1 || !formData.city || !formData.pincode || (!userInfo && !formData.email)) {
          toast.error("Please fill required fields (Name, Phone, Email, Address, City, Pincode)");
          return;
      }

      // Email validation for guests
      if (!userInfo && formData.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
          toast.error("Please enter a valid email address");
          return;
      }

      // If user is not logged in (guest), don't try to save to DB
      if (!userInfo) {
          // Just set the current form data as the billing detail (already handled by billingDetail = selectedAddress || formData)
          // We can just close the form and pretend it's "saved" for the current session
          setShowAddressForm(false);
          toast.success("Shipping details set");
          return;
      }

      setIsSubmitting(true);
      try {
          const { data } = await api.post("/user/addresses", formData);
          setAddresses(data);
          setShowAddressForm(false);
          // Set the newly created address as selected (it's the last one usually, or logic in route handles default)
          // Ideally the route returns the updated list.
          const newAddr = data[data.length - 1]; // Assuming appended
          setSelectedAddressId(newAddr._id);
          toast.success("Address saved!");
      } catch (err) {
          console.error("Failed to save address:", err);
          toast.error("Failed to save address");
      } finally {
          setIsSubmitting(false);
      }
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setCouponCode("");
    setCouponError("");
    toast.success("Coupon removed");
  };

  const handleApplyCoupon = async (codeOverride = null) => {
    const codeToUse = codeOverride || couponCode;
    if (!codeToUse) return;
    
    setIsValidatingCoupon(true);
    setCouponError("");

    try {
        const res = await fetch('/api/coupons/validate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ code: codeToUse, cartTotal: subtotal })
        });
        const data = await res.json();

        if (!res.ok) {
            setCouponError(data.message || "Invalid coupon");
            setAppliedCoupon(null);
        } else {
            setAppliedCoupon({
                code: data.code,
                discountAmount: data.discountAmount,
                discountType: data.discountType
            });
            setCouponCode(data.code); // Update input if applied from list
            toast.success("Coupon applied!");
            setIsCouponsModalOpen(false);
        }
    } catch (err) {
        setCouponError("Failed to validate coupon");
    } finally {
        setIsValidatingCoupon(false);
    }
  };

  const loadRazorpay = () => {
    return new Promise((resolve) => {
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  const handleRazorpayPayment = async ({ upiOnly = false } = {}) => {
    try {
        const res = await loadRazorpay();
        if (!res) {
            toast.error("Razorpay SDK failed to load. Are you online?");
            setIsSubmitting(false);
            return;
        }

        if (!window.Razorpay) {
            toast.error("Razorpay SDK not found. Please refresh and try again.");
            setIsSubmitting(false);
            return;
        }

        // 1. Create Order on Razorpay Backend
        const payableAmount = Math.max(0, total - (appliedCoupon?.discountAmount || 0));
        const orderRes = await fetch("/api/payment/razorpay", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                amount: payableAmount,
                currency: upiOnly ? "INR" : (settings.currency === "INR" ? "INR" : "INR"),
            }),
        });
        const orderData = await orderRes.json();

        if (!orderRes.ok) throw new Error(orderData.error || "Failed to create order");

        // 2. CREATE PENDING ORDER IN DATABASE FIRST
        const dbOrderResponse = await submitOrderToBackend({ 
            razorpayOrderId: orderData.id,
            onlineProvider: upiOnly ? "razorpay_upi_intent" : "razorpay",
        }, false); // Pass 'false' to prevent redirect

        if (!dbOrderResponse) {
            setIsSubmitting(false);
            return;
        }

        const options = {
            key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID, 
            amount: orderData.amount, 
            currency: orderData.currency,
            name: settings.siteName || "GRABSZY",
            description: upiOnly ? "UPI Order Payment" : "Order Payment",
            image: settings.logo || "/logo.png",
            order_id: orderData.id,
            ...(upiOnly && {
                config: {
                    display: {
                        blocks: {
                            upi_apps: {
                                name: "Pay via UPI App",
                                instruments: [
                                    {
                                        method: "upi",
                                        flows: ["intent", "qr", "collect"],
                                    },
                                ],
                            },
                        },
                        sequence: ["block.upi_apps"],
                        preferences: {
                            show_default_blocks: false,
                        },
                    },
                },
            }),
            handler: async function (response) {
                try {
                    // 3. Verify Payment
                    const verifyRes = await fetch("/api/payment/verification", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                            razorpay_order_id: response.razorpay_order_id,
                            razorpay_payment_id: response.razorpay_payment_id,
                            razorpay_signature: response.razorpay_signature,
                        }),
                    });
                    const verifyData = await verifyRes.json();

                    if (verifyData.success) {
                        toast.success("Payment Successful!");
                        setIsOrderPlaced(true);
                        clearCart();
                        router.push(`/checkout/success/${dbOrderResponse._id}`);
                    } else {
                        toast.error(verifyData.message || "Payment verification failed. Please contact support.");
                        setIsSubmitting(false);
                    }
                } catch (verifyError) {
                        console.error("Verification Error", verifyError);
                        toast.error("Payment verification failed");
                        setIsSubmitting(false);
                }
            },
            prefill: {
                name: billingDetail.name,
                email: billingDetail.email || userInfo?.email,
                contact: billingDetail.phone,
                ...(paymentSubMethod === "UPI" ? { method: 'upi' } : { method: 'card' })
            },
            theme: {
                color: "#3399cc",
            },
            modal: {
                ondismiss: function() {
                    setIsSubmitting(false);
                    toast("Payment cancelled");
                    fetch("/api/payment/cancel", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                            orderId: dbOrderResponse._id,
                            razorpayOrderId: orderData.id,
                            reason: "cancelled",
                        }),
                    }).catch(() => {});
                }
            },
            ...(paymentSubMethod === "UPI" ? {
                config: {
                    display: {
                        blocks: {
                            banks: {
                                name: "UPI / UPI Apps",
                                instruments: [
                                    {
                                        method: "upi"
                                    }
                                ]
                            }
                        },
                        sequence: ["block.banks"],
                        preferences: {
                            show_default_blocks: false
                        }
                    }
                }
            } : {})
        };

        const paymentObject = new window.Razorpay(options);
        paymentObject.on('payment.failed', function (response){
                toast.error(response.error.description || "Payment Failed");
                setIsSubmitting(false);
                fetch("/api/payment/cancel", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        orderId: dbOrderResponse._id,
                        razorpayOrderId: orderData.id,
                        reason: "failed",
                    }),
                }).catch(() => {});
        });
        paymentObject.open();

    } catch (error) {
        console.error("Payment Flow Error", error);
        toast.error("Failed to initiate payment. Please try again.");
        setIsSubmitting(false);
    }
  };

  const handleDesktopUpiPayment = async () => {
    const merchantUpiId = settings.paymentMethods?.upiId?.trim();
    if (!merchantUpiId) {
        // Fallback to Razorpay UPI QR if Merchant UPI ID is not configured yet in Admin Settings
        await handleRazorpayPayment({ upiOnly: true });
        return;
    }

    const expectedTotal = Math.max(0, total - (appliedCoupon?.discountAmount || 0));
    if (pendingUpiOrder && Math.abs(Number(pendingUpiOrder.totalAmount) - expectedTotal) < 0.01) {
        setIsUpiModalOpen(true);
        setIsSubmitting(false);
        return;
    }

    const dbOrderResponse = await submitOrderToBackend(
        { onlineProvider: "direct_upi_qr" },
        false
    );

    if (!dbOrderResponse) {
        setIsSubmitting(false);
        return;
    }

    setPendingUpiOrder(dbOrderResponse);
    setIsUpiModalOpen(true);
    setIsSubmitting(false);
  };

  const hasLoggedAbandoned = useRef(false);

  const logAbandonedCheckout = useCallback(async (reason = "abandoned") => {
    if (hasLoggedAbandoned.current || isOrderPlaced) return;
    
    // NEW REQUIREMENT: Only log abandonment if they have at least attempted to purchase
    if (reason === "abandoned" && !hasAttemptedPurchase) return;

    // Only log if they have entered certain details (e.g. name and phone) and have items
    if (!billingDetail.name || !billingDetail.phone || items.length === 0) return;

    // Set flag immediately to prevent concurrent calls
    hasLoggedAbandoned.current = true;

    try {
        await fetch('/api/orders/abandoned', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                reason: reason,
                shippingAddress: {
                    name: billingDetail.name,
                    email: billingDetail.email || userInfo?.email || "",
                    phone: billingDetail.phone,
                    address1: billingDetail.address1,
                    address2: billingDetail.address2 || "",
                    address3: billingDetail.address3 || "",
                    city: billingDetail.city,
                    state: billingDetail.state || "",
                    pincode: billingDetail.pincode,
                    landmark: billingDetail.landmark || "",
                    label: billingDetail.label || "Home",
                    address: billingDetail.address || (billingDetail.address1 ? `${billingDetail.address1}, ${billingDetail.address2}, ${billingDetail.city}, ${billingDetail.pincode}` : "")
                },
                paymentMethod,
                shippingCharge: shippingCost,
                taxAmount: taxAmount,
                discountAmount: appliedCoupon?.discountAmount || 0,
                couponCode: appliedCoupon?.code || null,
                totalAmount: total - (appliedCoupon?.discountAmount || 0),
                items: items
                    .filter(i => i.product) // Defensive: filter items with missing product
                    .map(i => ({
                        product: i.product._id,
                        quantity: i.quantity,
                        variant: i.variant,
                        price: i.price ?? (i.variant?.price ?? i.product.price)
                    }))
            })
        });
    } catch (err) {
        console.error("Failed to log abandoned checkout", err);
        // Reset if it failed so we can try again on next trigger if appropriate
        hasLoggedAbandoned.current = false;
    }
  }, [billingDetail, items, isOrderPlaced, userInfo, paymentMethod, shippingCost, taxAmount, appliedCoupon, total, hasAttemptedPurchase]);

  useEffect(() => {
    // Only set up listeners if we haven't logged yet
    if (hasLoggedAbandoned.current || isOrderPlaced) return;

    const handleBeforeUnload = () => {
        if (!isOrderPlaced && !hasLoggedAbandoned.current && billingDetail.name && billingDetail.phone && items.length > 0) {
            logAbandonedCheckout('abandoned');
        }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
        window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [billingDetail.name, billingDetail.phone, items.length, isOrderPlaced, logAbandonedCheckout]);

  const handlePlaceOrder = async () => {
    if (!userInfo) {
      toast.error("Please login to complete your purchase.");
      setAuthModalOpen(true, "login");
      return;
    }

    const hasLegacyAddress = !!billingDetail.address;
    const hasNewAddress = billingDetail.address1 && billingDetail.city && billingDetail.pincode;

    if (!billingDetail.name || (!hasLegacyAddress && !hasNewAddress)) {
      toast.error("Please fill in all shipping details.");
      return;
    }

    setIsSubmitting(true);
    setHasAttemptedPurchase(true);
    
    try {
        if (paymentMethod === "UPI") {
            if (isMobile) {
                // Option 1 (Mobile): Direct Razorpay UPI Intent (opens GPay/PhonePe/Paytm with auto-verification)
                await handleRazorpayPayment({ upiOnly: true });
            } else {
                // Option 2 (Desktop): Direct Merchant UPI QR Code + UTR Verification (falls back to Razorpay UPI if no UPI ID configured)
                await handleDesktopUpiPayment();
            }
        } else if (paymentMethod === "Online") {
            await handleRazorpayPayment({ upiOnly: false });
        } else {
            await submitOrderToBackend({});
        }
    } catch (error) {
        console.error("Critical error during checkout:", error);
        toast.error("An error occurred. Please try again.");
        setIsSubmitting(false);
    }
  };


  const submitOrderToBackend = async (extraPaymentInfo = {}, shouldRedirect = true) => {
      try {
        const response = await fetch('/api/orders', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
            shippingAddress: {
                name: billingDetail.name,
                email: billingDetail.email || userInfo?.email || "",
                phone: billingDetail.phone,
                address1: billingDetail.address1,
                address2: billingDetail.address2 || "",
                address3: billingDetail.address3 || "",
                city: billingDetail.city,
                state: billingDetail.state || "",
                pincode: billingDetail.pincode,
                landmark: billingDetail.landmark || "",
                label: billingDetail.label || "Home",
                address: billingDetail.address || (billingDetail.address1 ? `${billingDetail.address1}, ${billingDetail.address2}, ${billingDetail.city}, ${billingDetail.pincode}` : "")
            },
            paymentMethod,
            shippingCharge: shippingCost,
            taxAmount: taxAmount,
            items: items
                .filter(i => i.product) 
                .map(i => ({
                    product: i.product._id,
                    quantity: i.quantity,
                    variant: i.variant,
                    price: i.price ?? (i.isPreBook ? (i.variant?.preBookPrice || i.product.preBookPrice || (i.variant?.price ?? i.product.price)) : (i.variant?.price ?? i.product.price)),
                    isPreBook: i.isPreBook ?? (i.variant?.isPreBook || i.product.isPreBook || false),
                    preBookDeliveryDate: i.preBookDeliveryDate || null
                })),
            paymentInfo: {
                couponCode: appliedCoupon?.code,
                discountAmount: appliedCoupon?.discountAmount,
                ...extraPaymentInfo
            }
            })
        });

        if (response.ok) {
            const data = await response.json();
            if (shouldRedirect) {
                setIsOrderPlaced(true);
                toast.success("Order placed successfully!");
                clearCart();
                router.push(`/checkout/success/${data._id}`);
            }
            return data;
        } else {
            const data = await response.json();
            toast.error(data.message || "Failed to place order.");
            setIsSubmitting(false);
            return null;
        }
      } catch (err) {
          console.error("Submit order error:", err);
          toast.error("Failed to submit order to backend");
          setIsSubmitting(false);
          return null;
      } 
  };

  const { width, height } = useWindowSize();



  if (!isHydrated) return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-primary"></div>
    </div>
  );

  if (!items.length && !isOrderPlaced) return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center space-y-6">
      <h2 className="text-3xl font-display font-bold text-text-main">Your cart is empty</h2>
      <Link href="/" className="bg-primary text-white px-8 py-3 rounded-2xl font-bold hover:bg-secondary transition-all">
        Back to Shop
      </Link>
    </div>
  );

  return (
    <main className="bg-bg-main min-h-screen pt-4 pb-8 md:pb-12">
      <div className="container mx-auto px-4 md:px-8">

        <h1 className="text-2xl sm:text-3xl md:text-4xl font-display font-bold mb-5 sm:mb-8 text-text-main">Checkout</h1>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10">
          <div className="lg:col-span-7 space-y-6 sm:space-y-8">
            <motion.section 
               initial={{ opacity: 0, y: 20 }}
               animate={{ opacity: 1, y: 0 }}
               transition={{ duration: 0.4 }}
               className="bg-bg-surface rounded-2xl sm:rounded-[2.5rem] p-5 sm:p-8 md:p-10 shadow-xl shadow-black/5 border border-border-main"
            >
              <div className="flex items-center justify-between gap-3 mb-6 sm:mb-8">
                <div className="flex items-center gap-3 sm:gap-4">
                    <div className="w-10 h-10 sm:w-12 sm:h-12 bg-primary/10 rounded-xl sm:rounded-2xl flex items-center justify-center text-primary flex-shrink-0">
                    <FiTruck size={20} />
                    </div>
                    <h2 className="text-xl sm:text-2xl font-display font-bold text-text-main">Shipping Details</h2>
                </div>
                {!showAddressForm && userInfo && addresses.length > 0 && (
                     <button 
                        onClick={() => {
                            setShowAddressForm(true);
                            setFormData({
                                name: "", email: "", phone: "", address1: "", address2: "", address3: "", city: "", state: "", pincode: "", landmark: "", label: "Home"
                            });
                        }}
                        disabled={isSubmitting}
                        className="flex items-center gap-2 text-primary font-bold hover:underline disabled:opacity-50"
                     >
                        <FiPlus /> Add New
                     </button>
                )}
              </div>

              {isLoadingAddresses ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-pulse">
                      {[1, 2].map((i) => (
                          <div key={i} className="border-2 border-border-main/50 rounded-2xl p-5 space-y-3">
                              <div className="h-4 bg-bg-section/50 rounded w-1/3"></div>
                              <div className="h-3 bg-bg-section/30 rounded w-full"></div>
                              <div className="h-3 bg-bg-section/30 rounded w-2/3"></div>
                              <div className="h-3 bg-bg-section/50 rounded w-1/4 mt-4"></div>
                          </div>
                      ))}
                  </div>
              ) : !showAddressForm && userInfo && addresses.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {addresses.map((addr) => (
                          <div 
                            key={addr._id}
                            onClick={() => !isSubmitting && setSelectedAddressId(addr._id)}
                            className={`border-2 rounded-2xl p-5 cursor-pointer transition-all relative ${
                                selectedAddressId === addr._id 
                                ? "border-primary bg-primary/5" 
                                : "border-border-main hover:border-primary/20 bg-bg-surface"
                            } ${isSubmitting ? "opacity-50 cursor-not-allowed" : ""}`}
                          >
                                <div className="flex items-center gap-2 mb-2">
                                    {(addr.label === "Home" || !addr.label) && <FiHome className="text-primary" />}
                                    {addr.label === "Office" && <FiBriefcase className="text-primary" />}
                                    {!["Home", "Office", "", undefined].includes(addr.label) && <FiMapPin className="text-primary" />}
                                     <span className="font-bold text-text-main">{addr.label || "Address"}</span>
                                     {addr.isDefault && <span className="bg-bg-section border border-border-main text-text-muted text-[10px] px-2 py-0.5 rounded-full uppercase tracking-wider font-bold">Default</span>}
                                 </div>
                                 <p className="font-bold text-text-main pr-8">{addr.name}</p>
                                
                                {addr.address1 ? (
                                    <>
                                         <p className="text-sm text-text-muted mt-1">
                                             {addr.address1}
                                             {addr.address2 ? `, ${addr.address2}` : ""}
                                         </p>
                                         <p className="text-sm text-text-muted">
                                             {addr.city}
                                             {addr.state ? `, ${addr.state}` : ""} 
                                             {addr.pincode ? ` - ${addr.pincode}` : ""}
                                         </p>
                                    </>
                                ) : (
                                    <p className="text-sm text-text-muted mt-1">{addr.address}</p>
                                )}
                                
                                 <p className="text-sm text-text-muted mt-2">{addr.phone}</p>
                          </div>
                      ))}
                  </div>
              ) : (
                  <div className="space-y-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                             <div className="md:col-span-2">
                                 <label className="block text-sm font-bold text-text-muted uppercase tracking-wider mb-2">Full Name *</label>
                                <input
                                    type="text"
                                    name="name"
                                    value={formData.name}
                                    onChange={handleInputChange}
                                    disabled={isSubmitting}
                                    className="w-full bg-bg-section/30 dark:bg-bg-section/10 border border-border-main focus:border-primary focus:ring-4 focus:ring-primary/10 px-6 py-4 rounded-2xl outline-none transition-all placeholder:text-text-muted/50 disabled:opacity-50 text-text-main"
                                    placeholder="Full Name"
                                />
                            </div>
                               <div>
                                 <label className="block text-sm font-bold text-text-muted uppercase tracking-wider mb-2">Email Address *</label>
                                <input
                                    type="email"
                                    name="email"
                                    value={formData.email}
                                    onChange={handleInputChange}
                                    disabled={isSubmitting}
                                    className="w-full bg-bg-section/30 dark:bg-bg-section/10 border border-border-main focus:border-primary focus:ring-4 focus:ring-primary/10 px-6 py-4 rounded-2xl outline-none transition-all placeholder:text-text-muted/50 disabled:opacity-50 text-text-main"
                                    placeholder="john@example.com"
                                    required
                                />
                            </div>
                              <div>
                                 <label className="block text-sm font-bold text-text-muted uppercase tracking-wider mb-2">Phone Number *</label>
                                <input
                                    type="tel"
                                    name="phone"
                                    value={formData.phone}
                                    onChange={handleInputChange}
                                    disabled={isSubmitting}
                                    className="w-full bg-bg-section/30 dark:bg-bg-section/10 border border-border-main focus:border-primary focus:ring-4 focus:ring-primary/10 px-6 py-4 rounded-2xl outline-none transition-all placeholder:text-text-muted/50 disabled:opacity-50 text-text-main"
                                    placeholder="+1 (555) 000-0000"
                                />
                            </div>
                             <div className="md:col-span-2">
                                 <label className="block text-sm font-bold text-text-muted uppercase tracking-wider mb-2">Address Line 1 *</label>
                                <input
                                    type="text"
                                    name="address1"
                                    value={formData.address1}
                                    onChange={handleInputChange}
                                    disabled={isSubmitting}
                                    className="w-full bg-bg-section/30 dark:bg-bg-section/10 border border-border-main focus:border-primary focus:ring-4 focus:ring-primary/10 px-6 py-4 rounded-2xl outline-none transition-all placeholder:text-text-muted/50 disabled:opacity-50 text-text-main"
                                    placeholder="House No, Building Name"
                                />
                            </div>
                             <div>
                                 <label className="block text-sm font-bold text-text-muted uppercase tracking-wider mb-2">Address Line 2</label>
                                <input
                                    type="text"
                                    name="address2"
                                    value={formData.address2}
                                    onChange={handleInputChange}
                                    disabled={isSubmitting}
                                    className="w-full bg-bg-section/30 dark:bg-bg-section/10 border border-border-main focus:border-primary focus:ring-4 focus:ring-primary/10 px-6 py-4 rounded-2xl outline-none transition-all placeholder:text-text-muted/50 disabled:opacity-50 text-text-main"
                                    placeholder="Street, Area"
                                />
                            </div>
                              <div>
                                 <label className="block text-sm font-bold text-text-muted uppercase tracking-wider mb-2">Address Line 3</label>
                                <input
                                    type="text"
                                    name="address3"
                                    value={formData.address3}
                                    onChange={handleInputChange}
                                    disabled={isSubmitting}
                                    className="w-full bg-bg-section/30 dark:bg-bg-section/10 border border-border-main focus:border-primary focus:ring-4 focus:ring-primary/10 px-6 py-4 rounded-2xl outline-none transition-all placeholder:text-text-muted/50 disabled:opacity-50 text-text-main"
                                    placeholder="Landmark (Optional)"
                                />
                            </div>
                              <div>
                                 <label className="block text-sm font-bold text-text-muted uppercase tracking-wider mb-2">City *</label>
                                <input
                                    type="text"
                                    name="city"
                                    value={formData.city}
                                    onChange={handleInputChange}
                                    disabled={isSubmitting}
                                    className="w-full bg-bg-section/30 dark:bg-bg-section/10 border border-border-main focus:border-primary focus:ring-4 focus:ring-primary/10 px-6 py-4 rounded-2xl outline-none transition-all placeholder:text-text-muted/50 disabled:opacity-50 text-text-main"
                                    placeholder="New York"
                                />
                            </div>
                              <div>
                                 <label className="block text-sm font-bold text-text-muted uppercase tracking-wider mb-2">State</label>
                                <input
                                    type="text"
                                    name="state"
                                    value={formData.state}
                                    onChange={handleInputChange}
                                    disabled={isSubmitting}
                                    className="w-full bg-bg-section/30 dark:bg-bg-section/10 border border-border-main focus:border-primary focus:ring-4 focus:ring-primary/10 px-6 py-4 rounded-2xl outline-none transition-all placeholder:text-text-muted/50 disabled:opacity-50 text-text-main"
                                    placeholder="NY"
                                />
                            </div>
                              <div>
                                 <label className="block text-sm font-bold text-text-muted uppercase tracking-wider mb-2">Pincode *</label>
                                <input
                                    type="text"
                                    name="pincode"
                                    value={formData.pincode}
                                    onChange={handleInputChange}
                                    disabled={isSubmitting}
                                    className="w-full bg-bg-section/30 dark:bg-bg-section/10 border border-border-main focus:border-primary focus:ring-4 focus:ring-primary/10 px-6 py-4 rounded-2xl outline-none transition-all placeholder:text-text-muted/50 disabled:opacity-50 text-text-main"
                                    placeholder="10001"
                                />
                            </div>
                              <div>
                                 <label className="block text-sm font-bold text-text-muted uppercase tracking-wider mb-2">Landmark</label>
                                <input
                                    type="text"
                                    name="landmark"
                                    value={formData.landmark}
                                    onChange={handleInputChange}
                                    disabled={isSubmitting}
                                    className="w-full bg-bg-section/30 dark:bg-bg-section/10 border border-border-main focus:border-primary focus:ring-4 focus:ring-primary/10 px-6 py-4 rounded-2xl outline-none transition-all placeholder:text-text-muted/50 disabled:opacity-50 text-text-main"
                                    placeholder="Near Central Park"
                                />
                            </div>
                            {userInfo && (
                                 <div className="md:col-span-2">
                                     <label className="block text-sm font-bold text-text-muted uppercase tracking-wider mb-2">Address Type</label>
                                    <div className="flex flex-wrap gap-2.5 sm:gap-4">
                                        {["Home", "Office", "Other"].map(label => (
                                            <button
                                                type="button"
                                                key={label}
                                                onClick={() => setFormData({...formData, label})}
                                                disabled={isSubmitting}
                                                className={`px-4 sm:px-6 py-2.5 sm:py-3 rounded-xl font-bold text-sm border-2 transition-all ${
                                                     formData.label === label 
                                                     ? "border-primary bg-primary text-white" 
                                                     : "border-border-main text-text-muted hover:border-text-muted/30"
                                                 } disabled:opacity-50`}
                                            >
                                                {label}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>

                         <div className="flex items-center gap-4 pt-4 border-t border-border-main">
                            <button
                                 onClick={handleSaveAddress}
                                 disabled={isSubmitting}
                                 className="bg-btn-dark text-btn-text px-8 py-3 rounded-xl font-bold hover:bg-btn-dark-hover transition-colors disabled:opacity-50"
                            >
                                {isSubmitting ? "Saving..." : "Save Address"}
                            </button>
                            {addresses.length > 0 && (
                                 <button
                                     onClick={() => setShowAddressForm(false)}
                                     className="text-text-muted font-bold hover:text-text-main"
                                 >
                                     Cancel
                                 </button>
                            )}
                        </div>
                  </div>
              )}
            </motion.section>

            <motion.section 
               initial={{ opacity: 0, y: 20 }}
               animate={{ opacity: 1, y: 0 }}
               transition={{ duration: 0.4, delay: 0.1 }}
               className="bg-bg-surface rounded-2xl sm:rounded-[2.5rem] p-5 sm:p-8 md:p-10 shadow-xl shadow-black/5 border border-border-main"
            >
              <div className="flex items-center gap-3 sm:gap-4 mb-6 sm:mb-8">
                <div className="w-10 h-10 sm:w-12 sm:h-12 bg-primary/10 rounded-xl sm:rounded-2xl flex items-center justify-center text-primary flex-shrink-0">
                  <FiCreditCard size={20} />
                </div>
                <h2 className="text-xl sm:text-2xl font-display font-bold text-text-main">Payment Method</h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
                {(settings.paymentMethods?.cod ?? true) && (
                    <button
                    type="button"
                    onClick={() => !isSubmitting && setPaymentMethod("COD")}
                    disabled={isSubmitting}
                    className={`flex items-center gap-3.5 sm:gap-4 p-4 sm:p-5 rounded-2xl border-2 transition-all ${
                        paymentMethod === "COD" ? "border-primary bg-primary/5" : "border-border-main hover:border-primary/30"
                    } disabled:opacity-50`}
                    >
                    <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center ${paymentMethod === "COD" ? "border-primary" : "border-gray-300"}`}>
                        {paymentMethod === "COD" && <div className="w-3 h-3 bg-primary rounded-full" />}
                    </div>
                    <div className="text-left">
                        <p className="font-bold text-text-main">Cash on Delivery</p>
                        <p className="text-sm text-text-muted">Pay when you receive</p>
                    </div>
                    </button>
                )}

                {(settings.paymentMethods?.upi ?? true) && (
                    <button
                    type="button"
                    onClick={() => !isSubmitting && setPaymentMethod("UPI")}
                    disabled={isSubmitting}
                    className={`flex items-center gap-4 p-6 rounded-2xl border-2 transition-all md:col-span-2 ${
                        paymentMethod === "UPI" ? "border-primary bg-primary/5" : "border-gray-100 hover:border-gray-200"
                    } disabled:opacity-50`}
                    >
                    <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${paymentMethod === "UPI" ? "border-primary" : "border-gray-300"}`}>
                        {paymentMethod === "UPI" && <div className="w-3 h-3 bg-primary rounded-full" />}
                    </div>
                    <div className="text-left flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                            <p className="font-bold text-text-main flex items-center gap-1.5">
                                <FiSmartphone className="text-primary" /> Pay via UPI
                            </p>
                            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-green-100 text-green-700">
                                {isMobile ? "Opens UPI App" : "Scan QR"}
                            </span>
                        </div>
                        <p className="text-sm text-text-muted mt-0.5">
                            {isMobile
                                ? "Redirects to GPay, PhonePe, Paytm or BHIM with auto-verification"
                                : settings.paymentMethods?.upiId
                                ? "Scan Merchant UPI QR from your phone & confirm with UTR"
                                : "Scan instant UPI QR via Razorpay from your phone"}
                        </p>
                    </div>
                    </button>
                )}

                {(settings.paymentMethods?.online ?? true) && (
                    <button
                    type="button"
                    onClick={() => !isSubmitting && setPaymentMethod("Online")}
                    disabled={isSubmitting}
                    className={`flex items-center gap-4 p-6 rounded-2xl border-2 transition-all ${
                        paymentMethod === "Online" ? "border-primary bg-primary/5" : "border-gray-100 hover:border-gray-200"
                    } disabled:opacity-50`}
                    >
                    <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center ${paymentMethod === "Online" ? "border-primary" : "border-gray-300"}`}>
                        {paymentMethod === "Online" && <div className="w-3 h-3 bg-primary rounded-full" />}
                    </div>
                    <div className="text-left">
                        <p className="font-bold text-text-main">Online Payment</p>
                        <p className="text-sm text-text-muted">Cards, Netbanking &amp; Wallets</p>
                    </div>
                    </button>
                )}

                {!isOrderPlaced && (!items.length || (!(settings.paymentMethods?.cod ?? true) && !(settings.paymentMethods?.online ?? true) && !(settings.paymentMethods?.upi ?? true))) && (
                     <div className="col-span-2 p-4 bg-red-50 text-red-600 rounded-xl text-center text-sm font-bold">
                        No payment methods available. Please contact support.
                     </div>
                )}
              </div>
            </motion.section>
          </div>

          {/* Sidebar */}
          <div className="lg:col-span-5">
            <motion.div 
               initial={{ opacity: 0, x: 20 }}
               animate={{ opacity: 1, x: 0 }}
               transition={{ duration: 0.4, delay: 0.2 }}
               className="bg-bg-surface rounded-2xl sm:rounded-[2.5rem] p-5 sm:p-8 md:p-10 text-text-main border border-border-main shadow-2xl sticky top-28"
            >
              <h2 className="text-xl sm:text-2xl font-display font-bold mb-6 sm:mb-8">Your Order</h2>
              
              <div className="space-y-6 mb-8 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                {items.filter(item => item.product).map((item, i) => (
                  <div key={i} className="flex gap-4">
                    <div className="w-16 h-16 rounded-xl overflow-hidden bg-bg-section/30 dark:bg-bg-section/10 flex-shrink-0 relative">
                      <Image 
                        src={item.variant?.images?.[0] || item.product?.images?.[0] || "/placeholder.png"} 
                        alt={item.product?.name || "Product"} 
                        fill
                        sizes="64px"
                        className="object-cover" 
                      />
                    </div>
                    <div className="flex-grow">
                      <h4 className="font-bold text-sm line-clamp-1">{item.product?.name || "Unknown Product"}</h4>
                      {item.variant && (
                        <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 mt-1 text-[9px] font-bold uppercase tracking-wider text-text-muted">
                          {item.variant.color && (
                            <div className="flex items-center gap-1 bg-bg-section/60 dark:bg-bg-section/20 border border-border-main/50 px-1.5 py-0.5 rounded-full">
                              <span 
                                className="w-2 h-2 rounded-full border border-border-main/50 inline-block shadow-inner flex-shrink-0"
                                style={{ backgroundColor: getColorValue(item.variant.color) }}
                              />
                              <span>{resolveColorName(item.variant.color)}</span>
                            </div>
                          )}
                          {Object.entries(item.variant)
                            .filter(([k, v]) => v && !['color', '_id', 'stock', 'price', 'images', 'mrp', 'discount', 'sku', 'videos'].includes(k))
                            .map(([k, v]) => (
                              <span key={k} className="bg-bg-section/60 dark:bg-bg-section/20 border border-border-main/50 px-1.5 py-0.5 rounded-full">
                                {v}
                              </span>
                            ))
                          }
                        </div>
                      )}
                      <p className="text-xs text-gray-400 mt-1">{item.quantity} × {getCurrencySymbol()}{item.variant?.price ?? item.product?.price ?? 0}</p>
                      {item.isPreBook && (
                        <span className="bg-primary/20 text-primary text-[9px] font-bold px-2 py-0.5 rounded-full uppercase tracking-tighter border border-primary/30 mt-1 inline-block">
                          Pre-book
                        </span>
                      )}
                    </div>
                    <p className="font-bold text-sm">{formatPrice((item.variant?.price ?? item.product?.price ?? 0) * item.quantity)}</p>
                  </div>
                ))}
              </div>

              <div className="space-y-3.5 pt-5 border-t border-border-main">
                <div className="flex justify-between text-sm text-text-muted">
                  <span>Subtotal</span>
                  <span className="font-semibold text-text-main">{formatPrice(subtotal)}</span>
                </div>
                 <div className="flex justify-between text-sm text-text-muted">
                  <span>Tax ({settings.taxRate}%)</span>
                  <span className="font-semibold text-text-main">{formatPrice(taxAmount)}</span>
                </div>
                <div className="flex justify-between text-sm text-text-muted">
                  <span>Shipping</span>
                  <span className={shippingCost === 0 ? "text-primary font-bold" : "font-semibold text-text-main"}>
                    {shippingCost === 0 ? "FREE" : formatPrice(shippingCost)}
                  </span>
                </div>

                {/* Coupon Code Section */}
                <div className="pt-4 border-t border-border-main">
                    <div className="flex gap-2">
                        <input 
                            type="text" 
                            value={couponCode} 
                            onChange={(e) => setCouponCode(e.target.value)}
                            placeholder="Promo Code" 
                            disabled={appliedCoupon || isSubmitting}
                            className="bg-bg-section/50 border border-border-main rounded-xl px-4 py-2.5 text-sm text-text-main w-full outline-none placeholder:text-text-muted/70 focus:border-primary transition-all disabled:opacity-50 uppercase font-mono"
                        />
                        <button 
                            type="button"
                            onClick={() => appliedCoupon ? handleRemoveCoupon() : handleApplyCoupon()}
                            disabled={isValidatingCoupon || (!couponCode && !appliedCoupon) || isSubmitting}
                            className={`${appliedCoupon ? "bg-red-500/10 text-red-500 hover:bg-red-500/20" : "bg-btn-dark text-btn-text hover:bg-btn-dark-hover"} px-4 rounded-xl font-bold text-sm disabled:opacity-50 transition-all flex items-center gap-1 flex-shrink-0`}
                        >
                            {isValidatingCoupon ? "..." : appliedCoupon ? <><FiX /> Remove</> : "Apply"}
                        </button>
                    </div>
                    
                    {/* View Offers Button */}
                     {userInfo && !appliedCoupon && (
                        <button
                          type="button"
                          onClick={() => setIsCouponsModalOpen(true)}
                          disabled={isLoadingCoupons}
                          className="text-primary text-xs font-bold mt-2 hover:underline flex items-center gap-1 disabled:opacity-50"
                        >
                          <FiTag className={isLoadingCoupons ? "animate-pulse" : ""} /> 
                          {isLoadingCoupons ? "Checking for offers..." : `View Available Offers (${availableCoupons?.length || 0})`}
                        </button>
                     )}
                     
                     {!userInfo && (
                        <button
                          type="button"
                          onClick={() => setAuthModalOpen(true, "login")}
                          className="text-primary text-xs font-bold mt-2 hover:underline flex items-center gap-1"
                        >
                          <FiTag /> Login to see available offers
                        </button>
                     )}

                    {couponError && <p className="text-red-500 text-xs mt-2">{couponError}</p>}
                    {appliedCoupon && (
                        <div className="flex justify-between items-center text-green-600 text-sm mt-3 font-semibold">
                            <span className="flex items-center gap-2">
                                Discount ({appliedCoupon.code})
                                <button 
                                    type="button"
                                    onClick={handleRemoveCoupon}
                                    className="p-1 hover:bg-green-500/10 rounded-full transition-colors"
                                    title="Remove Coupon"
                                >
                                    <FiX size={14} />
                                </button>
                            </span>
                            <span>-{formatPrice(appliedCoupon.discountAmount)}</span>
                        </div>
                    )}
                </div>

                <div className="flex justify-between text-xl sm:text-2xl font-display font-bold pt-4 border-t border-border-main text-text-main">
                  <span>Total</span>
                  <span>{formatPrice(Math.max(0, total - (appliedCoupon?.discountAmount || 0)))}</span>
                </div>
              </div>

              <div className="mt-6 space-y-3">
                {hasBulk && (
                  <div className="bg-orange-50 dark:bg-orange-950/30 border border-orange-200 dark:border-orange-500/30 rounded-2xl p-4 text-orange-800 dark:text-orange-200 text-xs sm:text-sm leading-relaxed">
                    <span className="font-bold text-orange-600 dark:text-orange-400">Note:</span> Your order contains bulk items (3+ units). These require custom manufacturing before dispatch.
                  </div>
                )}
                {hasPreBook && (
                  <div className="bg-primary/10 border border-primary/20 rounded-2xl p-4 text-text-main text-xs sm:text-sm leading-relaxed">
                    <span className="font-bold text-primary">Note:</span> Your order contains pre-book items. These will be delivered within 10 days from order confirmation.
                  </div>
                )}
              </div>

              <button
                onClick={handlePlaceOrder}
                disabled={isSubmitting || !paymentMethod}
                className="w-full bg-primary hover:bg-secondary text-white py-5 rounded-[1.5rem] font-bold mt-6 transition-all flex items-center justify-center gap-3 active:scale-95 disabled:opacity-50"
              >
                {isSubmitting
                  ? "Processing..."
                  : paymentMethod === "UPI"
                  ? isMobile
                    ? "Pay via UPI App"
                    : "Show UPI QR Code"
                  : "Complete Purchase"}
                <FiCheckCircle size={20} />
              </button>

              <div className="flex items-center justify-center gap-2 mt-8 text-gray-500 text-xs">
                <FiShield />
                <span>Your data is protected by industry standard encryption</span>
              </div>
            </motion.div>
          </div>
        </div>
        
        {/* Coupons Modal */}
        <AnimatePresence>
            {isCouponsModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
                    <motion.div 
                        initial={{ opacity: 0 }} 
                        animate={{ opacity: 1 }} 
                        exit={{ opacity: 0 }}
                        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
                        onClick={() => setIsCouponsModalOpen(false)}
                    />
                    <motion.div 
                        initial={{ scale: 0.95, opacity: 0 }} 
                        animate={{ scale: 1, opacity: 1 }} 
                        exit={{ scale: 0.95, opacity: 0 }}
                        className="bg-white rounded-[2rem] p-6 max-w-md w-full relative z-10 max-h-[80vh] overflow-hidden flex flex-col"
                    >
                         <button 
                            onClick={() => setIsCouponsModalOpen(false)}
                            className="absolute top-4 right-4 p-2 bg-gray-100 rounded-full hover:bg-gray-200 transition-colors"
                         >
                            <FiX />
                         </button>

                         <h3 className="text-2xl font-display font-bold mb-1">Available Coupons</h3>
                         <p className="text-gray-500 text-sm mb-6">Select a coupon to apply to your order.</p>

                         <div className="space-y-4 overflow-y-auto pr-2">
                            {availableCoupons?.sort((a, b) => {
                                // Used coupons go to bottom
                                if (a.isUsed !== b.isUsed) return a.isUsed ? 1 : -1;
                                // Ineligible coupons go after eligible ones
                                const aEligible = subtotal >= a.minOrderAmount;
                                const bEligible = subtotal >= b.minOrderAmount;
                                if (aEligible !== bEligible) return aEligible ? -1 : 1;
                                return 0;
                            }).map(coupon => {
                                const isEligible = subtotal >= coupon.minOrderAmount;
                                const isUsed = coupon.isUsed;
                                
                                return (
                                <div 
                                    key={coupon._id} 
                                    className={`border rounded-2xl p-4 flex flex-col gap-2 transition-all ${
                                        isUsed
                                        ? "border-gray-100 bg-gray-50 opacity-50 grayscale select-none"
                                        : isEligible 
                                        ? "border-primary/20 bg-primary/5 hover:border-primary" 
                                        : "border-gray-100 bg-gray-50 opacity-60"
                                    }`}
                                >
                                    <div className="flex justify-between items-start">
                                        <div>
                                            <span className="font-mono font-bold bg-white border border-dashed border-gray-300 px-2 py-1 rounded text-primary text-sm uppercase tracking-wider">
                                                {coupon.code}
                                            </span>
                                            <h4 className="font-bold text-gray-900 mt-2">
                                                {coupon.discountType === 'percentage' 
                                                ? `${coupon.value}% OFF` 
                                                : `${formatPrice(coupon.value)} OFF`
                                                }
                                            </h4>
                                        </div>
                                        {isUsed ? (
                                             <span className="text-xs font-bold text-gray-400 bg-gray-100 px-3 py-2 rounded-lg">
                                                Already Used
                                             </span>
                                        ) : isEligible ? (
                                             <button
                                                onClick={() => handleApplyCoupon(coupon.code)}
                                                className="bg-primary text-white text-xs font-bold px-3 py-2 rounded-lg hover:bg-secondary transition-colors"
                                             >
                                                Apply
                                             </button>
                                        ) : (
                                            <span className="text-xs font-bold text-orange-500 bg-orange-100 px-2 py-1 rounded-lg">
                                                Min {formatPrice(coupon.minOrderAmount)}
                                            </span>
                                        )}
                                    </div>
                                    <p className="text-xs text-gray-500">
                                        {isUsed ? "You have already redeemed this offer" : (
                                            <>
                                                expires {coupon.expiryDate ? format(new Date(coupon.expiryDate), "MMM dd") : "Never"} • 
                                                Min order {formatPrice(coupon.minOrderAmount)}
                                            </>
                                        )}
                                    </p>
                                </div>
                            )})}
                            
                            {availableCoupons?.length === 0 && (
                                <p className="text-center text-gray-400 py-4">No coupons available at the moment.</p>
                            )}
                         </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>

        {/* Desktop Direct UPI QR Modal */}
        <UpiQrModal
          isOpen={isUpiModalOpen}
          onClose={() => {
            setIsUpiModalOpen(false);
            toast("UPI payment pending. You can retry anytime.");
          }}
          order={pendingUpiOrder}
          upiId={settings.paymentMethods?.upiId || ""}
          merchantName={settings.paymentMethods?.upiMerchantName || settings.siteName || "GRABSZY"}
          formatPrice={formatPrice}
          onSuccess={(orderId) => {
            setIsUpiModalOpen(false);
            setIsOrderPlaced(true);
            clearCart();
            router.push(`/checkout/success/${orderId}`);
          }}
          onSwitchToRazorpay={
            (settings.paymentMethods?.online ?? true)
              ? () => {
                  setIsUpiModalOpen(false);
                  setIsSubmitting(true);
                  handleRazorpayPayment({ upiOnly: true });
                }
              : null
          }
        />
      </div>
    </main>
  );
}


