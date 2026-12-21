"use client";

import { useState, useEffect, useMemo } from "react";
import QRCode from "qrcode";
import { motion, AnimatePresence } from "framer-motion";
import {
  FiX,
  FiCopy,
  FiCheck,
  FiShield,
  FiCheckCircle,
  FiSmartphone,
  FiAlertCircle,
} from "react-icons/fi";
import toast from "react-hot-toast";

export default function UpiQrModal({
  isOpen,
  onClose,
  order,
  upiId,
  merchantName,
  formatPrice,
  onSuccess,
  onSwitchToRazorpay,
}) {
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [utr, setUtr] = useState("");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const amountFixed = Number(order?.totalAmount || 0).toFixed(2);
  const displayOrderId = order?.orderId || order?._id?.slice(-6)?.toUpperCase() || "";

  const upiUri = useMemo(() => {
    if (!upiId || !order) return "";
    const payeeName = (merchantName || "GRABSZY").trim();
    const txnNote = `Order ${displayOrderId}`;
    return `upi://pay?pa=${encodeURIComponent(upiId.trim())}&pn=${encodeURIComponent(
      payeeName
    )}&am=${amountFixed}&cu=INR&tn=${encodeURIComponent(txnNote)}`;
  }, [upiId, merchantName, amountFixed, displayOrderId, order]);

  useEffect(() => {
    if (!isOpen || !upiUri) {
      setQrDataUrl("");
      return;
    }

    let cancelled = false;
    QRCode.toDataURL(upiUri, {
      width: 240,
      margin: 2,
      errorCorrectionLevel: "M",
      color: {
        dark: "#111827",
        light: "#ffffff",
      },
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch((err) => {
        console.error("QR generation failed:", err);
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, upiUri]);

  useEffect(() => {
    if (!isOpen) {
      setUtr("");
      setError("");
      setIsSubmitting(false);
    }
  }, [isOpen]);

  const handleCopyUpi = () => {
    if (!upiId) return;
    navigator.clipboard
      .writeText(upiId.trim())
      .then(() => {
        setCopied(true);
        toast.success("UPI ID copied!");
        setTimeout(() => setCopied(false), 2000);
      })
      .catch(() => toast.error("Failed to copy UPI ID"));
  };

  const handleSubmitUtr = async (e) => {
    e.preventDefault();
    const cleaned = utr.replace(/\s+/g, "").toUpperCase();
    if (!/^[A-Z0-9]{10,35}$/.test(cleaned)) {
      setError("Please enter a valid 12-digit UTR / UPI Reference Number.");
      return;
    }

    setError("");
    setIsSubmitting(true);
    try {
      const res = await fetch("/api/payment/upi-confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: order._id,
          utr: cleaned,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setError(data.message || "Could not submit UPI confirmation.");
        setIsSubmitting(false);
        return;
      }

      toast.success("UPI payment reference submitted!");
      onSuccess(order._id);
    } catch (err) {
      console.error("UTR submit error:", err);
      setError("Network error while confirming payment. Please try again.");
      setIsSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && order && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => !isSubmitting && onClose()}
          />
          <motion.div
            initial={{ scale: 0.95, opacity: 0, y: 12 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 12 }}
            transition={{ duration: 0.2 }}
            className="relative z-10 w-full max-w-md bg-bg-surface text-text-main rounded-[2rem] border border-border-main shadow-2xl overflow-hidden max-h-[92vh] flex flex-col"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-border-main bg-bg-section/30">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                  <FiSmartphone size={18} />
                </div>
                <div>
                  <h3 className="text-base font-display font-bold leading-tight">
                    Scan &amp; Pay via UPI
                  </h3>
                  <p className="text-[11px] text-text-muted">
                    Order #{displayOrderId}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => !isSubmitting && onClose()}
                disabled={isSubmitting}
                className="p-2 rounded-full hover:bg-bg-section text-text-muted hover:text-text-main transition-colors"
                aria-label="Close UPI modal"
              >
                <FiX size={18} />
              </button>
            </div>

            {/* Body */}
            <div className="p-6 space-y-5 overflow-y-auto">
              {/* Amount Banner */}
              <div className="text-center bg-primary/8 border border-primary/15 rounded-2xl py-3 px-4">
                <p className="text-[11px] font-bold uppercase tracking-widest text-text-muted">
                  Exact Amount to Pay
                </p>
                <p className="text-2xl font-display font-bold text-primary mt-0.5">
                  {formatPrice ? formatPrice(order.totalAmount) : `₹${amountFixed}`}
                </p>
              </div>

              {/* QR Code */}
              <div className="flex flex-col items-center">
                <div className="p-3 bg-white rounded-2xl border-2 border-gray-200 shadow-sm">
                  {qrDataUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={qrDataUrl}
                      alt="UPI Payment QR Code"
                      width={220}
                      height={220}
                      className="w-[220px] h-[220px] block rounded-lg"
                    />
                  ) : (
                    <div className="w-[220px] h-[220px] flex items-center justify-center text-xs text-gray-400">
                      Generating QR...
                    </div>
                  )}
                </div>

                {/* Supported Apps */}
                <div className="flex flex-wrap items-center justify-center gap-1.5 mt-3">
                  {["GPay", "PhonePe", "Paytm", "BHIM", "Any UPI App"].map((app) => (
                    <span
                      key={app}
                      className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-bg-section/60 text-text-muted border border-border-main"
                    >
                      {app}
                    </span>
                  ))}
                </div>

                {/* Copyable UPI ID */}
                <div className="mt-3 w-full flex items-center justify-between gap-2 bg-bg-section/40 border border-border-main rounded-xl px-3.5 py-2">
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-text-muted">
                      Merchant UPI ID
                    </p>
                    <p className="text-xs font-mono font-bold text-text-main truncate">
                      {upiId}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyUpi}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-bg-surface border border-border-main text-xs font-bold hover:border-primary hover:text-primary transition-colors flex-shrink-0"
                  >
                    {copied ? <FiCheck size={14} className="text-green-600" /> : <FiCopy size={14} />}
                    {copied ? "Copied" : "Copy"}
                  </button>
                </div>
              </div>

              {/* UTR Submission Form */}
              <form onSubmit={handleSubmitUtr} className="space-y-3 pt-2 border-t border-border-main">
                <div>
                  <label className="text-xs font-bold text-text-main block mb-1.5">
                    After paying, enter your 12-digit UTR / Reference No.
                  </label>
                  <input
                    type="text"
                    required
                    value={utr}
                    onChange={(e) => {
                      setUtr(e.target.value);
                      if (error) setError("");
                    }}
                    placeholder="e.g. 412345678901"
                    maxLength={35}
                    className="w-full px-4 py-3 rounded-xl bg-bg-main border border-border-main focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none font-mono text-sm uppercase tracking-wider"
                  />
                  {error && (
                    <p className="text-xs text-red-500 mt-1.5 flex items-center gap-1">
                      <FiAlertCircle className="flex-shrink-0" /> {error}
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting || !utr.trim()}
                  className="w-full bg-primary hover:bg-secondary text-white py-3.5 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all active:scale-95 disabled:opacity-50"
                >
                  <FiCheckCircle size={18} />
                  {isSubmitting ? "Submitting Payment..." : "I Have Paid — Confirm Order"}
                </button>
              </form>

              {onSwitchToRazorpay && (
                <div className="text-center pt-1">
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={onSwitchToRazorpay}
                    className="text-xs font-semibold text-primary hover:underline"
                  >
                    Prefer instant auto-verified payment? Pay via Razorpay UPI
                  </button>
                </div>
              )}

              <div className="flex items-center justify-center gap-1.5 text-[11px] text-text-muted">
                <FiShield size={13} />
                <span>Your order will be confirmed once we verify your UTR.</span>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
