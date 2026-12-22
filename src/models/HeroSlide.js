import mongoose from "mongoose";

const heroSlideSchema = new mongoose.Schema(
  {
    image: { type: String, required: true },
    mobileImage: { type: String, default: "" },
    title: { type: String, required: true },
    subtitle: { type: String, default: "" },
    badgeText: { type: String, default: "" },
    link: { type: String, default: "/shop" },
    fitMode: {
      type: String,
      enum: ["natural", "cover", "contain"],
      default: "natural",
    },
    imagePosition: {
      type: String,
      enum: ["center", "top", "bottom"],
      default: "center",
    },
    textAlign: {
      type: String,
      enum: ["center", "left", "right"],
      default: "center",
    },
    showOverlay: { type: Boolean, default: true },
    ctaText: { type: String, default: "Shop Now" },
    order: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.models.HeroSlide || mongoose.model("HeroSlide", heroSlideSchema);
