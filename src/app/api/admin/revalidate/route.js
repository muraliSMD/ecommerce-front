import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getFullUserFromRequest, isAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(request) {
  try {
    const user = await getFullUserFromRequest(request);
    if (!isAdmin(user)) {
      return NextResponse.json({ message: "Admin access required" }, { status: 403 });
    }

    // Purge Next.js server caches across the entire application layout tree
    revalidatePath("/", "layout");
    revalidatePath("/shop");
    revalidatePath("/blog");
    revalidatePath("/gallery");
    revalidatePath("/faq");

    return NextResponse.json(
      { revalidated: true, timestamp: Date.now() },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return NextResponse.json(
      { revalidated: false, message: error.message },
      { status: 500 }
    );
  }
}
