"use client";

import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { compressToWebp } from "@/lib/compressToWebp";
import {
  FiPlus,
  FiTrash2,
  FiEdit2,
  FiImage,
  FiEye,
  FiEyeOff,
  FiMonitor,
  FiSmartphone,
  FiArrowUp,
  FiArrowDown,
  FiUploadCloud,
  FiX,
  FiInfo,
  FiArrowRight,
} from "react-icons/fi";
import Image from "next/image";
import toast from "react-hot-toast";
import { SectionLoader } from "@/components/Loader";
import ConfirmationModal from "@/components/ConfirmationModal";

const FIT_MODE_OPTIONS = [
  {
    value: "natural",
    label: "Auto-Fill Banner (Recommended)",
    desc: "Automatically expands or reduces banner height to fill 100% width with zero side bars.",
  },
  {
    value: "cover",
    label: "Fixed Height (Cover)",
    desc: "Keeps a uniform slider height across slides, filling edge-to-edge with focal point control.",
  },
  {
    value: "contain",
    label: "Ambient Blur Backdrop",
    desc: "Fixed height with soft blurred side edges if the image is narrower than the frame.",
  },
];

const POSITION_OPTIONS = [
  { value: "top", label: "Top" },
  { value: "center", label: "Center" },
  { value: "bottom", label: "Bottom" },
];

const POSITION_CLASSES = {
  center: "object-center",
  top: "object-top",
  bottom: "object-bottom",
};

const ALIGN_OPTIONS = [
  { value: "left", label: "Left" },
  { value: "center", label: "Center" },
  { value: "right", label: "Right" },
];

const TEXT_ALIGN_CLASSES = {
  center: "items-center text-center justify-center",
  left: "items-start text-left justify-center",
  right: "items-end text-right justify-center",
};

const EMPTY_FORM = {
  title: "",
  subtitle: "",
  badgeText: "",
  image: "",
  mobileImage: "",
  link: "",
  fitMode: "natural",
  imagePosition: "center",
  textAlign: "center",
  showOverlay: true,
  ctaText: "Shop Collection",
  isActive: true,
  order: 0,
};

