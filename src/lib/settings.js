import { unstable_cache } from "next/cache";
import dbConnect from "@/lib/db";
import Settings from "@/models/Settings";

/**
 * Cached server-side getter for singleton site settings.
 * Deduplicates MongoDB queries across generateMetadata + RootLayout and across requests.
 * Invalidated on PUT /api/settings via revalidateTag('settings').
 */
export const getCachedSettings = unstable_cache(
  async () => {
    try {
      await dbConnect();
      const doc = await Settings.findOne().lean();
      return doc ? JSON.parse(JSON.stringify(doc)) : {};
    } catch (error) {
      console.error("Failed to fetch cached settings:", error.message);
      return {};
    }
  },
  ["site-settings"],
  { revalidate: 300, tags: ["settings"] }
);
