import mongoose from "mongoose";

const categorySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, unique: true },
    sku: { type: String, unique: true, sparse: true },
    parent: { 
      type: mongoose.Schema.Types.ObjectId, 
      ref: "Category", 
      default: null 
    },
    ancestors: [{ 
      type: mongoose.Schema.Types.ObjectId, 
      ref: "Category" 
    }],
    image: { type: String },
    level: { type: Number, default: 0 },
    description: String,
    isActive: { type: Boolean, default: true }
  },
  { timestamps: true }
);

// Index ancestors for fast recursive category lookups
categorySchema.index({ ancestors: 1 });
categorySchema.index({ level: 1, name: 1 });

export default mongoose.models.Category || mongoose.model("Category", categorySchema);
