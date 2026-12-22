import Product from "@/models/Product";
import Coupon from "@/models/Coupon";
import CouponUsage from "@/models/CouponUsage";
import Notification from "@/models/Notification";
import User from "@/models/User";
import Order from "@/models/Order";
import webpush from "web-push";
import logger from "@/lib/logger";
import { sendOrderConfirmationEmail, sendLowStockAlert } from "@/lib/email";

if (process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY) {
  webpush.setVapidDetails(
    process.env.VAPID_SUBJECT || "mailto:admin@example.com",
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY,
    process.env.VAPID_PRIVATE_KEY
  );
}

/**
 * Runs post-placement fulfillment actions ONLY once an order is genuinely placed
 * (immediately for COD, after verified Razorpay payment, or after UPI UTR submission):
 * 1. Record coupon usage & increment count
 * 2. Deduct variant/product stock & send low-stock alerts
 * 3. Notify admins (in-app + web push)
 * 4. Send customer order confirmation email
 */
export async function finalizeOrderPlacement(order, { customAdminTitle } = {}) {
  if (!order) return;

  // 1. Record Coupon Usage & Increment Count
  if (order.couponCode) {
    try {
      const coupon = await Coupon.findOne({ code: order.couponCode.toUpperCase() });
      if (coupon) {
        const existingUsage = order.user
          ? await CouponUsage.findOne({ orderId: order._id })
          : null;
        if (!existingUsage) {
          await Coupon.findByIdAndUpdate(coupon._id, { $inc: { usedCount: 1 } });
          if (order.user) {
            await CouponUsage.create({
              userId: order.user,
              couponCode: coupon.code,
              orderId: order._id,
            });
          }
        }
      }
    } catch (couponErr) {
      logger.error("Failed to record coupon usage", {
        orderId: order._id,
        error: couponErr.message,
      });
    }
  }

  // 2. Reduce stock & Check for Low Stock
  const validKeys = [
    "color",
    "size",
    "length",
    "age",
    "nSize",
    "withBlouse",
    "blouseMeter",
    "silkType",
  ];

  for (const item of order.items || []) {
    try {
      const productId = item.product?._id || item.product;
      const product = await Product.findById(productId);
      if (!product) continue;

      let updatedProduct;
      let currentStock = 0;
      let targetVariant = null;

      if (product.hasVariants && item.variant) {
        const elemMatch = {};
        for (const key of validKeys) {
          if (
            item.variant[key] !== undefined &&
            item.variant[key] !== null &&
            item.variant[key] !== ""
          ) {
            elemMatch[key] = item.variant[key];
          }
        }

        if (Object.keys(elemMatch).length > 0) {
          updatedProduct = await Product.findOneAndUpdate(
            { _id: productId, variants: { $elemMatch: elemMatch } },
            {
              $inc: {
                "variants.$.stock": -item.quantity,
                stock: -item.quantity,
              },
            },
            { new: true }
          );

          if (updatedProduct) {
            targetVariant = updatedProduct.variants.find((v) =>
              Object.entries(elemMatch).every(([k, val]) => v[k] === val)
            );
            currentStock = targetVariant ? targetVariant.stock : 0;
          }
        }
      }

      if (!updatedProduct) {
        updatedProduct = await Product.findByIdAndUpdate(
          productId,
          { $inc: { stock: -item.quantity } },
          { new: true }
        );
        currentStock = updatedProduct ? updatedProduct.stock : 0;
      }

      if (updatedProduct && currentStock <= 5 && currentStock >= 0) {
        await sendLowStockAlert(updatedProduct, targetVariant);
      }
    } catch (stockError) {
      logger.error("Failed to update stock or send alert", {
        error: stockError.message,
        productId: item.product,
      });
    }
  }

  // 3. Trigger Admin Notification & Push in Background
  const customerName = order.shippingAddress?.name || "Guest";
  const shortOrderId = order.orderId || order._id.toString().slice(-6).toUpperCase();
  const notifTitle = customAdminTitle || "New Order Received";
  const notifMessage =
    order.paymentMethod === "UPI" && order.transactionId && order.paymentStatus === "pending"
      ? `Order #${shortOrderId} by ${customerName} — UPI UTR: ${order.transactionId}`
      : `Order #${shortOrderId} placed by ${customerName} (${order.paymentMethod})`;

  (async () => {
    try {
      await Notification.create({
        recipient: "admin",
        type: "order_new",
        title: notifTitle,
        message: notifMessage,
        link: `/admin/orders/${order._id}`,
        isRead: false,
      });

      if (process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY) {
        const admins = await User.find({ role: "admin" });
        const payload = JSON.stringify({
          title: notifTitle,
          body: notifMessage,
          url: `/admin/orders/${order._id}`,
        });

        for (const admin of admins) {
          if (admin.pushSubscriptions && admin.pushSubscriptions.length > 0) {
            let updatedSubscriptions = [...admin.pushSubscriptions];
            let needsUpdate = false;

            for (const sub of admin.pushSubscriptions) {
              try {
                await webpush.sendNotification(sub, payload);
              } catch (error) {
                if (error.statusCode === 410 || error.statusCode === 404) {
                  updatedSubscriptions = updatedSubscriptions.filter(
                    (s) => s.endpoint !== sub.endpoint
                  );
                  needsUpdate = true;
                } else {
                  logger.error("Error sending push to admin", {
                    error: error.message,
                    adminId: admin._id,
                  });
                }
              }
            }

            if (needsUpdate) {
              await User.findByIdAndUpdate(admin._id, {
                pushSubscriptions: updatedSubscriptions,
              });
            }
          }
        }
      }
    } catch (err) {
      logger.error("Failed to execute background push notifications", {
        error: err.message,
      });
    }
  })();

  // 4. Send Order Confirmation Email in Background
  (async () => {
    try {
      const populatedOrder = await Order.findById(order._id)
        .populate("items.product")
        .lean();

      let recipientEmail = order.shippingAddress?.email;
      let recipientName = order.shippingAddress?.name;

      if (!recipientEmail && order.user) {
        const userDoc = await User.findById(order.user).lean();
        if (userDoc) {
          recipientEmail = userDoc.email;
          recipientName = recipientName || userDoc.name;
        }
      }

      if (recipientEmail && populatedOrder) {
        await sendOrderConfirmationEmail(populatedOrder, {
          email: recipientEmail,
          name: recipientName,
        });
      }
    } catch (emailError) {
      logger.error("Failed to send background order confirmation email", {
        orderId: order._id,
        error: emailError.message,
      });
    }
  })();
}
