import { cache } from "react";
import dbConnect from "@/lib/db";
import Settings from "@/models/Settings";

/**
 * Request-deduplicated Settings fetcher for Server Components & generateMetadata.
 * Prevents querying MongoDB twice in RootLayout + generateMetadata on the same request.
 */
export const getSiteSettings = cache(async () => {
  try {
    await dbConnect();
    const settingsDoc = await Settings.findOne().lean();
    return settingsDoc ? JSON.parse(JSON.stringify(settingsDoc)) : {};
  } catch (error) {
    console.error("Failed to load site settings:", error.message);
    return {};
  }
});
