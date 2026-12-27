import dbConnect from '@/lib/db';
import User from '@/models/User';
import { NextResponse } from 'next/server';
import { getFullUserFromRequest, isAdmin, isSuperAdmin } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  try {
    await dbConnect();
    const currentUser = await getFullUserFromRequest(request);

    if (!currentUser || !isAdmin(currentUser)) {
      return NextResponse.json({ message: "Not authorized" }, { status: 403 });
    }

    // Regular admins only see customers; Super Admins see all accounts
    const query = isSuperAdmin(currentUser) ? {} : { role: "customer" };

    const users = await User.find(query)
      .select("-password")
      .sort({ createdAt: -1 })
      .lean();

    return NextResponse.json(users, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return NextResponse.json({ message: "Server error", error: error.message }, { status: 500 });
  }
}

export async function PUT(request) {
  try {
    await dbConnect();
    const currentUser = await getFullUserFromRequest(request);

    if (!currentUser || !isAdmin(currentUser)) {
      return NextResponse.json({ message: "Not authorized" }, { status: 403 });
    }

    const { userId, isBanned } = await request.json();

    if (userId === currentUser._id.toString()) {
      return NextResponse.json({ message: "Cannot ban yourself" }, { status: 400 });
    }

    const target = await User.findById(userId);
    if (!target) {
      return NextResponse.json({ message: "User not found" }, { status: 404 });
    }

    // Regular admins cannot modify admin or superadmin accounts
    if ((target.role === "admin" || target.role === "superadmin") && !isSuperAdmin(currentUser)) {
      return NextResponse.json(
        { message: "Only a Super Admin can modify admin accounts" },
        { status: 403 }
      );
    }

    target.isBanned = Boolean(isBanned);
    await target.save();

    const sanitized = target.toObject();
    delete sanitized.password;

    return NextResponse.json(sanitized);
  } catch (error) {
    return NextResponse.json({ message: "Server error", error: error.message }, { status: 500 });
  }
}

export async function DELETE(request) {
  try {
    await dbConnect();
    const currentUser = await getFullUserFromRequest(request);

    if (!currentUser || !isAdmin(currentUser)) {
      return NextResponse.json({ message: "Not authorized" }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');

    if (!userId) {
      return NextResponse.json({ message: "User ID is required" }, { status: 400 });
    }

    if (userId === currentUser._id.toString()) {
      return NextResponse.json({ message: "Cannot delete yourself" }, { status: 400 });
    }

    const target = await User.findById(userId);
    if (!target) {
      return NextResponse.json({ message: "User not found" }, { status: 404 });
    }

    // Regular admins cannot delete admin or superadmin accounts
    if ((target.role === "admin" || target.role === "superadmin") && !isSuperAdmin(currentUser)) {
      return NextResponse.json(
        { message: "Only a Super Admin can delete admin accounts" },
        { status: 403 }
      );
    }

    await User.findByIdAndDelete(userId);
    return NextResponse.json({ message: "User deleted successfully" });
  } catch (error) {
    return NextResponse.json({ message: "Server error", error: error.message }, { status: 500 });
  }
}
