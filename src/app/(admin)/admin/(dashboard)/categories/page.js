"use client";

import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import {
  FiPlus,
  FiTrash2,
  FiEdit2,
  FiChevronRight,
  FiChevronDown,
  FiFolder,
  FiFolderPlus,
  FiImage,
  FiX,
} from "react-icons/fi";
import Image from "next/image";
import toast from "react-hot-toast";
import imageCompression from "browser-image-compression";
import ConfirmationModal from "@/components/ConfirmationModal";
import { SectionLoader } from "@/components/Loader";

// Recursive Category Item Component
const CategoryItem = ({ category, allCategories, level = 0, onDelete, onEdit, onAddChild }) => {
  const [isOpen, setIsOpen] = useState(false);

  const children = allCategories.filter(
    (c) => c.parent?._id === category._id || c.parent === category._id
  );
  const hasChildren = children.length > 0;

  return (
    <div className="select-none">
      <div
        className={`flex items-center gap-2.5 sm:gap-3.5 p-2.5 sm:p-3 rounded-2xl hover:bg-gray-50 transition-colors border border-transparent hover:border-gray-100 group ${
          level > 0 ? "ml-2 sm:ml-5" : ""
        }`}
      >
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          aria-label={isOpen ? "Collapse subcategories" : "Expand subcategories"}
          className={`p-1.5 rounded-lg hover:bg-gray-200/80 text-gray-400 transition-colors flex-shrink-0 ${
            !hasChildren ? "invisible pointer-events-none" : ""
          }`}
        >
          {isOpen ? <FiChevronDown size={15} /> : <FiChevronRight size={15} />}
        </button>

        <div className="w-10 h-10 rounded-xl bg-gray-50 border border-gray-200/70 flex items-center justify-center text-gray-400 overflow-hidden relative flex-shrink-0">
          {category.image ? (
            <Image
              src={category.image}
              alt={category.name}
              fill
              sizes="40px"
              className="object-cover"
            />
          ) : (
            <FiFolder size={18} />
          )}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <span
              className={`font-bold text-sm sm:text-base truncate max-w-[160px] sm:max-w-xs ${
                category.isActive === false ? "text-gray-400 line-through" : "text-gray-900"
              }`}
              title={category.name}
            >
              {category.name}
            </span>
            {category.slug && (
              <span className="text-[11px] text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full truncate max-w-[140px] sm:max-w-[200px]">
                /{category.slug}
              </span>
            )}
            {hasChildren && (
              <span className="text-[10px] font-bold text-primary bg-primary/10 px-2 py-0.5 rounded-full flex-shrink-0">
                {children.length} sub
              </span>
            )}
            {category.isActive === false && (
              <span className="text-[10px] bg-red-50 text-red-600 px-2 py-0.5 rounded-full font-bold uppercase tracking-wider border border-red-100 flex-shrink-0">
                Hidden
              </span>
            )}
          </div>
          {category.description && (
            <p className="text-xs text-gray-500 truncate mt-0.5">{category.description}</p>
          )}
        </div>

        {/* Always visible on mobile/tablet; hover-reveal on desktop */}
        <div className="flex items-center gap-0.5 sm:gap-1 flex-shrink-0 opacity-100 lg:opacity-0 lg:group-hover:opacity-100 lg:focus-within:opacity-100 transition-opacity">
          <button
            type="button"
            onClick={() => onAddChild(category)}
            className="p-2 text-gray-500 hover:text-primary hover:bg-primary/10 rounded-xl transition-colors"
            title="Add Subcategory"
            aria-label={`Add subcategory to ${category.name}`}
          >
            <FiFolderPlus size={16} />
          </button>
          <button
            type="button"
            onClick={() => onEdit(category)}
            className="p-2 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-colors"
            title="Edit"
            aria-label={`Edit ${category.name}`}
          >
            <FiEdit2 size={16} />
          </button>
          <button
            type="button"
            onClick={() => onDelete(category)}
            className="p-2 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-xl transition-colors"
            title="Delete"
            aria-label={`Delete ${category.name}`}
          >
            <FiTrash2 size={16} />
          </button>
        </div>
      </div>

      {isOpen && hasChildren && (
        <div className="border-l-2 border-gray-100 ml-4 sm:ml-6 my-1 pl-1.5 sm:pl-2.5 space-y-0.5">
          {children.map((child) => (
            <CategoryItem
              key={child._id}
              category={child}
              allCategories={allCategories}
              level={level + 1}
              onDelete={onDelete}
              onEdit={onEdit}
              onAddChild={onAddChild}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default function CategoriesPage() {
  const queryClient = useQueryClient();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [parentCategory, setParentCategory] = useState(null);

  const [formData, setFormData] = useState({
    name: "",
    slug: "",
    sku: "",
    description: "",
    image: "",
    isActive: true,
  });
  const [isSlugManuallyEdited, setIsSlugManuallyEdited] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [categoryToDelete, setCategoryToDelete] = useState(null);

  // Lock background body scroll while modal is open
  useEffect(() => {
    if (!isModalOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isModalOpen]);

  // Fetch Categories (uncached for admin)
  const { data: categories, isLoading } = useQuery({
    queryKey: ["admin-categories"],
    queryFn: async () => {
      const { data } = await api.get("/categories?admin=true");
      return data;
    },
  });

  // Create Mutation
  const createMutation = useMutation({
    mutationFn: async (data) => {
      const { data: res } = await api.post("/categories", data);
      return res;
    },
    onSuccess: (newCategory) => {
      if (newCategory) {
        queryClient.setQueryData(["admin-categories"], (old) =>
          Array.isArray(old) ? [...old, newCategory] : [newCategory]
        );
      }
      queryClient.invalidateQueries({ queryKey: ["admin-categories"] });
      toast.success("Category created!");
      closeModal();
    },
    onError: (err) => toast.error(err.response?.data?.message || "Failed to create"),
  });

  // Update Mutation
  const updateMutation = useMutation({
    mutationFn: async ({ id, data }) => {
      const { data: res } = await api.put(`/categories/${id}`, data);
      return res;
    },
    onSuccess: (updatedCategory) => {
      if (updatedCategory) {
        queryClient.setQueryData(["admin-categories"], (old) =>
          Array.isArray(old)
            ? old.map((c) => (c._id === updatedCategory._id ? { ...c, ...updatedCategory } : c))
            : old
        );
      }
      queryClient.invalidateQueries({ queryKey: ["admin-categories"] });
      toast.success("Category updated!");
      closeModal();
    },
    onError: (err) => toast.error(err.response?.data?.message || "Failed to update"),
  });

  // Delete Mutation
  const deleteMutation = useMutation({
    mutationFn: async (id) => {
      const { data: res } = await api.delete(`/categories/${id}`);
      return { id, res };
    },
    onSuccess: ({ id }) => {
      queryClient.setQueryData(["admin-categories"], (old) =>
        Array.isArray(old) ? old.filter((c) => c._id !== id) : old
      );
      queryClient.invalidateQueries({ queryKey: ["admin-categories"] });
      toast.success("Category deleted!");
      setCategoryToDelete(null);
    },
    onError: (err) => toast.error(err.response?.data?.message || "Failed to delete"),
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (editingCategory) {
      updateMutation.mutate({ id: editingCategory._id, data: formData });
    } else {
      createMutation.mutate({
        ...formData,
        parent: parentCategory ? parentCategory._id : null,
      });
    }
  };

  const handleFileUpload = async (e) => {
    let file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);

    if (file.type.startsWith("image/")) {
      try {
        const options = {
          maxSizeMB: 0.5,
          maxWidthOrHeight: 1200,
          useWebWorker: true,
          fileType: "image/webp",
          initialQuality: 0.82,
        };
        const compressedFile = await imageCompression(file, options);
        file = compressedFile;
      } catch (error) {
        console.error("Image compression error:", error);
        toast.error("Warning: Could not compress image, uploading original.");
      }
    }

    const uploadData = new FormData();
    uploadData.append("file", file);

    try {
      const res = await fetch("/api/upload", {
        method: "POST",
        body: uploadData,
      });
      const data = await res.json();

      if (res.ok) {
        setFormData((prev) => ({ ...prev, image: data.url }));
        toast.success("Image uploaded!");
      } else {
        toast.error("Failed to upload image");
      }
    } catch {
      toast.error("Failed to upload image");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const openAddModal = (parent = null) => {
    setParentCategory(parent);
    setEditingCategory(null);
    setFormData({ name: "", slug: "", sku: "", description: "", image: "", isActive: true });
    setIsSlugManuallyEdited(false);
    setIsModalOpen(true);
  };

  const openEditModal = (category) => {
    setEditingCategory(category);
    setParentCategory(null);
    setFormData({
      name: category.name,
      slug: category.slug || "",
      sku: category.sku || "",
      description: category.description || "",
      image: category.image || "",
      isActive: category.isActive !== false,
    });
    setIsSlugManuallyEdited(true);
    setIsModalOpen(true);
  };

  const handleDelete = (category) => {
    setCategoryToDelete(category);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingCategory(null);
    setParentCategory(null);
  };

  const rootCategories =
    categories?.filter((c) => !c.parent || (typeof c.parent === "object" && !c.parent._id)) || [];

  const isSaving = createMutation.isPending || updateMutation.isPending;

  return (
    <div className="pb-20 max-w-5xl mx-auto">
      {/* Responsive Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 sm:mb-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold text-gray-900">Categories</h1>
          <p className="text-gray-500 text-sm mt-1">Manage your product category hierarchy</p>
        </div>
        <button
          type="button"
          onClick={() => openAddModal(null)}
          className="bg-primary hover:bg-secondary text-white px-5 py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all shadow-lg shadow-primary/20 active:scale-95 w-full sm:w-auto flex-shrink-0"
        >
          <FiPlus size={18} /> Add Root Category
        </button>
      </div>

      {/* Category Tree Card */}
      <div className="bg-white rounded-3xl sm:rounded-[2.5rem] p-3 sm:p-6 md:p-8 shadow-xl shadow-black/5 border border-gray-100 min-h-[420px]">
        {isLoading ? (
          <SectionLoader className="min-h-[40vh]" />
        ) : rootCategories.length > 0 ? (
          <div className="space-y-1">
            {rootCategories.map((cat) => (
              <CategoryItem
                key={cat._id}
                category={cat}
                allCategories={categories}
                onDelete={handleDelete}
                onEdit={openEditModal}
                onAddChild={openAddModal}
              />
            ))}
          </div>
        ) : (
          <div className="text-center py-20 text-gray-400 border-2 border-dashed border-gray-100 rounded-3xl">
            No categories found. Start by adding one.
          </div>
        )}
      </div>

      {/* Scrollable Add/Edit Category Modal */}
      {isModalOpen && (
        <div
          className="fixed inset-0 bg-black/55 backdrop-blur-xs z-[100] flex items-center justify-center p-3 sm:p-5"
          onClick={(e) => {
            if (e.target === e.currentTarget && !isSaving) closeModal();
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="bg-white rounded-3xl w-full max-w-lg max-h-[90dvh] shadow-2xl flex flex-col overflow-hidden border border-gray-100"
          >
            {/* Fixed Modal Header */}
            <div className="flex items-center justify-between gap-3 px-5 sm:px-7 py-4 sm:py-5 border-b border-gray-100 flex-shrink-0">
              <h2 className="text-lg sm:text-xl font-display font-bold text-gray-900 truncate">
                {editingCategory
                  ? "Edit Category"
                  : parentCategory
                  ? `Add Subcategory to "${parentCategory.name}"`
                  : "Add Root Category"}
              </h2>
              <button
                type="button"
                onClick={closeModal}
                disabled={isSaving}
                aria-label="Close modal"
                className="p-2 hover:bg-gray-100 rounded-full text-gray-500 hover:text-gray-900 transition-colors flex-shrink-0"
              >
                <FiX size={20} />
              </button>
            </div>

            {/* Scrollable Form Body */}
            <form
              id="category-modal-form"
              onSubmit={handleSubmit}
              className="flex-1 overflow-y-auto overscroll-contain px-5 sm:px-7 py-5 space-y-4 custom-scrollbar"
            >
              {/* Image Upload */}
              <div className="flex flex-col items-center">
                <div className="relative group w-28 h-28 sm:w-32 sm:h-32 rounded-2xl bg-gray-50 border-2 border-dashed border-gray-200 flex items-center justify-center overflow-hidden hover:border-primary/50 transition-colors">
                  {formData.image ? (
                    <Image
                      src={formData.image}
                      alt="Preview"
                      fill
                      sizes="128px"
                      className="object-cover"
                    />
                  ) : (
                    <div className="text-center px-2">
                      <FiImage className="mx-auto text-gray-300 mb-1.5" size={24} />
                      <span className="text-xs text-gray-400 font-bold block">Add Image</span>
                    </div>
                  )}

                  <label
                    className={`absolute inset-0 z-10 cursor-pointer flex items-center justify-center ${
                      formData.image
                        ? "opacity-0 hover:opacity-100 bg-black/40 text-white transition-opacity"
                        : ""
                    }`}
                  >
                    {formData.image ? <FiEdit2 size={18} /> : null}
                    <input
                      type="file"
                      className="hidden"
                      accept="image/*"
                      onChange={handleFileUpload}
                      disabled={uploading}
                    />
                  </label>

                  {formData.image && !uploading && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setFormData((prev) => ({ ...prev, image: "" }));
                      }}
                      aria-label="Remove image"
                      className="absolute top-2 right-2 z-20 bg-white/95 p-1.5 rounded-full text-red-500 hover:bg-red-50 shadow-sm transition-colors"
                    >
                      <FiTrash2 size={13} />
                    </button>
                  )}

                  {uploading && (
                    <div className="absolute inset-0 z-30 bg-white/85 flex items-center justify-center">
                      <span className="w-6 h-6 border-2 border-primary/25 border-t-primary rounded-full animate-spin" />
                    </div>
                  )}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-500 uppercase tracking-wider block">
                  Name *
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => {
                    const newName = e.target.value;
                    setFormData((prev) => ({
                      ...prev,
                      name: newName,
                      slug: isSlugManuallyEdited
                        ? prev.slug
                        : newName
                            .toLowerCase()
                            .replace(/ /g, "-")
                            .replace(/[^\w-]+/g, ""),
                    }));
                  }}
                  className="w-full bg-gray-50 border border-gray-200/80 px-4 py-2.5 rounded-xl text-sm text-gray-900 outline-none focus:bg-white focus:border-primary focus:ring-2 focus:ring-primary/15 transition-all"
                  placeholder="Category Name"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-gray-500 uppercase tracking-wider flex items-center justify-between gap-2">
                    <span>SKU</span>
                    <span className="text-[10px] text-gray-400 font-normal normal-case">
                      Auto if empty
                    </span>
                  </label>
                  <input
                    type="text"
                    value={formData.sku}
                    onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
                    className="w-full bg-gray-50 border border-gray-200/80 px-3.5 py-2.5 rounded-xl text-sm text-gray-900 outline-none focus:bg-white focus:border-primary focus:ring-2 focus:ring-primary/15 font-mono transition-all"
                    placeholder="CAT-SKU-123"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-gray-500 uppercase tracking-wider flex items-center justify-between gap-2">
                    <span>Slug</span>
                    <span className="text-[10px] text-gray-400 font-normal normal-case">
                      Auto from name
                    </span>
                  </label>
                  <input
                    type="text"
                    value={formData.slug}
                    onChange={(e) => {
                      setFormData({ ...formData, slug: e.target.value });
                      setIsSlugManuallyEdited(true);
                    }}
                    className="w-full bg-gray-50 border border-gray-200/80 px-3.5 py-2.5 rounded-xl text-sm text-gray-900 outline-none focus:bg-white focus:border-primary focus:ring-2 focus:ring-primary/15 font-mono transition-all"
                    placeholder="category-slug"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-500 uppercase tracking-wider block">
                  Description (Optional)
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full bg-gray-50 border border-gray-200/80 px-4 py-2.5 rounded-xl text-sm text-gray-900 outline-none focus:bg-white focus:border-primary focus:ring-2 focus:ring-primary/15 resize-none transition-all"
                  placeholder="Short description..."
                  rows={3}
                />
              </div>

              <div className="flex items-center justify-between gap-4 p-3.5 sm:p-4 bg-gray-50 rounded-2xl border border-gray-100">
                <div className="min-w-0">
                  <span className="text-sm font-bold text-gray-900 block">Visibility Status</span>
                  <span className="text-xs text-gray-500 block">
                    Show or hide this category on the storefront
                  </span>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={formData.isActive}
                  onClick={() => setFormData({ ...formData, isActive: !formData.isActive })}
                  className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                    formData.isActive ? "bg-primary" : "bg-gray-300"
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                      formData.isActive ? "translate-x-5" : "translate-x-0"
                    }`}
                  />
                </button>
              </div>
            </form>

            {/* Fixed Modal Footer */}
            <div className="flex items-center gap-3 px-5 sm:px-7 py-4 border-t border-gray-100 bg-gray-50/70 flex-shrink-0">
              <button
                type="button"
                onClick={closeModal}
                disabled={isSaving}
                className="flex-1 py-2.5 sm:py-3 rounded-xl font-bold text-sm text-gray-600 bg-white border border-gray-200 hover:bg-gray-100 transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                form="category-modal-form"
                disabled={isSaving || uploading}
                className="flex-1 py-2.5 sm:py-3 rounded-xl font-bold text-sm bg-primary text-white hover:bg-secondary transition-colors disabled:opacity-50 shadow-sm"
              >
                {isSaving ? "Saving..." : "Save Category"}
              </button>
            </div>
          </div>
        </div>
      )}

      {categoryToDelete && (
        <ConfirmationModal
          isOpen={!!categoryToDelete}
          onClose={() => setCategoryToDelete(null)}
          onConfirm={() => deleteMutation.mutate(categoryToDelete._id)}
          title="Delete Category"
          message={`Are you sure you want to delete "${categoryToDelete.name}"? This action cannot be undone and will also remove any subcategories under it.`}
          confirmText={deleteMutation.isPending ? "Deleting..." : "Delete Category"}
          type="danger"
        />
      )}
    </div>
  );
}