export default function AdminHeroSlides() {
  const queryClient = useQueryClient();
  const [isAdding, setIsAdding] = useState(false);
  const [editingSlide, setEditingSlide] = useState(null);
  const [slideToDelete, setSlideToDelete] = useState(null);
  const [uploadingField, setUploadingField] = useState(null);
  const [previewDevice, setPreviewDevice] = useState("desktop");
  const [imageDims, setImageDims] = useState({ desktop: null, mobile: null });

  const [formData, setFormData] = useState(EMPTY_FORM);

  const { data: slides, isLoading } = useQuery({
    queryKey: ["admin-hero-slides"],
    queryFn: async () => {
      const { data } = await api.get("/hero-slides?all=true");
      return data;
    },
  });

  // Measure natural image dimensions whenever URL changes
  useEffect(() => {
    const measure = (url, key) => {
      if (!url) {
        setImageDims((prev) => ({ ...prev, [key]: null }));
        return;
      }
      const img = new window.Image();
      img.onload = () => {
        setImageDims((prev) => ({
          ...prev,
          [key]: {
            width: img.naturalWidth,
            height: img.naturalHeight,
            ratio: (img.naturalWidth / img.naturalHeight).toFixed(2),
          },
        }));
      };
      img.onerror = () => {
        setImageDims((prev) => ({ ...prev, [key]: null }));
      };
      img.src = url;
    };
    measure(formData.image, "desktop");
    measure(formData.mobileImage, "mobile");
  }, [formData.image, formData.mobileImage]);

  const invalidateSlides = () => {
    queryClient.invalidateQueries({ queryKey: ["admin-hero-slides"] });
    queryClient.invalidateQueries({ queryKey: ["hero-slides"] });
  };

  const createMutation = useMutation({
    mutationFn: async (payload) => {
      await api.post("/hero-slides", payload);
    },
    onSuccess: () => {
      invalidateSlides();
      toast.success("Slide created successfully!");
      setIsAdding(false);
      resetForm();
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || "Failed to create slide");
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (payload) => {
      await api.put("/hero-slides", payload);
    },
    onSuccess: (_data, variables) => {
      invalidateSlides();
      if (!variables._silent) {
        toast.success("Slide updated successfully!");
        setEditingSlide(null);
        setIsAdding(false);
        resetForm();
      }
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || "Failed to update slide");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id) => {
      await api.delete(`/hero-slides?id=${id}`);
    },
    onSuccess: () => {
      invalidateSlides();
      toast.success("Slide deleted successfully!");
      setSlideToDelete(null);
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || "Failed to delete slide");
    },
  });

  const resetForm = () => {
    setFormData(EMPTY_FORM);
    setImageDims({ desktop: null, mobile: null });
    setPreviewDevice("desktop");
  };

  const handleEdit = (slide) => {
    setEditingSlide(slide);
    setFormData({
      title: slide.title || "",
      subtitle: slide.subtitle || "",
      badgeText: slide.badgeText || "",
      image: slide.image || "",
      mobileImage: slide.mobileImage || "",
      link: slide.link || "",
      fitMode: slide.fitMode || "natural",
      imagePosition: slide.imagePosition || "center",
      textAlign: slide.textAlign || "center",
      showOverlay: slide.showOverlay !== false,
      ctaText: slide.ctaText || "Shop Collection",
      isActive: slide.isActive !== false,
      order: slide.order ?? 0,
    });
    setIsAdding(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (editingSlide) {
      updateMutation.mutate({ ...formData, _id: editingSlide._id });
    } else {
      createMutation.mutate({ ...formData, order: slides?.length || 0 });
    }
  };

  const handleFileUpload = async (e, field = "image") => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingField(field);
    const toastId = toast.loading("Optimizing & uploading WebP...");
    try {
      const optimizedFile = await compressToWebp(file, {
        maxSizeMB: 0.8,
        maxWidthOrHeight: field === "mobileImage" ? 1080 : 1920,
      });
      const uploadBody = new FormData();
      uploadBody.append("file", optimizedFile);

      const { data } = await api.post("/upload", uploadBody, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setFormData((prev) => ({ ...prev, [field]: data.url }));
      toast.success("Image uploaded as WebP!", { id: toastId });
    } catch {
      toast.error("Upload failed", { id: toastId });
    } finally {
      setUploadingField(null);
      e.target.value = "";
    }
  };

  const handleToggleActive = (slide) => {
    updateMutation.mutate({
      _id: slide._id,
      isActive: !slide.isActive,
      _silent: true,
    });
    toast.success(slide.isActive ? "Slide hidden from storefront" : "Slide activated");
  };

  const handleMoveSlide = async (idx, direction) => {
    if (!slides) return;
    const targetIdx = idx + direction;
    if (targetIdx < 0 || targetIdx >= slides.length) return;

    const current = slides[idx];
    const swapWith = slides[targetIdx];

    try {
      await Promise.all([
        api.put("/hero-slides", { _id: current._id, order: targetIdx }),
        api.put("/hero-slides", { _id: swapWith._id, order: idx }),
      ]);
      invalidateSlides();
      toast.success("Slide order updated");
    } catch {
      toast.error("Failed to reorder slides");
    }
  };

  if (isLoading) return <SectionLoader className="min-h-[60vh]" />;

  const activePreviewImage =
    previewDevice === "mobile"
      ? formData.mobileImage?.trim() || formData.image
      : formData.image;
  const previewPosClass = POSITION_CLASSES[formData.imagePosition] || "object-center";

  return (
    <div className="space-y-8 pb-20">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-3xl md:text-4xl font-display font-bold text-gray-900">Hero Slider</h1>
          <p className="text-gray-500 mt-1.5">
            Manage homepage promotional banners with responsive desktop &amp; mobile fitting.
          </p>
        </div>
        {!isAdding && (
          <button
            onClick={() => {
              setIsAdding(true);
              setEditingSlide(null);
              resetForm();
            }}
            className="bg-primary hover:bg-secondary text-white px-7 py-3.5 rounded-2xl font-bold flex items-center justify-center gap-2 transition-all shadow-lg shadow-primary/20 active:scale-95"
          >
            <FiPlus size={20} /> Add New Slide
          </button>
        )}
      </div>

      {/* Sizing Guide Tip */}
      <div className="bg-blue-50/70 border border-blue-100 rounded-2xl p-4 flex items-start gap-3 text-sm text-blue-900">
        <FiInfo className="text-blue-600 flex-shrink-0 mt-0.5" size={18} />
        <div>
          <span className="font-semibold">Flexible Banner Sizing:</span>{" "}
          <strong>Auto-Fill Banner</strong> (default) automatically adapts the slider height to fit any landscape image (16:9, 2:1, 21:9, etc.) edge-to-edge with zero side bars. Recommended width: <span className="font-mono text-xs bg-white px-1.5 py-0.5 rounded border border-blue-200">1600–1920 px</span>.
        </div>
      </div>

      {isAdding && (
        <section className="bg-white rounded-[2rem] p-6 md:p-10 shadow-xl shadow-black/5 border border-gray-100 animate-in fade-in slide-in-from-top-4 duration-300 space-y-8">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-display font-bold">
              {editingSlide ? "Edit Slide" : "New Slide"}
            </h2>
            <button
              type="button"
              onClick={() => {
                setIsAdding(false);
                setEditingSlide(null);
              }}
              className="text-gray-400 hover:text-gray-900 transition-colors font-semibold text-sm flex items-center gap-1"
            >
              <FiX size={18} /> Cancel
            </button>
          </div>

          {/* Live Responsive Preview */}
          <div className="space-y-3 bg-gray-50 p-4 md:p-6 rounded-2xl border border-gray-200/70">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-gray-500">
                  Live Storefront Preview
                </span>
                {previewDevice === "desktop" && imageDims.desktop && (
                  <span className="text-xs font-mono bg-white px-2 py-0.5 rounded-md border border-gray-200 text-gray-600">
                    {imageDims.desktop.width} × {imageDims.desktop.height} px ({imageDims.desktop.ratio}:1)
                  </span>
                )}
                {previewDevice === "mobile" && (imageDims.mobile || imageDims.desktop) && (
                  <span className="text-xs font-mono bg-white px-2 py-0.5 rounded-md border border-gray-200 text-gray-600">
                    {(imageDims.mobile || imageDims.desktop).width} × {(imageDims.mobile || imageDims.desktop).height} px ({(imageDims.mobile || imageDims.desktop).ratio}:1)
                  </span>
                )}
              </div>

              <div className="inline-flex bg-white rounded-xl p-1 border border-gray-200">
                <button
                  type="button"
                  onClick={() => setPreviewDevice("desktop")}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    previewDevice === "desktop"
                      ? "bg-gray-900 text-white shadow-sm"
                      : "text-gray-500 hover:text-gray-900"
                  }`}
                >
                  <FiMonitor size={14} /> Desktop
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewDevice("mobile")}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    previewDevice === "mobile"
                      ? "bg-gray-900 text-white shadow-sm"
                      : "text-gray-500 hover:text-gray-900"
                  }`}
                >
                  <FiSmartphone size={14} /> Mobile
                </button>
              </div>
            </div>

            <div className={previewDevice === "mobile" ? "max-w-[360px] mx-auto" : "w-full"}>
              <div
                className={`relative w-full overflow-hidden rounded-2xl border border-gray-200 bg-gray-100 ${
                  formData.fitMode === "natural"
                    ? ""
                    : previewDevice === "mobile"
                    ? "aspect-[16/9]"
                    : "aspect-[16/7] max-h-[380px]"
                }`}
              >
                {activePreviewImage ? (
                  <>
                    {formData.fitMode === "natural" ? (
                      <Image
                        src={activePreviewImage}
                        alt="Slide preview"
                        width={0}
                        height={0}
                        sizes="100vw"
                        className={`w-full h-auto max-h-[420px] object-cover ${previewPosClass} block`}
                      />
                    ) : formData.fitMode === "cover" ? (
                      <Image
                        src={activePreviewImage}
                        alt="Slide preview"
                        fill
                        className={`object-cover ${previewPosClass}`}
                      />
                    ) : (
                      <>
                        <Image
                          src={activePreviewImage}
                          alt=""
                          aria-hidden="true"
                          fill
                          className="object-cover scale-110 blur-2xl opacity-45"
                        />
                        <Image
                          src={activePreviewImage}
                          alt="Slide preview"
                          fill
                          className={`object-contain ${previewPosClass}`}
                        />
                      </>
                    )}

                    {formData.showOverlay && (
                      <div
                        className={`absolute inset-0 bg-gradient-to-b from-black/30 via-black/35 to-black/55 flex flex-col p-6 ${
                          TEXT_ALIGN_CLASSES[formData.textAlign] || TEXT_ALIGN_CLASSES.center
                        }`}
                      >
                        <div
                          className={`max-w-md flex flex-col gap-2 ${
                            formData.textAlign === "left"
                              ? "items-start"
                              : formData.textAlign === "right"
                              ? "items-end"
                              : "items-center"
                          }`}
                        >
                          <span className="inline-flex items-center px-3 py-0.5 rounded-full bg-black/35 border border-[#d4af64]/45 text-[#f3dfb0] text-[10px] font-bold uppercase tracking-[0.2em]">
                            ✦ {formData.badgeText?.trim() || "New Season Edit"}
                          </span>
                          {formData.title && (
                            <h3 className="text-xl md:text-3xl font-display font-semibold text-[#faf6ee] leading-tight drop-shadow">
                              {formData.title}
                            </h3>
                          )}
                          {formData.subtitle && (
                            <p className="text-xs md:text-sm text-white/90 line-clamp-2">
                              {formData.subtitle}
                            </p>
                          )}
                          <span className="inline-flex items-center gap-1.5 mt-1 w-fit bg-[#d4af64] text-[#0d1f18] px-5 py-2 rounded-full text-[11px] font-bold uppercase tracking-wider shadow-lg">
                            {formData.ctaText?.trim() || "Shop Collection"} <FiArrowRight size={12} />
                          </span>
                        </div>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="w-full h-full min-h-[180px] flex flex-col items-center justify-center text-gray-400 gap-2">
                    <FiImage size={32} />
                    <span className="text-xs font-medium">Upload a banner image to preview</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-[11px] font-bold text-gray-500 uppercase tracking-widest">
                Title *
              </label>
              <input
                type="text"
                required
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="e.g. Festive Silk Collection"
                className="w-full bg-gray-50 border border-gray-200 focus:border-primary focus:ring-4 focus:ring-primary/10 px-5 py-3.5 rounded-xl outline-none transition-all"
              />
            </div>

            <div className="space-y-2">
              <label className="text-[11px] font-bold text-gray-500 uppercase tracking-widest">
                Subtitle (Optional)
              </label>
              <input
                type="text"
                value={formData.subtitle}
                onChange={(e) => setFormData({ ...formData, subtitle: e.target.value })}
                placeholder="Up to 40% off on new arrivals"
                className="w-full bg-gray-50 border border-gray-200 focus:border-primary focus:ring-4 focus:ring-primary/10 px-5 py-3.5 rounded-xl outline-none transition-all"
              />
            </div>

            {/* Desktop Banner Upload */}
            <div className="space-y-2">
              <label className="text-[11px] font-bold text-gray-500 uppercase tracking-widest">
                Desktop / Main Banner Image *
              </label>
              <input
                type="text"
                value={formData.image}
                onChange={(e) => setFormData({ ...formData, image: e.target.value })}
                placeholder="Paste image URL or upload below"
                required
                className="w-full bg-gray-50 border border-gray-200 focus:border-primary focus:ring-4 focus:ring-primary/10 px-4 py-3 rounded-xl outline-none transition-all text-sm"
              />
              <label className="inline-flex items-center gap-2 bg-gray-900 text-white px-4 py-2.5 rounded-xl text-xs font-bold cursor-pointer hover:bg-gray-800 transition-colors">
                <FiUploadCloud size={16} />
                {uploadingField === "image" ? "Uploading..." : "Upload Main Banner"}
                <input
                  type="file"
                  className="hidden"
                  accept="image/*"
                  disabled={uploadingField !== null}
                  onChange={(e) => handleFileUpload(e, "image")}
                />
              </label>
            </div>

            {/* Optional Mobile Banner Upload */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-bold text-gray-500 uppercase tracking-widest">
                  Mobile Banner Image (Optional)
                </label>
                {formData.mobileImage && (
                  <button
                    type="button"
                    onClick={() => setFormData((prev) => ({ ...prev, mobileImage: "" }))}
                    className="text-xs text-red-500 hover:underline font-semibold"
                  >
                    Remove
                  </button>
                )}
              </div>
              <input
                type="text"
                value={formData.mobileImage}
                onChange={(e) => setFormData({ ...formData, mobileImage: e.target.value })}
                placeholder="Uses main banner if left blank"
                className="w-full bg-gray-50 border border-gray-200 focus:border-primary focus:ring-4 focus:ring-primary/10 px-4 py-3 rounded-xl outline-none transition-all text-sm"
              />
              <label className="inline-flex items-center gap-2 bg-white border border-gray-300 text-gray-800 px-4 py-2.5 rounded-xl text-xs font-bold cursor-pointer hover:bg-gray-50 transition-colors">
                <FiSmartphone size={15} />
                {uploadingField === "mobileImage" ? "Uploading..." : "Upload Mobile Banner"}
                <input
                  type="file"
                  className="hidden"
                  accept="image/*"
                  disabled={uploadingField !== null}
                  onChange={(e) => handleFileUpload(e, "mobileImage")}
                />
              </label>
            </div>

            {/* Image Fit Mode */}
            <div className="space-y-2 md:col-span-2">
              <label className="text-[11px] font-bold text-gray-500 uppercase tracking-widest">
                Image Fitting Mode
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {FIT_MODE_OPTIONS.map((opt) => {
                  const selected = formData.fitMode === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setFormData({ ...formData, fitMode: opt.value })}
                      className={`text-left p-4 rounded-xl border-2 transition-all ${
                        selected
                          ? "border-primary bg-primary/5 shadow-sm"
                          : "border-gray-100 bg-gray-50/70 hover:border-gray-200"
                      }`}
                    >
                      <div className="font-bold text-sm text-gray-900">{opt.label}</div>
                      <p className="text-xs text-gray-500 mt-1 leading-relaxed">{opt.desc}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Focal Point Alignment */}
            <div className="space-y-2">
              <label className="text-[11px] font-bold text-gray-500 uppercase tracking-widest">
                Image Alignment / Focal Point
              </label>
              <div className="grid grid-cols-3 gap-2">
                {POSITION_OPTIONS.map((pos) => (
                  <button
                    key={pos.value}
                    type="button"
                    onClick={() => setFormData({ ...formData, imagePosition: pos.value })}
                    className={`py-2.5 px-3 rounded-xl text-xs font-bold border transition-all ${
                      formData.imagePosition === pos.value
                        ? "bg-gray-900 text-white border-gray-900"
                        : "bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100"
                    }`}
                  >
                    {pos.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-[11px] font-bold text-gray-500 uppercase tracking-widest">
                Destination Link (Optional)
              </label>
              <input
                type="text"
                value={formData.link}
                onChange={(e) => setFormData({ ...formData, link: e.target.value })}
                placeholder="/shop?category=sarees"
                className="w-full bg-gray-50 border border-gray-200 focus:border-primary focus:ring-4 focus:ring-primary/10 px-5 py-3.5 rounded-xl outline-none transition-all"
              />
            </div>

            {/* Optional Text Overlay & CTA */}
            <div className="space-y-4 md:col-span-2 bg-gray-50 p-4 rounded-xl border border-gray-100">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.showOverlay}
                    onChange={(e) => setFormData({ ...formData, showOverlay: e.target.checked })}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary/20 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary" />
                  <span className="ml-3 text-sm font-semibold text-gray-900">
                    Show Title &amp; Subtitle Overlay on Banner
                  </span>
                </label>

                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.isActive}
                    onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary/20 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary" />
                  <span className="ml-3 text-sm font-semibold text-gray-900">Active on Storefront</span>
                </label>
              </div>

              {formData.showOverlay && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-3 border-t border-gray-200/70">
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-bold text-gray-500 uppercase tracking-widest">
                      Eyebrow Badge (Optional)
                    </label>
                    <input
                      type="text"
                      value={formData.badgeText}
                      onChange={(e) => setFormData({ ...formData, badgeText: e.target.value })}
                      placeholder="New Season Edit"
                      className="w-full bg-white border border-gray-200 focus:border-primary px-4 py-2.5 rounded-xl outline-none text-sm"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-bold text-gray-500 uppercase tracking-widest">
                      Button Text
                    </label>
                    <input
                      type="text"
                      value={formData.ctaText}
                      onChange={(e) => setFormData({ ...formData, ctaText: e.target.value })}
                      placeholder="Shop Collection"
                      className="w-full bg-white border border-gray-200 focus:border-primary px-4 py-2.5 rounded-xl outline-none text-sm"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-bold text-gray-500 uppercase tracking-widest">
                      Content Position
                    </label>
                    <div className="grid grid-cols-3 gap-1.5">
                      {ALIGN_OPTIONS.map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => setFormData({ ...formData, textAlign: opt.value })}
                          className={`py-2.5 rounded-xl text-xs font-bold border transition-all ${
                            formData.textAlign === opt.value
                              ? "bg-gray-900 text-white border-gray-900"
                              : "bg-white text-gray-700 border-gray-200 hover:bg-gray-100"
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="md:col-span-2 pt-2">
              <button
                type="submit"
                disabled={createMutation.isPending || updateMutation.isPending || uploadingField !== null}
                className="w-full bg-gray-900 text-white px-10 py-4 rounded-2xl font-bold flex items-center justify-center gap-2 hover:bg-gray-800 transition-all shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {editingSlide
                  ? updateMutation.isPending
                    ? "Updating..."
                    : "Update Slide"
                  : createMutation.isPending
                  ? "Creating..."
                  : "Create Slide"}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Slides List */}
      <div className="space-y-4">
        {slides?.map((slide, idx) => (
          <div
            key={slide._id}
            className="bg-white p-4 rounded-2xl border border-gray-100 flex flex-col md:flex-row items-center gap-5 shadow-sm hover:shadow-md transition-shadow"
          >
            <div className="w-full md:w-44 aspect-[16/9] bg-gray-100 rounded-xl overflow-hidden relative flex-shrink-0 border border-gray-200/60">
              {slide.image && (
                <Image
                  src={slide.image}
                  alt={slide.title}
                  fill
                  className={slide.fitMode === "contain" ? "object-contain" : "object-cover"}
                />
              )}
            </div>

            <div className="flex-1 text-center md:text-left min-w-0">
              <div className="flex flex-wrap items-center justify-center md:justify-start gap-2 mb-1">
                <h3 className="font-bold text-gray-900 truncate">{slide.title}</h3>
                {slide.isActive === false ? (
                  <span className="px-2 py-0.5 bg-gray-100 text-gray-500 text-[10px] font-bold uppercase rounded-full">
                    Hidden
                  </span>
                ) : (
                  <span className="px-2 py-0.5 bg-green-50 text-green-700 text-[10px] font-bold uppercase rounded-full">
                    Active
                  </span>
                )}
                <span className="px-2 py-0.5 bg-primary/10 text-primary text-[10px] font-bold uppercase rounded-full">
                  {slide.fitMode === "cover"
                    ? "Fixed Cover"
                    : slide.fitMode === "contain"
                    ? "Ambient Blur"
                    : "Auto-Fill"}
                </span>
                {slide.mobileImage && (
                  <span className="px-2 py-0.5 bg-blue-50 text-blue-700 text-[10px] font-bold uppercase rounded-full">
                    + Mobile
                  </span>
                )}
              </div>
              {slide.subtitle && <p className="text-sm text-gray-500 truncate">{slide.subtitle}</p>}
              {slide.link && (
                <p className="text-xs text-gray-400 mt-1 truncate">Link: {slide.link}</p>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={idx === 0}
                onClick={() => handleMoveSlide(idx, -1)}
                title="Move Up"
                className="p-2 text-gray-400 hover:text-gray-900 hover:bg-gray-100 rounded-xl transition-colors disabled:opacity-30"
              >
                <FiArrowUp size={16} />
              </button>
              <button
                type="button"
                disabled={idx === slides.length - 1}
                onClick={() => handleMoveSlide(idx, 1)}
                title="Move Down"
                className="p-2 text-gray-400 hover:text-gray-900 hover:bg-gray-100 rounded-xl transition-colors disabled:opacity-30"
              >
                <FiArrowDown size={16} />
              </button>
              <button
                type="button"
                onClick={() => handleToggleActive(slide)}
                title={slide.isActive === false ? "Show on Storefront" : "Hide from Storefront"}
                className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-colors"
              >
                {slide.isActive === false ? <FiEyeOff size={18} /> : <FiEye size={18} />}
              </button>
              <button
                type="button"
                onClick={() => handleEdit(slide)}
                title="Edit Slide"
                className="p-2 text-gray-400 hover:text-primary hover:bg-primary/5 rounded-xl transition-colors"
              >
                <FiEdit2 size={18} />
              </button>
              <button
                type="button"
                onClick={() => setSlideToDelete(slide)}
                title="Delete Slide"
                className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-colors"
              >
                <FiTrash2 size={18} />
              </button>
            </div>
          </div>
        ))}

        {slides?.length === 0 && (
          <div className="text-center py-20 bg-white rounded-[2.5rem] border border-dashed border-gray-200">
            <FiImage className="mx-auto text-gray-300 mb-4" size={48} />
            <h3 className="text-lg font-bold text-gray-900">No slides yet</h3>
            <p className="text-gray-500">Add a banner to showcase on the home page.</p>
          </div>
        )}
      </div>

      <ConfirmationModal
        isOpen={!!slideToDelete}
        onClose={() => setSlideToDelete(null)}
        onConfirm={() => deleteMutation.mutate(slideToDelete._id)}
        title="Delete Slide?"
        message="Are you sure you want to delete this slide? This action cannot be undone."
        confirmText="Delete Slide"
        type="danger"
      />
    </div>
  );
}
