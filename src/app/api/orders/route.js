import dbConnect from '@/lib/db';
import Order from '@/models/Order';
import Product from '@/models/Product';
import Settings from '@/models/Settings';
import Cart from '@/models/Cart';
import Coupon from '@/models/Coupon';
import CouponUsage from '@/models/CouponUsage';
import Counter from '@/models/Counter';
import { NextResponse } from 'next/server';
import { getFullUserFromRequest, isAdmin, getUserFromRequest } from '@/lib/auth';
import logger from '@/lib/logger';
import { rateLimit } from '@/lib/rateLimit';
import { checkoutSchema } from '@/lib/validations/order';
import { finalizeOrderPlacement } from '@/lib/orderFulfillment';

export async function GET(request) {
  try {
    await dbConnect();
    const user = await getFullUserFromRequest(request);
    if (!user) {
      return NextResponse.json({ message: "Not authorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const includeIncomplete = searchParams.get("includeIncomplete") === "true";

    // Only show genuinely placed & cancelled orders (hide incomplete/abandoned payment modal drop-offs)
    const placedFilter = includeIncomplete
      ? {}
      : {
          orderStatus: { $nin: ["Abandoned", "Payment Failed", "Payment Pending"] },
          $nor: [
            {
              razorpayOrderId: { $exists: true, $nin: [null, ""] },
              paymentStatus: "pending",
            },
          ],
        };

    let query = { user: user._id, ...placedFilter };

    if (isAdmin(user)) {
      query = { ...placedFilter };
    } else {
      // Auto-link any previous guest orders with the same email
      await Order.updateMany(
        {
          $or: [{ user: { $exists: false } }, { user: null }],
          "shippingAddress.email": user.email,
        },
        { $set: { user: user._id } }
      );
    }

    const orders = await Order.find(query)
      .populate("items.product")
      .populate("user", "name email")
      .sort({ createdAt: -1 })
      .lean();

    return NextResponse.json(orders);
  } catch (error) {
    logger.error("Failed to fetch orders", { error: error.message, stack: error.stack });
    return NextResponse.json({ message: "Server error", error: error.message }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    // 1. Rate Limiting (Max 5 orders per minute per IP to prevent spam/card testing)
    const rateLimitResponse = rateLimit(request, 5, 60000);
    if (rateLimitResponse) return rateLimitResponse;

    await dbConnect();
    const userPayload = await getUserFromRequest(request);
    if (!userPayload) {
      return NextResponse.json({ message: "Unauthorized. Please login to place an order." }, { status: 401 });
    }
    
    // Parse JSON
    const rawBody = await request.json();

    // 2. Schema Validation
    const validation = checkoutSchema.safeParse(rawBody);
    if (!validation.success) {
         return NextResponse.json(
            { message: "Validation failed", errors: validation.error.format() }, 
            { status: 400 }
         );
    }
    
    const body = validation.data;
    
    let items = [];
    const userId = userPayload ? userPayload.userId : null;

    // Priority: Use items from request body (Client-side cart source of truth)
    if (body.items && body.items.length > 0) {
      items = body.items.map((i) => ({
        product: i.product,
        quantity: i.quantity,
        variant: i.variant,
        price: i.price,
        isPreBook: i.isPreBook || false,
        preBookDeliveryDate: i.isPreBook ? new Date(Date.now() + 10 * 24 * 60 * 60 * 1000) : null
      }));
    } 
    // Fallback: Check Server-side DB cart if body items missing (Legacy/Backup)
    else if (userId) {
      const cart = await Cart.findOne({ user: userId }).populate("items.product");
      if (cart && cart.items.length > 0) {
        items = cart.items.map((i) => ({
          product: i.product._id,
          quantity: i.quantity,
          variant: i.variant,
          price: i.product.price,
          isPreBook: i.product.isPreBook || false,
          preBookDeliveryDate: i.product.isPreBook ? new Date(Date.now() + 10 * 24 * 60 * 60 * 1000) : null
        }));
        
        // Clear server cart
        cart.items = [];
        await cart.save();
      }
    }

    if (items.length === 0) {
       return NextResponse.json({ message: "Cart is empty" }, { status: 400 });
    }

    // --- Validate Payment Method against Store Settings ---
    const settingsDoc = await Settings.findOne().lean();
    const paymentMethod = body.paymentMethod || "COD";
    const enabledMethods = settingsDoc?.paymentMethods || { cod: true, online: true, upi: true };

    if (
      (paymentMethod === "COD" && enabledMethods.cod === false) ||
      ((paymentMethod === "Online" || paymentMethod === "Razorpay") && enabledMethods.online === false) ||
      (paymentMethod === "UPI" && enabledMethods.upi === false)
    ) {
      return NextResponse.json(
        { message: `${paymentMethod} payment method is currently unavailable` },
        { status: 400 }
      );
    }

    // --- Server-Side Stock Validation & Authoritative Pricing ---
    const verifiedItems = [];
    for (const item of items) {
      const product = await Product.findById(item.product);
      if (!product) {
        return NextResponse.json({ message: `Product not found` }, { status: 400 });
      }

      let targetVariant = null;
      if (product.hasVariants && item.variant) {
        const validKeys = ['color', 'size', 'length', 'age', 'nSize', 'withBlouse', 'blouseMeter', 'silkType'];
        targetVariant = product.variants.find(v => {
          return validKeys.every(k => {
            if (item.variant[k] !== undefined && item.variant[k] !== null && item.variant[k] !== "") {
              return v[k] === item.variant[k];
            }
            return true;
          });
        });
        
        if (!targetVariant) {
          return NextResponse.json({ message: `Variant not found for product ${product.name}` }, { status: 400 });
        }
      }

      const isPreBookItem = Boolean(
        item.isPreBook && (targetVariant?.isPreBook || product.isPreBook)
      );

      if (!isPreBookItem) {
        if (targetVariant) {
          if (targetVariant.stock < item.quantity) {
            return NextResponse.json({ 
              message: `Insufficient stock for product ${product.name} (${targetVariant.color || ''} ${targetVariant.size || ''}). Available: ${targetVariant.stock}` 
            }, { status: 400 });
          }
        } else if (product.stock < item.quantity) {
          return NextResponse.json({ 
            message: `Insufficient stock for product ${product.name}. Available: ${product.stock}` 
          }, { status: 400 });
        }
      }

      // Compute authoritative server-side price (never trust client-submitted price)
      const authoritativePrice = isPreBookItem
        ? Number(targetVariant?.preBookPrice || product.preBookPrice || targetVariant?.price || product.price)
        : Number(targetVariant?.price ?? product.price);

      verifiedItems.push({
        ...item,
        price: authoritativePrice,
        isPreBook: isPreBookItem,
        preBookDeliveryDate: isPreBookItem ? new Date(Date.now() + 10 * 24 * 60 * 60 * 1000) : null,
      });
    }

    items = verifiedItems;
    let totalAmount = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
    
    // --- Server-Side Coupon Validation & Discount Calculation ---
    let discountAmount = 0;
    let usedCoupon = null;
    const couponCode = body.paymentInfo?.couponCode;

    if (couponCode) {
        const coupon = await Coupon.findOne({ code: couponCode.toUpperCase(), isActive: true });
        
        if (coupon) {
            // 1. Check Expiry
            if (coupon.expiryDate && new Date() > new Date(coupon.expiryDate)) {
                 return NextResponse.json({ message: "Coupon has expired" }, { status: 400 });
            }

            // 2. Check Global Usage Limit
            if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) {
                 return NextResponse.json({ message: "Coupon global usage limit reached" }, { status: 400 });
            }

            // 3. Check User Usage (One-time use)
            if (userId) {
                const usage = await CouponUsage.findOne({ userId, couponCode: coupon.code });
                if (usage) {
                    return NextResponse.json({ message: "You have already used this coupon" }, { status: 400 });
                }
            }

            // 4. Check Min Order Amount
            if (totalAmount < coupon.minOrderAmount) {
                 return NextResponse.json({ message: `Minimum order of ${coupon.minOrderAmount} required for this coupon` }, { status: 400 });
            }

            // 5. Calculate Discount
            if (coupon.discountType === 'percentage') {
                discountAmount = (totalAmount * coupon.value) / 100;
                if (coupon.maxDiscountAmount) {
                    discountAmount = Math.min(discountAmount, coupon.maxDiscountAmount);
                }
            } else {
                discountAmount = coupon.value;
            }

            // Cap discount at total amount
            discountAmount = Math.min(discountAmount, totalAmount);
            usedCoupon = coupon;
        } else {
            // Coupon provided but invalid/not found
            return NextResponse.json({ message: "Invalid coupon code" }, { status: 400 });
        }
    }
    
    // --- Generate Sequential Order ID ---
    let orderId = `GRY-ORD-${Date.now().toString().slice(-6)}`; // Fallback
    try {
        const counter = await Counter.findOneAndUpdate(
            { id: 'orderNumber' },
            { $inc: { seq: 1 } },
            { new: true, upsert: true }
        );
        const sequence = counter.seq.toString().padStart(5, '0');
        orderId = `GRY-ORD-${sequence}`;
    } catch (counterError) {
        logger.error("Failed to generate sequential orderId", { error: counterError.message });
    }

    // Calculate final total server-side from Store Settings
    const shippingCharge = Number(settingsDoc?.shippingCharge || 0);
    const taxRate = Number(settingsDoc?.taxRate || 0);
    const taxAmount = Number(((totalAmount * taxRate) / 100).toFixed(2));
    const finalAmount = Math.max(0, Number((totalAmount - discountAmount + shippingCharge + taxAmount).toFixed(2)));

    const isPreBook = items.some(i => i.isPreBook);
    const preBookDeliveryDate = isPreBook ? new Date(Date.now() + 10 * 24 * 60 * 60 * 1000) : null;

    const awaitsPaymentCompletion = paymentMethod !== "COD";

    const order = await new Order({
      orderId,
      user: userId,
      items,
      isPreBook,
      preBookDeliveryDate,
      totalAmount: finalAmount,
      shippingCharge: shippingCharge,
      taxAmount: taxAmount,
      discountAmount: discountAmount,
      couponCode: usedCoupon ? usedCoupon.code : null,
      transactionId: body.paymentInfo?.transactionId,
      razorpayOrderId: body.paymentInfo?.razorpayOrderId,
      paymentMethod,
      shippingAddress: body.shippingAddress,
      paymentStatus: "pending",
      // COD orders are placed immediately (Pending confirmation).
      // Online/UPI orders stay in "Payment Pending" until verified or UTR submitted,
      // so cancelled payment popups never clutter the Admin Orders dashboard.
      orderStatus: awaitsPaymentCompletion ? "Payment Pending" : "Pending",
    }).save();

    // Only finalize stock, coupons, emails & admin alerts immediately for COD.
    // Online/UPI orders finalize in /api/payment/verification or /api/payment/upi-confirm.
    if (!awaitsPaymentCompletion) {
      await finalizeOrderPlacement(order);
    }

    return NextResponse.json(order, { status: 201 });
  } catch (error) {
    return NextResponse.json({ message: "Server error", error: error.message }, { status: 500 });
  }
}
