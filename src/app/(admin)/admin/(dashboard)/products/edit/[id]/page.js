"use client";

import { useState, useEffect, use } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { 
  FiArrowLeft, 
  FiSave, 
  FiPlus, 
  FiTrash2, 
  FiImage, 
  FiType, 
  FiTag, 
  FiDollarSign, 
  FiGrid,
  FiUpload,
  FiGlobe,
  FiPlayCircle,
  FiCopy
} from "react-icons/fi";
import Link from "next/link";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { SectionLoader } from "@/components/Loader";
import { useSettingsStore } from "@/store/settingsStore";
import CategorySelector from "@/components/admin/CategorySelector";
import RichTextEditor from "@/components/admin/RichTextEditor";
import imageCompression from "browser-image-compression";
import Image from "next/image";
import { formatColorInput, getColorValue } from "@/lib/colors";
import ColorSelect from "@/components/admin/ColorSelect";
import ColorPreview from "@/components/admin/ColorPreview";
import { SIZE_OPTIONS, LENGTH_OPTIONS, AGE_OPTIONS, BLOUSE_OPTIONS, BLOUSE_METER_OPTIONS, SILK_TYPE_OPTIONS } from "@/lib/constants";

export default function EditProduct({ params }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { id } = use(params);
  const getCurrencySymbol = useSettingsStore((state) => state.getCurrencySymbol);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);
  
  const [product, setProduct] = useState({
    name: "",
    slug: "",
    sku: "",
    description: "",
    price: "",
    mrp: "",
    discount: "",
    category: "",
    images: [""],
    videos: [""],
    variants: [],
    stock: 0,
    hasVariants: false,
    metaTitle: "",
    metaDescription: "",
    metaKeywords: "",
    color: "",
    size: "",
    length: "",
    age: "",
    withBlouse: "",
    blouseMeter: "",
    silkType: "",
    nSize: "",
    isPreBook: false
  });

  const [isSlugManuallyEdited, setIsSlugManuallyEdited] = useState(true); // Default true for edit mode

  const [newVariant, setNewVariant] = useState({ color: "", size: "", length: "", age: "", nSize: "", withBlouse: "", blouseMeter: "", silkType: "", price: "", mrp: "", discount: "", stock: "", images: [], videos: [] });

  const { data: categories } = useQuery({
    queryKey: ["admin-categories"],
    queryFn: async () => {
      const { data } = await api.get("/categories");
      return data;
    },
  });

  const isSaree = categories?.find(c => c._id === product.category)?.name?.toLowerCase().includes("saree");

  const { data: fetchedProduct, isLoading } = useQuery({
    queryKey: ["admin-product", id],
    queryFn: async () => {
      const { data } = await api.get(`/products/${id}?admin=true`);
      return data;
    },
  });

  useEffect(() => {
    if (fetchedProduct) {
      setProduct({
        ...fetchedProduct,
        slug: fetchedProduct.slug || "",
        sku: fetchedProduct.sku || "",
        category: typeof fetchedProduct.category === 'object' ? fetchedProduct.category?._id : fetchedProduct.category || "",
        images: fetchedProduct.images?.length ? fetchedProduct.images : [""],
        videos: fetchedProduct.videos?.length ? fetchedProduct.videos : [""],
        variants: fetchedProduct.variants || [],
        hasVariants: fetchedProduct.hasVariants || false,
        stock: fetchedProduct.stock || 0,
        mrp: fetchedProduct.mrp || "",
        discount: fetchedProduct.discount || "",
        metaTitle: fetchedProduct.metaTitle || "",
        metaDescription: fetchedProduct.metaDescription || "",
        metaKeywords: fetchedProduct.metaKeywords || "",
        color: fetchedProduct.color || "",
        size: fetchedProduct.size || "",
        length: fetchedProduct.length || "",
        age: fetchedProduct.age || "",
        withBlouse: fetchedProduct.withBlouse || "",
        blouseMeter: fetchedProduct.blouseMeter || "",
        silkType: fetchedProduct.silkType || "",
        nSize: fetchedProduct.nSize || "",
        isPreBook: fetchedProduct.isPreBook || false
      });
    }
  }, [fetchedProduct]);

  const updateProductMutation = useMutation({
    mutationFn: async (data) => {
      const { data: response } = await api.put(`/products/${id}`, data);
      return response;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-products"] });
      queryClient.invalidateQueries({ queryKey: ["admin-product", id] });
      toast.success("Product updated successfully!");
      router.push("/admin/products");
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || "Failed to update product");
    }
  });

  const handleInputChange = (e) => {
    let { name, value } = e.target;
    
    
    let updatedProduct = { ...product, [name]: value };

    // Auto-calculate logic for single product
    if (name === "price" || name === "mrp") {
      const price = name === "price" ? Number(value) : Number(product.price);
      const mrp = name === "mrp" ? Number(value) : Number(product.mrp);
      if (mrp > 0 && price > 0) {
        updatedProduct.discount = Math.round(((mrp - price) / mrp) * 100);
      }
    } else if (name === "discount") {
      const discount = Number(value);
      const mrp = Number(product.mrp);
      if (mrp > 0 && discount >= 0) {
        updatedProduct.price = Math.round(mrp * (1 - discount / 100));
      }
    } else if (name === "slug") {
      setIsSlugManuallyEdited(true);
    } else if (name === "name") {
      if (!isSlugManuallyEdited) {
        updatedProduct.slug = value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');
      }
    }

    setProduct(updatedProduct);
  };

  const handleImageChange = (index, value) => {
    const newImages = [...product.images];
    newImages[index] = value;
    setProduct({ ...product, images: newImages });
  };

  const addImageField = () => {
    setProduct({ ...product, images: [...product.images, ""] });
  };

  const removeImageField = (index) => {
    const newImages = product.images.filter((_, i) => i !== index);
    setProduct({ ...product, images: newImages.length ? newImages : [""] });
  };

  const handleVideoChange = (index, value) => {
    const newVideos = [...product.videos];
    newVideos[index] = value;
    setProduct({ ...product, videos: newVideos });
  };

  const addVideoField = () => {
    setProduct({ ...product, videos: [...product.videos, ""] });
  };

  const removeVideoField = (index) => {
    const newVideos = product.videos.filter((_, i) => i !== index);
    setProduct({ ...product, videos: newVideos.length ? newVideos : [""] });
  };

  const handleVariantImageUpload = async (e, variantIndex) => {
    let file = e.target.files[0];
    if (!file) return;

    setUploading(true);
    const toastId = toast.loading("Uploading variant image...");

    if (file.type.startsWith('image/')) {
      try {
        const options = {
          maxSizeMB: 0.6,
          maxWidthOrHeight: 1600,
          useWebWorker: true,
          fileType: "image/webp",
          initialQuality: 0.82
        };
        const compressedFile = await imageCompression(file, options);
        file = compressedFile;
      } catch (error) {
        console.error("Image compression error:", error);
        toast.error("Warning: Could not compress image, uploading original.", { id: toastId });
      }
    }

    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch("/api/upload", {
          method: "POST",
          body: formData
      });
      const data = await res.json();
      
      if (res.ok) {
          const newVariants = [...product.variants];
          if (!newVariants[variantIndex].images) newVariants[variantIndex].images = [];
          newVariants[variantIndex].images.push(data.url);
          setProduct({ ...product, variants: newVariants });
          toast.success("Variant image uploaded!", { id: toastId });
      } else {
          toast.error("Failed to upload image", { id: toastId });
      }
    } catch (error) {
      toast.error("Failed to upload image", { id: toastId });
    } finally {
      setUploading(false);
    }
  };

  const removeVariantImage = (variantIndex, imageIndex) => {
    const newVariants = [...product.variants];
    newVariants[variantIndex].images = newVariants[variantIndex].images.filter((_, i) => i !== imageIndex);
    setProduct({ ...product, variants: newVariants });
  };

  const handleVariantVideoUpload = async (e, variantIndex) => {
    let file = e.target.files[0];
    if (!file) return;

    setVideoUploading(true);
    const toastId = toast.loading("Uploading variant video...");

    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch("/api/upload", {
          method: "POST",
          body: formData
      });
      const data = await res.json();
      
      if (res.ok) {
          const newVariants = [...product.variants];
          if (!newVariants[variantIndex].videos) newVariants[variantIndex].videos = [];
          newVariants[variantIndex].videos.push(data.url);
          setProduct({ ...product, variants: newVariants });
          toast.success("Variant video uploaded!", { id: toastId });
      } else {
          toast.error("Failed to upload video", { id: toastId });
      }
    } catch (error) {
      toast.error("Failed to upload video", { id: toastId });
    } finally {
      setVideoUploading(false);
    }
  };

  const removeVariantVideo = (variantIndex, videoIndex) => {
    const newVariants = [...product.variants];
    newVariants[variantIndex].videos = newVariants[variantIndex].videos.filter((_, i) => i !== videoIndex);
    setProduct({ ...product, variants: newVariants });
  };

  const addVariant = () => {
    if (!newVariant.color && !newVariant.size && !newVariant.length && !newVariant.age && !newVariant.nSize) {
      return toast.error("Please provide at least one variant option (Color, Size, N-Size, Length, or Age)");
    }
    if (!newVariant.price) {
      return toast.error("Please provide variant price");
    }
    setProduct({ 
      ...product, 
      variants: [...product.variants, { 
        ...newVariant, 
        stock: Number(newVariant.stock) || 0,
        price: Number(newVariant.price) || 0,
        mrp: Number(newVariant.mrp) || undefined,
        discount: Number(newVariant.discount) || undefined,
        images: newVariant.images || [],
        videos: newVariant.videos || []
      }] 
    });
    setNewVariant({ 
      color: "", size: "", length: "", age: "", nSize: "", 
      withBlouse: "", blouseMeter: "", silkType: "", 
      price: "", mrp: "", discount: "", stock: "", 
      isPreBook: false,
      images: [], videos: [] 
    });
  };

  const removeVariant = (index) => {
    const newVariants = product.variants.filter((_, i) => i !== index);
    setProduct({ ...product, variants: newVariants });
  };

  const duplicateVariant = (index) => {
    const variantToCopy = product.variants[index];
    setProduct({ 
      ...product, 
      variants: [...product.variants, { ...variantToCopy }] 
    });
    toast.success("Variant duplicated!");
  };

  const handleVariantChange = (index, field, value) => {
    const newVariants = [...product.variants];
    
    
    const updatedVariant = {
      ...newVariants[index],
      [field]: field === 'stock' || field === 'price' || field === 'mrp' || field === 'discount' ? Number(value) : value
    };

    // Auto-calculate for variant list
    if (field === "price" || field === "mrp") {
      const price = field === "price" ? Number(value) : Number(updatedVariant.price);
      const mrp = field === "mrp" ? Number(value) : Number(updatedVariant.mrp);
      if (mrp > 0 && price > 0) {
        updatedVariant.discount = Math.round(((mrp - price) / mrp) * 100);
      }
    } else if (field === "discount") {
      const discount = Number(value);
      const mrp = Number(updatedVariant.mrp);
      if (mrp > 0 && discount >= 0) {
        updatedVariant.price = Math.round(mrp * (1 - discount / 100));
      }
    }

    newVariants[index] = updatedVariant;
    setProduct({ ...product, variants: newVariants });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (product.hasVariants && product.variants.length === 0) {
      return toast.error("Please add at least one variant");
    }
    // Calculate total stock from variants
    const totalStock = product.hasVariants 
        ? product.variants.reduce((acc, v) => acc + (Number(v.stock) || 0), 0)
        : (Number(product.stock) || 0);
    
    const formattedProduct = {
      ...product,
      isPreBook: !!product.isPreBook,
      price: Number(product.price) || 0,
      mrp: Number(product.mrp) || undefined,
      discount: Number(product.discount) || undefined,
      stock: totalStock,
      variants: (product.variants || []).map(v => ({
        ...v,
        isPreBook: !!product.isPreBook || !!v.isPreBook,
        price: Number(v.price) || 0,
        mrp: Number(v.mrp) || undefined,
        discount: Number(v.discount) || undefined,
        stock: Number(v.stock) || 0
      }))
    };

    updateProductMutation.mutate(formattedProduct);
  };

  const [uploading, setUploading] = useState(false);
  const [videoUploading, setVideoUploading] = useState(false);

  const handleFileUpload = async (e, index, type = 'image') => {
    let file = e.target.files[0];
    if (!file) return;

    if (type === 'video') setVideoUploading(true);
    else {
      setUploading(true);
      // Compress image before upload
      if (file.type.startsWith('image/')) {
        try {
          const options = {
            maxSizeMB: 0.6, // Max 600KB WebP
            maxWidthOrHeight: 1600,
            useWebWorker: true,
            fileType: "image/webp",
            initialQuality: 0.82
          };
          const compressedFile = await imageCompression(file, options);
          file = compressedFile;
        } catch (error) {
          console.error("Image compression error:", error);
          toast.error("Warning: Could not compress image, uploading original.");
        }
      }
    }

    const formData = new FormData();
    formData.append("file", file);
    
    try {
      const res = await fetch("/api/upload", {
          method: "POST",
          body: formData
      });
      const data = await res.json();
      
      if (res.ok) {
          if (type === 'video') {
              handleVideoChange(index, data.url);
              toast.success("Video uploaded!");
          } else {
              handleImageChange(index, data.url);
              toast.success("Image uploaded!");
          }
      } else {
          toast.error(`Failed to upload ${type}`);
      }
    } catch (error) {
      toast.error(`Failed to upload ${type}`);
    } finally {
      if (type === 'video') setVideoUploading(false);
      else setUploading(false);
    }
  };

  if (isLoading) return <SectionLoader className="min-h-[60vh]" />;

  return (
    <div className="max-w-4xl mx-auto pb-20">
      <div className="flex items-center justify-between mb-12">
        <Link 
          href="/admin/products"
          className="flex items-center gap-2 text-gray-500 hover:text-primary font-bold transition-colors"
        >
          <FiArrowLeft /> Back to products
        </Link>
        <button 
          onClick={handleSubmit}
          disabled={updateProductMutation.isPending}
          className="bg-primary hover:bg-secondary text-white px-8 py-4 rounded-2xl font-bold flex items-center gap-2 transition-all shadow-lg shadow-primary/20 active:scale-95 disabled:opacity-50"
        >
          <FiSave /> {updateProductMutation.isPending ? "Updating..." : "Update Product"}
        </button>
      </div>

      <div className="grid grid-cols-1 gap-8">
        {/* Basic Information */}
        <section className="bg-white rounded-[2.5rem] p-10 shadow-xl shadow-black/5 border border-gray-100">
          <h2 className="text-2xl font-display font-bold mb-8 flex items-center gap-3">
            <FiType className="text-primary" /> Basic Information
          </h2>
          <div className="space-y-6">
            <div className="space-y-2">
              <label className="text-sm font-bold text-gray-400 uppercase tracking-widest">Product Name</label>
              <input 
                type="text" 
                name="name"
                value={product.name}
                onChange={handleInputChange}
                placeholder="e.g. Essential Oversized Tee"
                className="w-full bg-surface border border-gray-100 focus:border-primary focus:ring-4 focus:ring-primary/10 px-6 py-4 rounded-2xl outline-none transition-all"
                required
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-bold text-gray-400 uppercase tracking-widest">Slug (URL)</label>
              <input 
                type="text" 
                name="slug"
                value={product.slug}
                onChange={handleInputChange}
                placeholder="e.g. essential-oversized-tee"
                className="w-full bg-surface border border-gray-100 focus:border-primary focus:ring-4 focus:ring-primary/10 px-6 py-4 rounded-2xl outline-none transition-all font-mono text-sm"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-bold text-gray-400 uppercase tracking-widest">SKU</label>
              <input 
                type="text" 
                name="sku"
                value={product.sku}
                onChange={handleInputChange}
                placeholder="e.g. TEE-BLK-XL"
                className="w-full bg-surface border border-gray-100 focus:border-primary focus:ring-4 focus:ring-primary/10 px-6 py-4 rounded-2xl outline-none transition-all font-mono text-sm"
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
               <div className="space-y-2">
                  <label className="text-sm font-bold text-gray-400 uppercase tracking-widest">Category</label>
                  {categories ? (
                    <CategorySelector 
                        categories={categories}
                        value={product.category}
                        onChange={(val) => setProduct({...product, category: val})}
                    />
                  ) : (
                    <div className="py-3 flex items-center justify-center" aria-label="Loading">
                      <span className="w-5 h-5 rounded-full border-2 border-primary/20 border-t-primary animate-spin" />
                    </div>
                  )}
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-gray-400 uppercase tracking-widest">Selling Price ({mounted ? getCurrencySymbol() : "..."})</label>
                  <input 
                    type="number" 
                    name="price"
                    value={product.price}
                    onChange={handleInputChange}
                    placeholder="0.00"
                    className="w-full bg-surface border border-gray-100 focus:border-primary focus:ring-4 focus:ring-primary/10 px-6 py-4 rounded-2xl outline-none transition-all"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-gray-400 uppercase tracking-widest">Base Price / MRP ({mounted ? getCurrencySymbol() : "..."})</label>
                  <input 
                    type="number" 
                    name="mrp"
                    value={product.mrp}
                    onChange={handleInputChange}
                    placeholder="0.00"
                    className="w-full bg-surface border border-gray-100 focus:border-primary focus:ring-4 focus:ring-primary/10 px-6 py-4 rounded-2xl outline-none transition-all"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-gray-400 uppercase tracking-widest">Discount (%)</label>
                  <input 
                    type="number" 
                    name="discount"
                    value={product.discount}
                    onChange={handleInputChange}
                    placeholder="e.g. 10"
                    className="w-full bg-surface border border-gray-100 focus:border-primary focus:ring-4 focus:ring-primary/10 px-6 py-4 rounded-2xl outline-none transition-all"
                  />
                </div>
            </div>

            {/* Product Type Toggle */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 bg-gray-50 rounded-2xl border border-gray-100">
               <div>
                 <p className="font-bold text-gray-900">Product Type</p>
                 <p className="text-xs text-gray-500 mt-1">Does this product come in multiple variations like size or color?</p>
               </div>
               <div className="flex bg-white rounded-xl p-1 border border-gray-200">
                 <button 
                   type="button" 
                   onClick={() => setProduct({...product, hasVariants: false})}
                   className={`px-6 py-2 rounded-lg text-sm font-bold transition-all ${!product.hasVariants ? 'bg-primary text-white shadow-md shadow-primary/20' : 'text-gray-500 hover:bg-gray-50'}`}
                 >
                   Single Product
                 </button>
                 <button 
                   type="button"
                   onClick={() => setProduct({...product, hasVariants: true})}
                   className={`px-6 py-2 rounded-lg text-sm font-bold transition-all ${product.hasVariants ? 'bg-primary text-white shadow-md shadow-primary/20' : 'text-gray-500 hover:bg-gray-50'}`}
                 >
                   Variant Product
                 </button>
               </div>
            </div>

            {/* Single Product Stock */}
            {!product.hasVariants && (
              <div className="space-y-6 bg-gray-50/50 p-6 rounded-3xl border border-gray-100">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-gray-400 uppercase tracking-widest">Available Stock</label>
                    <input 
                      type="number" 
                      name="stock"
                      value={product.stock}
                      onChange={handleInputChange}
                      placeholder="0"
                      className="w-full bg-white border border-gray-100 focus:border-primary focus:ring-4 focus:ring-primary/10 px-6 py-4 rounded-2xl outline-none transition-all"
                      required={!product.hasVariants}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-gray-400 uppercase tracking-widest">Color</label>
                    <ColorSelect 
                      value={product.color}
                      onChange={(val) => setProduct({...product, color: val})}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-gray-400 uppercase tracking-widest">N-Size (Numerical)</label>
                    <input 
                      type="text" 
                      name="nSize"
                      value={product.nSize}
                      onChange={handleInputChange}
                      placeholder="e.g. 38, 40, 42"
                      className="w-full bg-white border border-gray-100 focus:border-primary focus:ring-4 focus:ring-primary/10 px-6 py-4 rounded-2xl outline-none transition-all"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-gray-400 uppercase tracking-widest">Size</label>
                    <select
                      name="size"
                      value={product.size}
                      onChange={handleInputChange}
                      className="w-full bg-white border border-gray-100 focus:border-primary focus:ring-4 focus:ring-primary/10 px-6 py-4 rounded-2xl outline-none transition-all appearance-none"
                    >
                      <option value="">Select Size...</option>
                      {SIZE_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>{opt}</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-gray-400 uppercase tracking-widest">Length</label>
                    <select
                      name="length"
                      value={product.length}
                      onChange={handleInputChange}
                      className="w-full bg-white border border-gray-100 focus:border-primary focus:ring-4 focus:ring-primary/10 px-6 py-4 rounded-2xl outline-none transition-all appearance-none"
                    >
                      <option value="">Select Length...</option>
                      {LENGTH_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>{opt}</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-gray-400 uppercase tracking-widest">Age Group</label>
                    <select
                      name="age"
                      value={product.age}
                      onChange={handleInputChange}
                      className="w-full bg-white border border-gray-100 focus:border-primary focus:ring-4 focus:ring-primary/10 px-6 py-4 rounded-2xl outline-none transition-all appearance-none"
                    >
                      <option value="">Select Age Group...</option>
                      {AGE_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>{opt}</option>
                      ))}
                    </select>
                  </div>
                  {isSaree && (
                    <>
                      <div className="space-y-2">
                        <label className="text-sm font-bold text-gray-400 uppercase tracking-widest">Blouse</label>
                        <select
                          name="withBlouse"
                          value={product.withBlouse}
                          onChange={handleInputChange}
                          className="w-full bg-white border border-gray-100 focus:border-primary focus:ring-4 focus:ring-primary/10 px-6 py-4 rounded-2xl outline-none transition-all appearance-none"
                        >
                          <option value="">Select Option...</option>
                          {BLOUSE_OPTIONS.map((opt) => (
                            <option key={opt} value={opt}>{opt}</option>
                          ))}
                        </select>
                      </div>
                      <div className="space-y-2">
                        <label className="text-sm font-bold text-gray-400 uppercase tracking-widest">Blouse Meter</label>
                        <select
                          name="blouseMeter"
                          value={product.blouseMeter}
                          onChange={handleInputChange}
                          className="w-full bg-white border border-gray-100 focus:border-primary focus:ring-4 focus:ring-primary/10 px-6 py-4 rounded-2xl outline-none transition-all appearance-none"
                        >
                          <option value="">Select Meter...</option>
                          {BLOUSE_METER_OPTIONS.map((opt) => (
                            <option key={opt} value={opt}>{opt}</option>
                          ))}
                        </select>
                      </div>
                      <div className="space-y-2">
                        <label className="text-sm font-bold text-gray-400 uppercase tracking-widest">Silk Type</label>
                        <select
                          name="silkType"
                          value={product.silkType}
                          onChange={handleInputChange}
                          className="w-full bg-white border border-gray-100 focus:border-primary focus:ring-4 focus:ring-primary/10 px-6 py-4 rounded-2xl outline-none transition-all appearance-none"
                        >
                          <option value="">Select Silk Type...</option>
                          {SILK_TYPE_OPTIONS.map((opt) => (
                            <option key={opt} value={opt}>{opt}</option>
                          ))}
                        </select>
                      </div>
                    </>
                  )}
                </div>
              </div>
            )}
            
            <div className="space-y-2">
              <label className="text-sm font-bold text-gray-400 uppercase tracking-widest">Description</label>
              <RichTextEditor 
                value={product.description}
                onChange={(value) => setProduct({...product, description: value})}
                placeholder="Describe the product features, fit and material..."
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-bold text-gray-400 uppercase tracking-widest">Manufacturer Info</label>
              <RichTextEditor 
                value={product.manufacturerInfo || ""}
                onChange={(value) => setProduct({...product, manufacturerInfo: value})}
                placeholder="Details about manufacturer, care instructions, etc..."
              />
            </div>
          </div>
        </section>

        {/* Media */}
        <section className="bg-white rounded-[2.5rem] p-10 shadow-xl shadow-black/5 border border-gray-100">
          <div className="flex justify-between items-center mb-8">
            <h2 className="text-2xl font-display font-bold flex items-center gap-3">
              <FiImage className="text-primary" /> Product Media
            </h2>
            <div className="flex items-center gap-4">
              {uploading && <span className="text-xs text-primary animate-pulse">Uploading...</span>}
              <label className="cursor-pointer bg-white hover:bg-gray-50 text-primary px-4 py-2 rounded-xl text-sm font-bold transition-colors flex items-center gap-2 border border-primary/20 shadow-sm">
                <FiUpload /> Upload Image
                <input 
                    type="file" 
                    className="hidden" 
                    accept="image/*"
                    onChange={(e) => {
                        const firstEmptyIdx = product.images.findIndex(img => !img || !img.trim());
                        const targetIdx = firstEmptyIdx !== -1 ? firstEmptyIdx : product.images.length;
                        handleFileUpload(e, targetIdx, 'image');
                    }}
                    disabled={uploading}
                />
              </label>
            </div>
          </div>
          <div className="flex flex-wrap gap-4">
            {product.images.map((img, idx) => {
              if (!img || img.trim() === "") return null;
              return (
              <div key={idx} className="relative w-24 h-24 rounded-2xl overflow-hidden border border-gray-200 flex-shrink-0 group/img bg-gray-50">
                <Image src={img.trim()} alt="" fill className="object-cover" />
                <button
                  type="button"
                  onClick={() => removeImageField(idx)}
                  className="absolute inset-0 bg-black/50 text-white flex items-center justify-center opacity-0 group-hover/img:opacity-100 transition-opacity"
                >
                  <FiTrash2 size={20} />
                </button>
              </div>
            )})}
            {product.images.every(img => !img || img.trim() === "") && (
              <div className="w-24 h-24 rounded-2xl border-2 border-dashed border-gray-200 flex items-center justify-center text-gray-400 bg-gray-50/50">
                <FiImage size={28} />
              </div>
            )}
          </div>
          <p className="text-xs text-gray-400 mt-6">Upload product images showing different angles and details.</p>
        </section>

        {/* Videos */}
        <section className="bg-white rounded-[2.5rem] p-10 shadow-xl shadow-black/5 border border-gray-100">
          <div className="flex justify-between items-center mb-8">
            <h2 className="text-2xl font-display font-bold flex items-center gap-3">
              <FiPlayCircle className="text-primary" /> Product Videos
            </h2>
            <div className="flex items-center gap-4">
              {videoUploading && <span className="text-xs text-primary animate-pulse">Uploading...</span>}
              <label className="cursor-pointer bg-white hover:bg-gray-50 text-primary px-4 py-2 rounded-xl text-sm font-bold transition-colors flex items-center gap-2 border border-primary/20 shadow-sm">
                <FiUpload /> Upload Video
                <input 
                    type="file" 
                    className="hidden" 
                    accept="video/*"
                    onChange={(e) => {
                        const firstEmptyIdx = product.videos.findIndex(vid => !vid || !vid.trim());
                        const targetIdx = firstEmptyIdx !== -1 ? firstEmptyIdx : product.videos.length;
                        handleFileUpload(e, targetIdx, 'video');
                    }}
                    disabled={videoUploading}
                />
              </label>
            </div>
          </div>
          <div className="flex flex-wrap gap-4">
            {product.videos.map((vid, idx) => {
              if (!vid || vid.trim() === "") return null;
              return (
              <div key={idx} className="relative w-40 h-24 rounded-2xl overflow-hidden border border-gray-200 flex-shrink-0 group/img bg-black">
                <video src={vid.trim()} className="w-full h-full object-cover opacity-80" />
                <FiPlayCircle className="absolute inset-0 m-auto text-white/50 text-3xl pointer-events-none" />
                <button
                  type="button"
                  onClick={() => removeVideoField(idx)}
                  className="absolute inset-0 bg-black/50 text-white flex items-center justify-center opacity-0 group-hover/img:opacity-100 transition-opacity"
                >
                  <FiTrash2 size={20} />
                </button>
              </div>
            )})}
            {product.videos.every(vid => !vid || vid.trim() === "") && (
              <div className="w-40 h-24 rounded-2xl border-2 border-dashed border-gray-200 flex items-center justify-center text-gray-400 bg-gray-50/50">
                <FiPlayCircle size={28} />
              </div>
            )}
          </div>
          <p className="text-xs text-gray-400 mt-6">Upload videos (mp4, webm, etc) showing the product in motion.</p>
        </section>

        {/* SEO & Visibility */}
        <section className="bg-white rounded-[2.5rem] p-10 shadow-xl shadow-black/5 border border-gray-100">
          <h2 className="text-2xl font-display font-bold mb-8 flex items-center gap-3">
            <FiGlobe className="text-primary" /> SEO & Visibility
          </h2>
          <div className="space-y-6 bg-surface p-6 rounded-3xl border border-gray-100">
            <div className="space-y-2">
              <label className="text-sm font-bold text-gray-400 uppercase tracking-widest">Meta Title</label>
              <input 
                type="text" 
                name="metaTitle"
                value={product.metaTitle}
                onChange={handleInputChange}
                placeholder="Leave blank to use product name"
                className="w-full bg-white border border-gray-100 focus:border-primary focus:ring-4 focus:ring-primary/10 px-6 py-4 rounded-2xl outline-none transition-all"
              />
              <p className="text-xs text-gray-400">Search engines will use this title. Max 60 characters recommended.</p>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-bold text-gray-400 uppercase tracking-widest">Meta Description</label>
              <textarea 
                name="metaDescription"
                value={product.metaDescription}
                onChange={handleInputChange}
                placeholder="Briefly describe the product for search engine results..."
                rows={3}
                className="w-full bg-white border border-gray-100 focus:border-primary focus:ring-4 focus:ring-primary/10 px-6 py-4 rounded-2xl outline-none transition-all resize-none"
              />
              <p className="text-xs text-gray-400">Search engines will use this description. Expected between 150-160 characters.</p>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-bold text-gray-400 uppercase tracking-widest">Meta Keywords</label>
              <input 
                type="text" 
                name="metaKeywords"
                value={product.metaKeywords}
                onChange={handleInputChange}
                placeholder="e.g. t-shirt, cotton, black, oversized"
                className="w-full bg-white border border-gray-100 focus:border-primary focus:ring-4 focus:ring-primary/10 px-6 py-4 rounded-2xl outline-none transition-all"
              />
              <p className="text-xs text-gray-400">Comma-separated tags for better indexing.</p>
            </div>
          </div>
        </section>

        {/* Variants */}
        {product.hasVariants && (
        <section className="bg-white rounded-[2.5rem] p-10 shadow-xl shadow-black/5 border border-gray-100">
          <h2 className="text-2xl font-display font-bold mb-8 flex items-center gap-3">
            <FiGrid className="text-primary" /> Variants & Inventory
          </h2>
          
          {/* New Variant Form */}
          <div className="bg-surface rounded-3xl p-6 mb-8 border border-gray-100 flex flex-col gap-4">
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
              <div className="space-y-2">
                <label className="text-[10px] font-bold text-gray-400 uppercase">Color</label>
                <ColorSelect 
                  value={newVariant.color}
                  onChange={(val) => setNewVariant({...newVariant, color: val})}
                  placeholder="Select Color"
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-bold text-gray-400 uppercase">Size</label>
                <select
                  value={newVariant.size || ""}
                  onChange={(e) => setNewVariant({...newVariant, size: e.target.value})}
                  className="w-full bg-white border border-gray-100 px-4 py-3 rounded-xl outline-none text-sm focus:border-primary transition-colors appearance-none"
                >
                  <option value="">Select Size...</option>
                  {SIZE_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-bold text-gray-400 uppercase">Length</label>
                <select
                  value={newVariant.length || ""}
                  onChange={(e) => setNewVariant({...newVariant, length: e.target.value})}
                  className="w-full bg-white border border-gray-100 px-4 py-3 rounded-xl outline-none text-sm focus:border-primary transition-colors appearance-none"
                >
                  <option value="">Select Length...</option>
                  {LENGTH_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-bold text-gray-400 uppercase">Age</label>
                <select
                  value={newVariant.age || ""}
                  onChange={(e) => setNewVariant({...newVariant, age: e.target.value})}
                  className="w-full bg-white border border-gray-100 px-4 py-3 rounded-xl outline-none text-sm focus:border-primary transition-colors appearance-none"
                >
                  <option value="">Select Age Group...</option>
                  {AGE_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-bold text-gray-400 uppercase">N-Size</label>
                <input 
                  type="text" 
                  value={newVariant.nSize}
                  onChange={(e) => setNewVariant({...newVariant, nSize: e.target.value})}
                  placeholder="e.g. 38"
                  className="w-full bg-white border border-gray-100 px-4 py-3 rounded-xl outline-none text-sm focus:border-primary transition-colors"
                />
              </div>
              {isSaree && (
                <>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-gray-400 uppercase">Blouse</label>
                    <select
                      value={newVariant.withBlouse || ""}
                      onChange={(e) => setNewVariant({...newVariant, withBlouse: e.target.value})}
                      className="w-full bg-white border border-gray-100 px-4 py-3 rounded-xl outline-none text-sm focus:border-primary transition-colors appearance-none"
                    >
                      <option value="">Select...</option>
                      {BLOUSE_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>{opt}</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-gray-400 uppercase">Blouse Meter</label>
                    <select
                      value={newVariant.blouseMeter || ""}
                      onChange={(e) => setNewVariant({...newVariant, blouseMeter: e.target.value})}
                      className="w-full bg-white border border-gray-100 px-4 py-3 rounded-xl outline-none text-sm focus:border-primary transition-colors appearance-none"
                    >
                      <option value="">Select...</option>
                      {BLOUSE_METER_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>{opt}</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-gray-400 uppercase">Silk Type</label>
                    <select
                      value={newVariant.silkType || ""}
                      onChange={(e) => setNewVariant({...newVariant, silkType: e.target.value})}
                      className="w-full bg-white border border-gray-100 px-4 py-3 rounded-xl outline-none text-sm focus:border-primary transition-colors appearance-none"
                    >
                      <option value="">Select...</option>
                      {SILK_TYPE_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>{opt}</option>
                      ))}
                    </select>
                  </div>
                </>
              )}
            </div>
            
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-4 items-end">
              <div className="space-y-2">
                <label className="text-[10px] font-bold text-gray-400 uppercase">Selling Price</label>
                <input 
                  type="number" 
                  value={newVariant.price}
                  onChange={(e) => {
                    const price = Number(e.target.value);
                    const mrp = Number(newVariant.mrp);
                    let discount = newVariant.discount;
                    if (mrp > 0 && price > 0) {
                      discount = Math.round(((mrp - price) / mrp) * 100);
                    }
                    setNewVariant({...newVariant, price: e.target.value, discount});
                  }}
                  placeholder="29"
                  className="w-full bg-white border border-gray-100 px-4 py-3 rounded-xl outline-none text-sm focus:border-primary transition-colors"
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-bold text-gray-400 uppercase">MRP / Base Price</label>
                <input 
                  type="number" 
                  value={newVariant.mrp}
                  onChange={(e) => {
                    const mrp = Number(e.target.value);
                    const price = Number(newVariant.price);
                    let discount = newVariant.discount;
                    if (mrp > 0 && price > 0) {
                      discount = Math.round(((mrp - price) / mrp) * 100);
                    }
                    setNewVariant({...newVariant, mrp: e.target.value, discount});
                  }}
                  placeholder="39"
                  className="w-full bg-white border border-gray-100 px-4 py-3 rounded-xl outline-none text-sm focus:border-primary transition-colors"
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-bold text-gray-400 uppercase">Discount (%)</label>
                <input 
                  type="number" 
                  value={newVariant.discount || ""}
                  onChange={(e) => {
                    const discount = Number(e.target.value);
                    const mrp = Number(newVariant.mrp);
                    let price = newVariant.price;
                    if (mrp > 0 && discount >= 0) {
                      price = Math.round(mrp * (1 - discount / 100));
                    }
                    setNewVariant({...newVariant, discount: e.target.value, price});
                  }}
                  placeholder="0"
                  className="w-full bg-white border border-gray-100 px-4 py-3 rounded-xl outline-none text-sm focus:border-primary transition-colors"
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-bold text-gray-400 uppercase">Stock</label>
                <input 
                  type="number" 
                  value={newVariant.stock}
                  onChange={(e) => setNewVariant({...newVariant, stock: e.target.value})}
                  placeholder="50"
                  className="w-full bg-white border border-gray-100 px-4 py-3 rounded-xl outline-none text-sm focus:border-primary transition-colors"
                />
              </div>
              <div className="col-span-2 sm:col-span-1 bg-primary/5 p-3 rounded-xl border border-primary/10 flex items-center justify-between gap-3 h-[46px] mb-[2px]">
                <span className="text-[10px] font-bold text-primary uppercase tracking-wider">Pre-book</span>
                <button 
                  type="button" 
                  onClick={() => setNewVariant({...newVariant, isPreBook: !newVariant.isPreBook})}
                  className={`w-10 h-5 rounded-full transition-all relative flex-shrink-0 ${newVariant.isPreBook ? 'bg-primary' : 'bg-gray-200'}`}
                >
                  <div className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-all ${newVariant.isPreBook ? 'left-5.5' : 'left-0.5'}`} />
                </button>
              </div>
            </div>
            <div className="flex justify-start md:mt-2">
              <button 
                type="button" 
                onClick={addVariant}
                className="bg-gray-900 text-white px-6 py-3 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-black transition-all"
              >
                <FiPlus /> Add Variant
              </button>
            </div>
          </div>

          {/* Variants Table */}
          <div className="space-y-4">
            {product.variants.map((v, i) => (
              <div key={i} className="flex flex-col p-6 bg-surface rounded-[2rem] border border-gray-100 group gap-6 shadow-sm hover:shadow-md transition-shadow">
                {/* Header */}
                <div className="flex items-center justify-between pb-4 border-b border-gray-100">
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">Variant #{i + 1}</span>
                    {v.color && (
                      <span className="px-2.5 py-1 bg-primary/5 rounded-lg text-xs font-bold text-primary">
                        {v.color}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <button 
                      type="button"
                      onClick={() => duplicateVariant(i)}
                      title="Duplicate Variant"
                      className="p-2 text-gray-400 hover:text-primary bg-white rounded-xl border border-gray-200 hover:border-primary/10 transition-colors"
                    >
                      <FiCopy size={16} />
                    </button>
                    <button 
                      type="button"
                      onClick={() => removeVariant(i)}
                      title="Remove Variant"
                      className="p-2 text-gray-400 hover:text-red-500 bg-white rounded-xl border border-gray-200 hover:border-red-100 transition-colors"
                    >
                      <FiTrash2 size={16} />
                    </button>
                  </div>
                </div>

                {/* Attributes Grid */}
                <div>
                  <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">Attributes</p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                    <div className="space-y-1">
                      <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Color</span>
                      <ColorSelect 
                        value={v.color}
                        onChange={(val) => handleVariantChange(i, 'color', val)}
                        isInline={true}
                        className="w-full justify-between"
                      />
                    </div>
                    <div className="space-y-1">
                      <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Size</span>
                      <select 
                        value={v.size || ""} 
                        onChange={(e) => handleVariantChange(i, 'size', e.target.value)} 
                        className="w-full bg-white border border-gray-100 px-3 py-2 rounded-xl text-sm font-bold text-gray-700 outline-none focus:border-primary transition-colors appearance-none"
                      >
                        <option value="">-</option>
                        {SIZE_OPTIONS.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                      </select>
                    </div>
                    <div className="space-y-1">
                      <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">N-Size</span>
                      <input 
                        type="text" 
                        value={v.nSize || ""} 
                        onChange={(e) => handleVariantChange(i, 'nSize', e.target.value)} 
                        className="w-full bg-white border border-gray-100 px-3 py-2 rounded-xl text-sm font-bold text-gray-700 outline-none focus:border-primary transition-colors"
                        placeholder="e.g. 38"
                      />
                    </div>
                    <div className="space-y-1">
                      <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Length</span>
                      <select 
                        value={v.length || ""} 
                        onChange={(e) => handleVariantChange(i, 'length', e.target.value)} 
                        className="w-full bg-white border border-gray-100 px-3 py-2 rounded-xl text-sm font-bold text-gray-700 outline-none focus:border-primary transition-colors appearance-none"
                      >
                        <option value="">-</option>
                        {LENGTH_OPTIONS.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                      </select>
                    </div>
                    <div className="space-y-1">
                      <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Age Group</span>
                      <select 
                        value={v.age || ""} 
                        onChange={(e) => handleVariantChange(i, 'age', e.target.value)} 
                        className="w-full bg-white border border-gray-100 px-3 py-2 rounded-xl text-sm font-bold text-gray-700 outline-none focus:border-primary transition-colors appearance-none"
                      >
                        <option value="">-</option>
                        {AGE_OPTIONS.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                      </select>
                    </div>
                    
                    {isSaree && (
                      <>
                        <div className="space-y-1">
                          <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Blouse</span>
                          <select 
                            value={v.withBlouse || ""} 
                            onChange={(e) => handleVariantChange(i, 'withBlouse', e.target.value)} 
                            className="w-full bg-white border border-gray-100 px-3 py-2 rounded-xl text-sm font-bold text-gray-700 outline-none focus:border-primary transition-colors appearance-none"
                          >
                            <option value="">-</option>
                            {BLOUSE_OPTIONS.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                          </select>
                        </div>
                        <div className="space-y-1">
                          <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Blouse Mt</span>
                          <select 
                            value={v.blouseMeter || ""} 
                            onChange={(e) => handleVariantChange(i, 'blouseMeter', e.target.value)} 
                            className="w-full bg-white border border-gray-100 px-3 py-2 rounded-xl text-sm font-bold text-gray-700 outline-none focus:border-primary transition-colors appearance-none"
                          >
                            <option value="">-</option>
                            {BLOUSE_METER_OPTIONS.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                          </select>
                        </div>
                        <div className="space-y-1">
                          <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Silk Type</span>
                          <select 
                            value={v.silkType || ""} 
                            onChange={(e) => handleVariantChange(i, 'silkType', e.target.value)} 
                            className="w-full bg-white border border-gray-100 px-3 py-2 rounded-xl text-sm font-bold text-gray-700 outline-none focus:border-primary transition-colors appearance-none"
                          >
                            <option value="">-</option>
                            {SILK_TYPE_OPTIONS.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                          </select>
                        </div>
                      </>
                    )}
                  </div>
                </div>

                {/* Inventory & Pricing Grid */}
                <div className="pt-4 border-t border-gray-100">
                  <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">Inventory & Pricing</p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-4 items-end">
                    <div className="space-y-1">
                      <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Price</span>
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm font-bold">{mounted ? getCurrencySymbol() : ""}</span>
                        <input 
                          type="number" 
                          value={v.price} 
                          onChange={(e) => handleVariantChange(i, 'price', e.target.value)}
                          className="w-full bg-white border border-gray-100 pl-8 pr-3 py-2 rounded-xl text-sm font-bold text-gray-900 outline-none focus:border-primary transition-colors"
                          placeholder="0.00"
                        />
                      </div>
                    </div>
                    <div className="space-y-1">
                      <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">MRP</span>
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm font-bold">{mounted ? getCurrencySymbol() : ""}</span>
                        <input 
                          type="number" 
                          value={v.mrp || ""} 
                          onChange={(e) => handleVariantChange(i, 'mrp', e.target.value)}
                          className="w-full bg-white border border-gray-100 pl-8 pr-3 py-2 rounded-xl text-sm font-bold text-gray-900 outline-none focus:border-primary transition-colors"
                          placeholder="0.00"
                        />
                      </div>
                    </div>
                    <div className="space-y-1">
                      <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Disc %</span>
                      <input 
                        type="number" 
                        value={v.discount || ""} 
                        onChange={(e) => handleVariantChange(i, 'discount', e.target.value)}
                        className="w-full bg-white border border-gray-100 px-3 py-2 rounded-xl text-sm font-bold text-gray-900 outline-none focus:border-primary transition-colors"
                        placeholder="0"
                      />
                    </div>
                    <div className="space-y-1">
                      <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Stock</span>
                      <input 
                        type="number" 
                        value={v.stock} 
                        onChange={(e) => handleVariantChange(i, 'stock', e.target.value)}
                        className="w-full bg-white border border-gray-100 px-3 py-2 rounded-xl text-sm font-bold text-gray-900 outline-none focus:border-primary transition-colors"
                        placeholder="0"
                      />
                    </div>
                    <div className="col-span-2 sm:col-span-1 bg-primary/5 p-3 rounded-2xl border border-primary/10 flex items-center justify-between gap-3 h-[42px]">
                      <span className="text-[10px] font-bold text-primary uppercase tracking-wider">Pre-book</span>
                      <button 
                        type="button" 
                        onClick={() => handleVariantChange(i, 'isPreBook', !v.isPreBook)}
                        className={`w-10 h-5 rounded-full transition-all relative flex-shrink-0 ${v.isPreBook ? 'bg-primary' : 'bg-gray-200'}`}
                      >
                        <div className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-all ${v.isPreBook ? 'left-5.5' : 'left-0.5'}`} />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Variant Images */}
                <div className="pt-4 border-t border-gray-100">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-sm font-bold text-gray-400 uppercase">Variant Images</span>
                    <label className="cursor-pointer bg-white hover:bg-gray-50 text-primary px-3 py-1.5 rounded-lg text-xs font-bold transition-colors flex items-center gap-1.5 border border-primary/20 shadow-sm">
                      <FiUpload /> Upload Image
                      <input 
                          type="file" 
                          className="hidden" 
                          accept="image/*"
                          onChange={(e) => handleVariantImageUpload(e, i)}
                          disabled={uploading}
                      />
                    </label>
                  </div>
                  <div className="flex gap-3 overflow-x-auto pb-2">
                    {v.images?.map((img, imgIdx) => (
                      <div key={imgIdx} className="relative w-16 h-16 rounded-lg overflow-hidden border border-gray-200 flex-shrink-0 group/img">
                        <Image src={img.trim()} alt="" fill className="object-cover" />
                        <button
                          onClick={() => removeVariantImage(i, imgIdx)}
                          className="absolute inset-0 bg-black/50 text-white flex items-center justify-center opacity-0 group-hover/img:opacity-100 transition-opacity"
                        >
                          <FiTrash2 size={14} />
                        </button>
                      </div>
                    ))}
                    {(!v.images || v.images.length === 0) && (
                      <div className="w-16 h-16 rounded-lg border-2 border-dashed border-gray-200 flex items-center justify-center text-gray-400 bg-gray-50/50">
                        <FiImage size={20} />
                      </div>
                    )}
                  </div>
                </div>

                {/* Variant Videos */}
                <div className="pt-4 border-t border-gray-100">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-sm font-bold text-gray-400 uppercase">Variant Videos</span>
                    <div className="flex items-center gap-2">
                      <label className="cursor-pointer bg-white hover:bg-gray-50 text-primary px-3 py-1.5 rounded-lg text-xs font-bold transition-colors flex items-center gap-1.5 border border-primary/20 shadow-sm">
                        <FiUpload /> Upload Video
                        <input 
                            type="file" 
                            className="hidden" 
                            accept="video/*"
                            onChange={(e) => handleVariantVideoUpload(e, i)}
                            disabled={videoUploading}
                        />
                      </label>
                      {videoUploading && <span className="text-xs text-primary animate-pulse">Uploading...</span>}
                    </div>
                  </div>
                  <div className="flex gap-3 overflow-x-auto pb-2">
                    {v.videos?.map((vid, vidIdx) => (
                      <div key={vidIdx} className="relative w-24 h-16 rounded-lg overflow-hidden border border-gray-200 flex-shrink-0 group/img bg-black">
                        <video src={vid} className="w-full h-full object-cover opacity-80" />
                        <button
                          onClick={() => removeVariantVideo(i, vidIdx)}
                          className="absolute inset-0 bg-black/50 text-white flex items-center justify-center opacity-0 group-hover/img:opacity-100 transition-opacity"
                        >
                          <FiTrash2 size={14} />
                        </button>
                      </div>
                    ))}
                    {(!v.videos || v.videos.length === 0) && (
                      <div className="w-24 h-16 rounded-lg border-2 border-dashed border-gray-200 flex items-center justify-center text-gray-400 bg-gray-50/50">
                        <FiPlayCircle size={20} />
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
            <div className="p-6 bg-primary/5 rounded-2xl border border-primary/10 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-bold text-gray-900">Enable Pre-book</p>
                  <p className="text-xs text-gray-500 mt-1">Allow customers to order even if stock is 0</p>
                </div>
                <button 
                  type="button" 
                  onClick={() => {
                    const newState = !product.isPreBook;
                    setProduct({
                      ...product, 
                      isPreBook: newState,
                      variants: (product.variants || []).map(v => ({...v, isPreBook: newState}))
                    });
                  }}
                  className={`w-12 h-6 rounded-full transition-all relative ${product.isPreBook ? 'bg-primary' : 'bg-gray-200'}`}
                >
                  <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${product.isPreBook ? 'left-7' : 'left-1'}`} />
                </button>
              </div>
            </div>
            {product.variants.length === 0 && (
              <p className="text-center py-10 text-gray-400 border-2 border-dashed border-gray-100 rounded-[2rem]">
                No variants added yet. Define color/size combinations.
              </p>
            )}
          </div>
        </section>
        )}
      </div>
    </div>
  );
}
