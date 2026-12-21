import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import Order from "@/models/Order";
import User from "@/models/User";
import Notification from "@/models/Notification";
import { getUserFromRequest } from "@/lib/auth";
import { rateLimit } from "@/lib/rateLimit";
import logger from "@/lib/logger";

export async function POST(req) {
  try {
    const rateLimitResponse = rateLimit(req, 10, 60000);
    if (rateLimitResponse) return rateLimitResponse;

    await dbConnect();
    const { orderId, utr } = await req.json();

    if (!orderId || !/^[0-9a-fA-F]{24}$/.test(String(orderId))) {
      return NextResponse.json(
        { success: false, message: "Valid order ID is required" },
        { status: 400 }
      );
    }

    const normalizedUtr = String(utr || "").trim().toUpperCase();
    if (!/^[A-Z0-9]{10,35}$/.test(normalizedUtr)) {
      return NextResponse.json(
        {
          success: false,
          message: "Please enter a valid 12-digit UPI UTR / Reference Number",
        },
        { status: 400 }
      );
    }

    const order = await Order.findById(orderId);
    if (!order) {
      return NextResponse.json(
        { success: false, message: "Order not found" },
        { status: 404 }
      );
    }

    // Verify ownership if order belongs to a logged-in user
    if (order.user) {
      const userPayload = await getUserFromRequest(req);
      if (!userPayload || String(order.user) !== String(userPayload.userId)) {
        return NextResponse.json(
          { success: false, message: "Not authorized for this order" },
          { status: 403 }
        );
      }
    }

    if (order.paymentMethod !== "UPI") {
      return NextResponse.json(
        { success: false, message: "This order is not a UPI payment order" },
        { status: 400 }
      );
    }

    if (order.paymentStatus === "Paid") {
      return NextResponse.json({
        success: true,
        message: "Payment already confirmed",
        orderId: order._id,
      });
    }

    // Prevent reusing a UTR across different orders
    const duplicateUtrOrder = await Order.findOne({
      transactionId: normalizedUtr,
      _id: { $ne: order._id },
    }).lean();

    if (duplicateUtrOrder) {
      return NextResponse.json(
        {
          success: false,
          message: "This UTR / Reference Number has already been used for another order",
        },
        { status: 409 }
      );
    }

    order.transactionId = normalizedUtr;
    order.orderStatus = "Pending";
    order.paymentStatus = "pending";
    order.updatedAt = new Date();
    await order.save();

    // Notify admins to verify the submitted UTR
    try {
      const admins = await User.find({ role: "admin" }).select("_id").lean();
      if (admins.length > 0) {
        await Notification.insertMany(
          admins.map((admin) => ({
            recipient: admin._id,
            type: "order_placed",
            title: "UPI Payment Awaiting Verification",
            message: `Order #${order.orderId || order._id.toString().slice(-6).toUpperCase()} — UTR: ${normalizedUtr} (Amount: ${order.totalAmount})`,
            link: `/admin/orders/${order._id}`,
            isRead: false,
          }))
        );
      }
    } catch (notifyErr) {
      logger.error("Failed to notify admins of UPI UTR submission", {
        error: notifyErr.message,
      });
    }

    return NextResponse.json({
      success: true,
      message: "UPI payment reference submitted for verification",
      orderId: order._id,
    });
  } catch (error) {
    logger.error("UPI Confirmation Error", { error: error.message });
    return NextResponse.json(
      { success: false, message: "Failed to submit UPI confirmation" },
      { status: 500 }
    );
  }
}
