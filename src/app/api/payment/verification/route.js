import { NextResponse } from "next/server";
import crypto from "crypto";
import Razorpay from "razorpay";
import dbConnect from "@/lib/db";
import Order from "@/models/Order";
import logger from "@/lib/logger";
import { finalizeOrderPlacement } from "@/lib/orderFulfillment";

export async function POST(req) {
  try {
    await dbConnect();
    const body = await req.json();
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = body;

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return NextResponse.json(
        { success: false, message: "Missing payment verification fields" },
        { status: 400 }
      );
    }

    const secret = process.env.RAZORPAY_KEY_SECRET;
    if (!secret) {
      logger.error("RAZORPAY_KEY_SECRET is not configured");
      return NextResponse.json(
        { success: false, message: "Payment gateway misconfigured" },
        { status: 500 }
      );
    }

    const sign = `${razorpay_order_id}|${razorpay_payment_id}`;
    const expectedSignature = crypto
      .createHmac("sha256", secret)
      .update(sign)
      .digest("hex");

    const sigBuf = Buffer.from(String(razorpay_signature), "utf8");
    const expectedBuf = Buffer.from(expectedSignature, "utf8");

    if (
      sigBuf.length !== expectedBuf.length ||
      !crypto.timingSafeEqual(sigBuf, expectedBuf)
    ) {
      return NextResponse.json(
        { success: false, message: "Invalid signature" },
        { status: 400 }
      );
    }

    const existingOrder = await Order.findOne({ razorpayOrderId: razorpay_order_id });
    if (!existingOrder) {
      logger.error("Order not found during payment verification", { razorpay_order_id });
      return NextResponse.json(
        { success: false, message: "Order record not found" },
        { status: 404 }
      );
    }

    // Verify captured/order amount with Razorpay server-side to prevent amount tampering
    if (process.env.RAZORPAY_KEY_ID) {
      try {
        const razorpay = new Razorpay({
          key_id: process.env.RAZORPAY_KEY_ID,
          key_secret: secret,
        });
        const rzpOrder = await razorpay.orders.fetch(razorpay_order_id);
        const expectedPaise = Math.round(Number(existingOrder.totalAmount) * 100);
        if (Math.abs(Number(rzpOrder.amount) - expectedPaise) > 100) {
          logger.error("Razorpay amount mismatch detected", {
            razorpay_order_id,
            rzpAmount: rzpOrder.amount,
            expectedPaise,
          });
          return NextResponse.json(
            { success: false, message: "Payment amount mismatch" },
            { status: 400 }
          );
        }
      } catch (rzpErr) {
        logger.error("Razorpay order fetch error during verification", {
          error: rzpErr.message,
        });
        return NextResponse.json(
          { success: false, message: "Unable to verify payment amount with gateway" },
          { status: 502 }
        );
      }
    }

    const wasAlreadyPaid = existingOrder.paymentStatus === "Paid";

    existingOrder.paymentStatus = "Paid";
    existingOrder.transactionId = razorpay_payment_id;
    // Land newly paid orders in "Pending" (Placed) so admin can Confirm -> Processing -> Shipped -> Delivered
    if (!wasAlreadyPaid) {
      existingOrder.orderStatus = "Pending";
    }
    existingOrder.updatedAt = new Date();
    await existingOrder.save();

    if (!wasAlreadyPaid) {
      await finalizeOrderPlacement(existingOrder);
    }

    return NextResponse.json({
      success: true,
      message: "Payment verified and order updated",
    });
  } catch (error) {
    logger.error("Verification Error", { error: error.message });
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
