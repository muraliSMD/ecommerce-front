import dbConnect from "@/lib/db";
import HeroSlide from "@/models/HeroSlide";
import Category from "@/models/Category";
import Product from "@/models/Product";
import Collection from "@/models/Collection";
import HomeClient from "./HomeClient";

// Revalidate the home page every 60 seconds (ISR) for fast TTFB and instant LCP image discovery
export const revalidate = 60;

async function getHomeData() {
  try {
    await dbConnect();

    const [slides, categories, featuredProducts, activeCollections] = await Promise.all([
      HeroSlide.find({ isActive: { $ne: false } })
        .sort({ order: 1, createdAt: -1 })
        .lean(),
      Category.find()
        .populate({ path: "parent", select: "name", strictPopulate: false })
        .sort({ level: 1, name: 1 })
        .lean(),
      Product.find({ isActive: { $ne: false }, isFeatured: true })
        .select("-description -reviews")
        .populate({ path: "category", select: "name slug", strictPopulate: false })
        .sort({ createdAt: -1 })
        .limit(10)
        .lean(),
      Collection.find({ isActive: true }).sort({ createdAt: -1 }).lean(),
    ]);

    const collectionsWithProducts = await Promise.all(
      activeCollections.map(async (collection) => {
        const products = await Product.find({
          collections: collection._id,
          isActive: true,
        })
          .select("-description -reviews")
          .populate("category", "name slug")
          .limit(10)
          .sort({ createdAt: -1 })
          .lean();

        return { ...collection, products };
      })
    );

    const validCollections = collectionsWithProducts.filter(
      (c) => c.products && c.products.length > 0
    );

    return {
      initialSlides: JSON.parse(JSON.stringify(slides)),
      initialCategories: JSON.parse(JSON.stringify(categories)),
      initialFeaturedProducts: JSON.parse(JSON.stringify(featuredProducts)),
      initialCollections: JSON.parse(JSON.stringify(validCollections)),
    };
  } catch (error) {
    console.error("Failed to preload home page data:", error.message);
    return {
      initialSlides: [],
      initialCategories: [],
      initialFeaturedProducts: [],
      initialCollections: [],
    };
  }
}

export default async function Home() {
  const homeData = await getHomeData();
  return <HomeClient {...homeData} />;
}
