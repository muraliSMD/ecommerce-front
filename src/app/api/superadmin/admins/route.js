import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import dbConnect from "@/lib/db";
import User from "@/models/User";
import { getFullUserFromRequest, isSuperAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

const createAdminSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters"),
  email: z.string().trim().email("Valid email is required").transform((e) => e.toLowerCase()),
  password: z.string().min(6, "Password must be at least 6 characters"),
  role: z.enum(["admin", "superadmin"]).default("admin"),
});

export async function GET(request) {
  try {
    await dbConnect();
    const user = await getFullUserFromRequest(request);
    if (!isSuperAdmin(user)) {
      return NextResponse.json({ message: "Super Admin access required" }, { status: 403 });
    }

    const admins = await User.find({ role: { $in: ["admin", "superadmin"] } })
      .select("-password -cart -wishlist -pushSubscriptions")
      .sort({ role: -1, createdAt: -1 })
      .lean();

    return NextResponse.json(admins, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return NextResponse.json(
      { message: "Failed to fetch admin accounts", error: error.message },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    await dbConnect();
    const user = await getFullUserFromRequest(request);
    if (!isSuperAdmin(user)) {
      return NextResponse.json({ message: "Super Admin access required" }, { status: 403 });
    }

    const rawBody = await request.json();
    const validation = createAdminSchema.safeParse(rawBody);
    if (!validation.success) {
      const firstError =
        Object.values(validation.error.flatten().fieldErrors).flat()[0] ||
        "Validation failed";
      return NextResponse.json(
        { message: firstError, errors: validation.error.format() },
        { status: 400 }
      );
    }

    const { name, email, password, role } = validation.data;

    const existing = await User.findOne({ email });
    if (existing) {
      return NextResponse.json(
        { message: "An account with this email already exists" },
        { status: 409 }
      );
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const newAdmin = await User.create({
      name,
      email,
      password: hashedPassword,
      role,
      isVerified: true,
      isBanned: false,
    });

    const sanitized = newAdmin.toObject();
    delete sanitized.password;

    return NextResponse.json(sanitized, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { message: error.message || "Failed to create admin account" },
      { status: 500 }
    );
  }
}
