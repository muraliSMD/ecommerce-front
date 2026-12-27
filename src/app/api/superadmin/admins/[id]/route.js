import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import dbConnect from "@/lib/db";
import User from "@/models/User";
import { getFullUserFromRequest, isSuperAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

const updateAdminSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").optional(),
  email: z
    .string()
    .trim()
    .email("Valid email is required")
    .transform((e) => e.toLowerCase())
    .optional(),
  password: z.string().min(6, "Password must be at least 6 characters").optional().or(z.literal("")),
  role: z.enum(["admin", "superadmin"]).optional(),
  isBanned: z.boolean().optional(),
});

export async function PUT(request, { params }) {
  try {
    await dbConnect();
    const currentUser = await getFullUserFromRequest(request);
    if (!isSuperAdmin(currentUser)) {
      return NextResponse.json({ message: "Super Admin access required" }, { status: 403 });
    }

    const { id } = await params;
    const targetUser = await User.findById(id);
    if (!targetUser || !["admin", "superadmin"].includes(targetUser.role)) {
      return NextResponse.json({ message: "Admin account not found" }, { status: 404 });
    }

    const rawBody = await request.json();
    const validation = updateAdminSchema.safeParse(rawBody);
    if (!validation.success) {
      const firstError =
        Object.values(validation.error.flatten().fieldErrors).flat()[0] ||
        "Validation failed";
      return NextResponse.json(
        { message: firstError, errors: validation.error.format() },
        { status: 400 }
      );
    }

    const data = validation.data;
    const isSelf = String(currentUser._id) === String(id);

    if (isSelf && data.isBanned === true) {
      return NextResponse.json(
        { message: "You cannot suspend your own Super Admin account" },
        { status: 400 }
      );
    }

    if (isSelf && data.role && data.role !== "superadmin") {
      return NextResponse.json(
        { message: "You cannot demote your own Super Admin account" },
        { status: 400 }
      );
    }

    // Prevent removing the last remaining active superadmin
    if (
      targetUser.role === "superadmin" &&
      ((data.role && data.role !== "superadmin") || data.isBanned === true)
    ) {
      const superadminCount = await User.countDocuments({
        role: "superadmin",
        isBanned: { $ne: true },
      });
      if (superadminCount <= 1) {
        return NextResponse.json(
          { message: "At least one active Super Admin account must remain" },
          { status: 400 }
        );
      }
    }

    const updateFields = {};
    if (data.name !== undefined) updateFields.name = data.name;
    if (data.role !== undefined) updateFields.role = data.role;
    if (data.isBanned !== undefined) updateFields.isBanned = data.isBanned;

    if (data.email && data.email !== targetUser.email) {
      const collision = await User.findOne({ email: data.email, _id: { $ne: id } });
      if (collision) {
        return NextResponse.json(
          { message: "Another account already uses this email" },
          { status: 409 }
        );
      }
      updateFields.email = data.email;
    }

    if (data.password && data.password.trim() !== "") {
      updateFields.password = await bcrypt.hash(data.password, 10);
    }

    const updated = await User.findByIdAndUpdate(
      id,
      { $set: updateFields },
      { new: true }
    )
      .select("-password -cart -wishlist -pushSubscriptions")
      .lean();

    return NextResponse.json(updated);
  } catch (error) {
    return NextResponse.json(
      { message: error.message || "Failed to update admin account" },
      { status: 500 }
    );
  }
}

export async function DELETE(request, { params }) {
  try {
    await dbConnect();
    const currentUser = await getFullUserFromRequest(request);
    if (!isSuperAdmin(currentUser)) {
      return NextResponse.json({ message: "Super Admin access required" }, { status: 403 });
    }

    const { id } = await params;

    if (String(currentUser._id) === String(id)) {
      return NextResponse.json(
        { message: "You cannot delete your own Super Admin account" },
        { status: 400 }
      );
    }

    const targetUser = await User.findById(id);
    if (!targetUser || !["admin", "superadmin"].includes(targetUser.role)) {
      return NextResponse.json({ message: "Admin account not found" }, { status: 404 });
    }

    if (targetUser.role === "superadmin") {
      const superadminCount = await User.countDocuments({ role: "superadmin" });
      if (superadminCount <= 1) {
        return NextResponse.json(
          { message: "Cannot delete the last Super Admin account" },
          { status: 400 }
        );
      }
    }

    await User.findByIdAndDelete(id);
    return NextResponse.json({ message: "Admin account deleted successfully" });
  } catch (error) {
    return NextResponse.json(
      { message: error.message || "Failed to delete admin account" },
      { status: 500 }
    );
  }
}
