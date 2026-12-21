import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import Order from "@/models/Order";
import { getUserFromRequest } from "@/lib/auth";
import { rateLimit } from "@/lib/rateLimit";
import logger from "@/lib/logger";
import { finalizeOrderPlacement } from "@/lib/orderFulfillment";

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

    const wasPaymentPending = order.orderStatus === "Payment Pending";

    order.transactionId = normalizedUtr;
    order.orderStatus = "Pending";
    order.paymentStatus = "pending";
    order.updatedAt = new Date();
    await order.save();

    if (wasPaymentPending) {
      await finalizeOrderPlacement(order, {
        customAdminTitle: "UPI Payment Awaiting Verification",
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
