import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import dbConnect from "@/lib/db";
import Settings from "@/models/Settings";
import { getFullUserFromRequest, isSuperAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

const appStatusSchema = z.object({
  isAppActive: z.boolean(),
  deactivatedTitle: z.string().trim().max(120).optional(),
  deactivatedMessage: z.string().trim().max(500).optional(),
});

export async function GET(request) {
  try {
    await dbConnect();
    const user = await getFullUserFromRequest(request);
    if (!isSuperAdmin(user)) {
      return NextResponse.json({ message: "Super Admin access required" }, { status: 403 });
    }

    let settings = await Settings.findOne().lean();
    if (!settings) {
      settings = await Settings.create({});
    }

    return NextResponse.json(
      {
        isAppActive: settings.isAppActive !== false,
        deactivatedTitle: settings.deactivatedTitle || "Service Temporarily Unavailable",
        deactivatedMessage:
          settings.deactivatedMessage ||
          "This web application is currently deactivated. Please contact the administrator for assistance.",
        siteName: settings.siteName || "GRABSZY",
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return NextResponse.json(
      { message: error.message || "Failed to fetch app status" },
      { status: 500 }
    );
  }
}

export async function PUT(request) {
  try {
    await dbConnect();
    const user = await getFullUserFromRequest(request);
    if (!isSuperAdmin(user)) {
      return NextResponse.json({ message: "Super Admin access required" }, { status: 403 });
    }

    const rawBody = await request.json();
    const validation = appStatusSchema.safeParse(rawBody);
    if (!validation.success) {
      return NextResponse.json(
        { message: "Invalid payload", errors: validation.error.format() },
        { status: 400 }
      );
    }

    const update = {
      isAppActive: validation.data.isAppActive,
      ...(validation.data.deactivatedTitle !== undefined && {
        deactivatedTitle: validation.data.deactivatedTitle,
      }),
      ...(validation.data.deactivatedMessage !== undefined && {
        deactivatedMessage: validation.data.deactivatedMessage,
      }),
    };

    let settings = await Settings.findOne();
    if (!settings) {
      settings = await Settings.create(update);
    } else {
      settings = await Settings.findByIdAndUpdate(
        settings._id,
        { $set: update },
        { new: true }
      );
    }

    try {
      revalidatePath("/", "layout");
    } catch {
      // ignore outside Next request context
    }

    return NextResponse.json({
      isAppActive: settings.isAppActive !== false,
      deactivatedTitle: settings.deactivatedTitle,
      deactivatedMessage: settings.deactivatedMessage,
    });
  } catch (error) {
    return NextResponse.json(
      { message: error.message || "Failed to update app status" },
      { status: 500 }
    );
  }
}
