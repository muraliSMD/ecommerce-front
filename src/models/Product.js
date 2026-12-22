import mongoose from "mongoose";

const reviewSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    name: { type: String, required: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, required: true },
    images: { type: [String], default: [] },
    videos: { type: [String], default: [] },
    isVerified: { type: Boolean, default: false },
    helpfulVotes: { type: Number, default: 0 },
    votedUsers: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  },
  { timestamps: true }
);

const variantSchema = new mongoose.Schema({
  color: { type: String },
  size: { type: String },
  length: { type: String },
  age: { type: String },
  nSize: { type: String },
  stock: { type: Number, default: 0 },  // stock per variant
  price: { type: Number, required: true },
  mrp: { type: Number }, // Base price / Original price
  discount: { type: Number }, // Discount percentage
  images: { type: [String], default: [] }, // variant-specific images
  videos: { type: [String], default: [] }, // variant-specific videos
  withBlouse: { type: String },
  blouseMeter: { type: String },
  silkType: { type: String },
  isPreBook: { type: Boolean, default: false },
  preBookPrice: { type: Number },
  preBookDeliveryDate: { type: String },
});


const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    slug: { type: String, unique: true },
    sku: { type: String, unique: true, sparse: true },
    description: String,
    manufacturerInfo: String,
    color: { type: String },
    size: { type: String },
    length: { type: String },
    age: { type: String },
    nSize: { type: String },
    category: { type: mongoose.Schema.Types.ObjectId, ref: "Category" },
    collections: [{ type: mongoose.Schema.Types.ObjectId, ref: "Collection" }],

    // subCategory field is deprecated, using recursive category structure instead
    images: { type: [String], default: [] }, // general product images
    videos: { type: [String], default: [] }, // product videos
    price: { type: Number, required: true }, // fallback price if no variants
    mrp: { type: Number }, // fallback base price
    discount: { type: Number }, // fallback discount
    hasVariants: { type: Boolean, default: false },
    stock: { type: Number, default: 0 }, // global stock for single products
    variants: [variantSchema],
    reviews: [reviewSchema],
    averageRating: { type: Number, default: 0 },
    numReviews: { type: Number, default: 0 },
    isFeatured: { type: Boolean, default: false },
    metaTitle: { type: String },
    metaDescription: { type: String },
    metaKeywords: { type: String },
    withBlouse: { type: String },
    blouseMeter: { type: String },
    silkType: { type: String },
    isPreBook: { type: Boolean, default: false },
    preBookPrice: { type: Number },
    preBookDeliveryDate: { type: String },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

// Add indexes for performance optimization
productSchema.index({ name: 'text', category: 1 });
productSchema.index({ price: 1 });
productSchema.index({ createdAt: -1 });
productSchema.index({ isFeatured: 1 });
productSchema.index({ isActive: 1, createdAt: -1 });
productSchema.index({ isActive: 1, isFeatured: 1, createdAt: -1 });
productSchema.index({ collections: 1, isActive: 1, createdAt: -1 });
productSchema.index({ category: 1, isActive: 1, price: 1 });

// Only clear cached model in development for HMR
if (process.env.NODE_ENV === "development" && mongoose.models && mongoose.models.Product) {
  delete mongoose.models.Product;
}

export default mongoose.models.Product || mongoose.model("Product", productSchema);
