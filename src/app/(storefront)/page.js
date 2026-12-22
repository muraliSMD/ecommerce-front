import dbConnect from "@/lib/db";
import HeroSlide from "@/models/HeroSlide";
import Category from "@/models/Category";
import Product from "@/models/Product";
import Collection from "@/models/Collection";
import HomeClient from "@/components/HomeClient";

export const revalidate = 60; // ISR: revalidate homepage every 60 seconds

async function getHomeData() {
  try {
    await dbConnect();

    const [heroSlides, categories, featuredProducts, activeCollections] = await Promise.all([
      HeroSlide.find({ isActive: { $ne: false } }).sort({ order: 1, createdAt: -1 }).lean(),
      Category.find()
        .populate({ path: "parent", select: "name", strictPopulate: false })
        .sort({ level: 1, name: 1 })
        .lean(),
      Product.find({ isActive: { $ne: false }, isFeatured: true })
        .select("-description -reviews -manufacturerInfo")
        .sort({ createdAt: -1 })
        .limit(10)
        .populate({ path: "category", select: "name slug", strictPopulate: false })
        .lean(),
      Collection.find({ isActive: true }).sort({ createdAt: -1 }).lean(),
    ]);

    const collectionsWithProducts = await Promise.all(
      activeCollections.map(async (collection) => {
        const products = await Product.find({
          collections: collection._id,
          isActive: true,
        })
          .select("-description -reviews -manufacturerInfo")
          .populate({ path: "category", select: "name slug", strictPopulate: false })
          .limit(10)
          .sort({ createdAt: -1 })
          .lean();

        return {
          ...collection,
          products,
        };
      })
    );

    const validCollections = collectionsWithProducts.filter(
      (c) => c.products && c.products.length > 0
    );

    return {
      heroSlides: JSON.parse(JSON.stringify(heroSlides)),
      categories: JSON.parse(JSON.stringify(categories)),
      featuredProducts: JSON.parse(JSON.stringify(featuredProducts)),
      collections: JSON.parse(JSON.stringify(validCollections)),
    };
  } catch (error) {
    console.error("Failed to prefetch home data:", error.message);
    return {
      heroSlides: [],
      categories: [],
      featuredProducts: [],
      collections: [],
    };
  }
}

export default async function Home() {
  const { heroSlides, categories, featuredProducts, collections } = await getHomeData();

  return (
    <HomeClient
      initialHeroSlides={heroSlides}
      initialCategories={categories}
      initialFeaturedProducts={featuredProducts}
      initialCollections={collections}
    />
  );
}
