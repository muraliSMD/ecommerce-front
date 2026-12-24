import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import Order from "@/models/Order";
import { getUserFromRequest } from "@/lib/auth";
import logger from "@/lib/logger";

export async function POST(req) {
  try {
    await dbConnect();
    const { orderId, razorpayOrderId, reason = "cancelled" } = await req.json();

    if (!orderId && !razorpayOrderId) {
      return NextResponse.json(
        { success: false, message: "Order identifier required" },
        { status: 400 }
      );
    }

    const query = orderId
      ? { _id: orderId }
      : { razorpayOrderId };

    // Only transition unpaid Payment Pending attempts so paid orders can never be downgraded
    const order = await Order.findOne(query);
    if (!order || order.paymentStatus === "Paid") {
      return NextResponse.json({ success: true, skipped: true });
    }

    // Verify ownership when the order belongs to an authenticated user
    if (order.user) {
      const userPayload = await getUserFromRequest(req);
      if (!userPayload || String(order.user) !== String(userPayload.userId)) {
        return NextResponse.json(
          { success: false, message: "Not authorized for this order" },
          { status: 403 }
        );
      }
    }

    if (order.orderStatus === "Payment Pending") {
      order.orderStatus = reason === "failed" ? "Payment Failed" : "Abandoned";
      order.paymentStatus = reason === "failed" ? "Failed" : "pending";
      order.updatedAt = new Date();
      await order.save();
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    logger.error("Payment Cancel Cleanup Error", { error: error.message });
    return NextResponse.json({ success: false }, { status: 500 });
  }
}
