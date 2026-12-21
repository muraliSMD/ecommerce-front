"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import {
  FiSearch,
  FiFilter,
  FiCheckCircle,
  FiClock,
  FiShoppingBag,
  FiX,
  FiUser,
  FiMapPin,
  FiMail,
  FiPhone,
  FiTrash2,
  FiArrowRight,
} from "react-icons/fi";
import { SectionLoader } from "@/components/Loader";
import Image from "next/image";
import Link from "next/link";
import { useState, useMemo } from "react";
import toast from "react-hot-toast";
import { useSettingsStore } from "@/store/settingsStore";
import ConfirmationModal from "@/components/ConfirmationModal";

const ORDER_STATUS_TABS = [
  { value: "All", label: "All Orders", dot: "bg-gray-400" },
  { value: "Placed", label: "Placed", dot: "bg-amber-500", attention: true },
  { value: "Confirmed", label: "Confirmed", dot: "bg-teal-500" },
  { value: "Processing", label: "Processing", dot: "bg-blue-500" },
  { value: "Shipped", label: "Shipped", dot: "bg-purple-500" },
  { value: "Delivered", label: "Delivered", dot: "bg-green-600" },
  { value: "Cancellation Requested", label: "Cancel Req.", dot: "bg-rose-500", attention: true },
  { value: "Cancelled", label: "Cancelled", dot: "bg-red-500" },
  { value: "Return Requested", label: "Return Req.", dot: "bg-orange-500", attention: true },
  { value: "Returned", label: "Returned", dot: "bg-orange-700" },
];

const STATUS_BADGE_CLASSES = {
  Pending: "bg-amber-50 text-amber-700",
  Paid: "bg-amber-50 text-amber-700",
  Confirmed: "bg-teal-50 text-teal-700",
  Processing: "bg-blue-50 text-blue-600",
  Shipped: "bg-purple-50 text-purple-600",
  Delivered: "bg-green-50 text-green-600",
  Completed: "bg-green-50 text-green-600",
  "Cancellation Requested": "bg-rose-50 text-rose-600",
  Cancelled: "bg-red-50 text-red-600",
  "Return Requested": "bg-orange-50 text-orange-600",
  Returned: "bg-orange-100 text-orange-700",
};

const NEXT_STAGE_MAP = {
  Pending: { nextStatus: "Confirmed", label: "Confirm Order", color: "bg-teal-600 hover:bg-teal-700" },
  Paid: { nextStatus: "Confirmed", label: "Confirm Order", color: "bg-teal-600 hover:bg-teal-700" },
  Confirmed: { nextStatus: "Processing", label: "Start Processing", color: "bg-blue-600 hover:bg-blue-700" },
  Processing: { nextStatus: "Shipped", label: "Mark Shipped", color: "bg-purple-600 hover:bg-purple-700" },
  Shipped: { nextStatus: "Delivered", label: "Mark Delivered", color: "bg-green-600 hover:bg-green-700" },
};

function getDisplayStatus(status) {
  if (!status || status === "Pending" || status === "Paid") return "Placed";
  return status;
}

export default function AdminOrders() {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [typeFilter, setTypeFilter] = useState("All");
  const [orderToDelete, setOrderToDelete] = useState(null);
  const formatPrice = useSettingsStore((state) => state.formatPrice);

  const { data: orders, isLoading } = useQuery({
    queryKey: ["admin-orders"],
    queryFn: async () => {
      const { data } = await api.get("/orders");
      return data;
    },
  });

  const updateStatusMutation = useMutation({
    mutationFn: async ({ id, status }) => {
      await api.put(`/orders/${id}`, { orderStatus: status });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-orders"] });
      toast.success("Order status updated");
    },
    onError: () => {
      toast.error("Failed to update status");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id) => {
      await api.delete(`/orders/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-orders"] });
      setOrderToDelete(null);
      toast.success("Order deleted successfully");
    },
    onError: () => {
      toast.error("Failed to delete order");
    },
  });

  // Orders filtered by search + order type (used to compute accurate tab counts)
  const baseFilteredOrders = useMemo(() => {
    if (!orders) return [];
    const term = searchTerm.trim().toLowerCase();
    return orders.filter((o) => {
      // Defensive client-side guard: only show genuinely placed & cancelled orders
      if (["Abandoned", "Payment Failed", "Payment Pending"].includes(o.orderStatus)) {
        return false;
      }

      const matchesSearch =
        !term ||
        o.orderId?.toLowerCase().includes(term) ||
        o._id.toLowerCase().includes(term) ||
        o.shippingAddress?.name?.toLowerCase().includes(term) ||
        o.transactionId?.toLowerCase().includes(term);

      const isPreBookOrder = o.isPreBook || o.items?.some((item) => item.isPreBook);
      const matchesType =
        typeFilter === "All" ||
        (typeFilter === "Pre-book" && isPreBookOrder) ||
        (typeFilter === "Standard" && !isPreBookOrder);

      return matchesSearch && matchesType;
    });
  }, [orders, searchTerm, typeFilter]);

  // Count per status tab
  const statusCounts = useMemo(() => {
    const counts = { All: baseFilteredOrders.length };
    for (const o of baseFilteredOrders) {
      const key = getDisplayStatus(o.orderStatus);
      counts[key] = (counts[key] || 0) + 1;
    }
    return counts;
  }, [baseFilteredOrders]);

  const filteredOrders = useMemo(() => {
    if (statusFilter === "All") return baseFilteredOrders;
    return baseFilteredOrders.filter((o) => getDisplayStatus(o.orderStatus) === statusFilter);
  }, [baseFilteredOrders, statusFilter]);

  if (isLoading) return <SectionLoader className="min-h-[60vh]" />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl md:text-4xl font-display font-bold text-gray-900">Orders</h1>
          <p className="text-gray-500 mt-1.5">
            Showing placed and cancelled orders — confirm, process, ship, and deliver.
          </p>
        </div>

        {/* Order Type Segmented Pill */}
        <div className="inline-flex bg-white p-1 rounded-2xl border border-gray-200/80 shadow-xs self-start">
          {["All", "Standard", "Pre-book"].map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => setTypeFilter(type)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                typeFilter === type
                  ? "bg-gray-900 text-white shadow-sm"
                  : "text-gray-500 hover:text-gray-900"
              }`}
            >
              {type}
            </button>
          ))}
        </div>
      </div>

      {/* Search & Status Tabs */}
      <div className="bg-white p-4 md:p-5 rounded-3xl shadow-xl shadow-black/5 border border-gray-100 space-y-4">
        <div className="relative">
          <FiSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search orders by Order ID, customer name, or UTR..."
            className="w-full pl-12 pr-10 py-3 bg-gray-50 rounded-2xl border border-gray-100 focus:border-primary/30 focus:bg-white transition-all outline-none text-sm"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-gray-400 hover:text-gray-700 rounded-full hover:bg-gray-200/60"
              aria-label="Clear search"
            >
              <FiX size={14} />
            </button>
          )}
        </div>

        {/* Status Tabs */}
        <div
          role="tablist"
          aria-label="Filter orders by status"
          className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-hide"
        >
          {ORDER_STATUS_TABS.map((tab) => {
            const count = statusCounts[tab.value] || 0;
            const isActive = statusFilter === tab.value;
            const showAttention = tab.attention && count > 0 && !isActive;

            return (
              <button
                key={tab.value}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setStatusFilter(tab.value)}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all flex-shrink-0 border ${
                  isActive
                    ? "bg-gray-900 text-white border-gray-900 shadow-md shadow-gray-900/15"
                    : showAttention
                    ? "bg-amber-50/70 text-gray-800 border-amber-200 hover:bg-amber-50"
                    : "bg-gray-50/80 text-gray-600 border-gray-200/70 hover:bg-gray-100 hover:text-gray-900"
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full flex-shrink-0 ${
                    isActive ? "bg-white" : tab.dot
                  }`}
                />
                <span>{tab.label}</span>
                <span
                  className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold leading-none ${
                    isActive
                      ? "bg-white/20 text-white"
                      : count > 0
                      ? "bg-white text-gray-700 border border-gray-200/70"
                      : "bg-gray-200/60 text-gray-400"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6">
        {filteredOrders.map((order) => {
          const nextStage = NEXT_STAGE_MAP[order.orderStatus];
          const displayLabel = getDisplayStatus(order.orderStatus);

          return (
            <div
              key={order._id}
              className="bg-white rounded-[2.5rem] p-6 md:p-8 shadow-xl shadow-black/5 border border-gray-100 overflow-hidden relative max-w-full"
            >
              <div className="flex flex-col lg:flex-row justify-between gap-8">
                {/* Order Info */}
                <div className="space-y-6 flex-grow">
                  <div className="flex items-center gap-4">
                    <div className="bg-surface p-4 rounded-2xl text-gray-400">
                      <FiShoppingBag size={24} />
                    </div>
                    <div>
                      <Link
                        href={`/admin/orders/${order._id}`}
                        className="hover:underline hover:text-primary transition-colors"
                      >
                        <h3 className="font-mono text-sm text-gray-400">
                          Order #{order.orderId || order._id.slice(-8).toUpperCase()}
                        </h3>
                      </Link>
                      <div className="flex flex-wrap items-center gap-2.5 mt-1">
                        <span
                          className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                            STATUS_BADGE_CLASSES[order.orderStatus] ||
                            "bg-amber-50 text-amber-700"
                          }`}
                        >
                          {displayLabel}
                        </span>
                        <span
                          className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                            order.paymentStatus === "Paid"
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : "bg-gray-100 text-gray-600"
                          }`}
                        >
                          {order.paymentMethod} • {order.paymentStatus}
                        </span>
                        {(order.isPreBook || order.items?.some((item) => item.isPreBook)) && (
                          <span className="bg-primary/10 text-primary text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-widest border border-primary/20">
                            Pre-book
                          </span>
                        )}
                        {order.paymentMethod === "UPI" &&
                          !order.razorpayOrderId &&
                          order.paymentStatus === "pending" && (
                            <span className="bg-amber-100 text-amber-800 text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-wider border border-amber-200">
                              {order.transactionId ? "UPI Verify UTR" : "UPI Awaiting UTR"}
                            </span>
                          )}
                        <span className="text-xs text-gray-400 flex items-center gap-1">
                          <FiClock size={14} /> {new Date(order.createdAt).toLocaleString()}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 pt-4 border-t border-gray-50">
                    <div className="space-y-2">
                      <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                        Customer
                      </p>
                      <div className="flex items-center gap-2 text-sm">
                        <FiUser className="text-primary" />
                        <span className="font-bold">{order.shippingAddress?.name || "Guest"}</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-gray-500">
                        <FiMail className="text-gray-300" />
                        <span className="truncate">
                          {order.shippingAddress?.email || order.user?.email || "No email"}
                        </span>
                      </div>
                      {order.shippingAddress?.phone && (
                        <div className="flex items-center gap-2 text-sm text-gray-500">
                          <FiPhone className="text-gray-300" />
                          <span>{order.shippingAddress.phone}</span>
                        </div>
                      )}
                    </div>

                    <div className="space-y-2">
                      <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                        Address
                      </p>
                      <div className="flex items-start gap-2 text-sm text-gray-500">
                        <FiMapPin className="text-primary mt-0.5 flex-shrink-0" />
                        <p className="leading-relaxed">
                          {order.shippingAddress?.address || order.shippingAddress?.address1},
                          <br />
                          {order.shippingAddress?.city},{" "}
                          {order.shippingAddress?.pincode || order.shippingAddress?.zipCode}
                        </p>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                        Order Total
                      </p>
                      <p className="text-2xl font-display font-bold text-gray-900">
                        {formatPrice(order.totalAmount)}
                      </p>
                      <p className="text-xs text-gray-400">{order.items.length} items</p>
                    </div>
                  </div>
                </div>

                {/* Status Controls */}
                <div className="lg:w-64 flex flex-col justify-center border-t lg:border-t-0 lg:border-l border-gray-50 pt-6 lg:pt-0 lg:pl-8 space-y-3">
                  <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">
                    Fulfillment
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {order.orderStatus === "Cancellation Requested" ? (
                      <>
                        <button
                          onClick={() =>
                            updateStatusMutation.mutate({ id: order._id, status: "Cancelled" })
                          }
                          className="p-3 bg-red-600 text-white rounded-xl hover:bg-red-700 transition-colors flex items-center justify-center gap-2 col-span-2 shadow-lg shadow-red-600/20"
                        >
                          <FiCheckCircle />{" "}
                          <span className="text-[10px] font-bold uppercase">Approve Cancel</span>
                        </button>
                        <button
                          onClick={() =>
                            updateStatusMutation.mutate({ id: order._id, status: "Confirmed" })
                          }
                          className="p-3 bg-white text-gray-600 border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors flex items-center justify-center gap-2 col-span-2"
                        >
                          <FiX />{" "}
                          <span className="text-[10px] font-bold uppercase">Reject Request</span>
                        </button>
                      </>
                    ) : order.orderStatus === "Return Requested" ? (
                      <>
                        <button
                          onClick={() =>
                            updateStatusMutation.mutate({ id: order._id, status: "Returned" })
                          }
                          className="p-3 bg-orange-500 text-white rounded-xl hover:bg-orange-600 transition-colors flex items-center justify-center gap-2 col-span-2 shadow-lg shadow-orange-500/20"
                        >
                          <FiCheckCircle />{" "}
                          <span className="text-[10px] font-bold uppercase">Approve Return</span>
                        </button>
                        <button
                          onClick={() =>
                            updateStatusMutation.mutate({ id: order._id, status: "Delivered" })
                          }
                          className="p-3 bg-white text-gray-600 border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors flex items-center justify-center gap-2 col-span-2"
                        >
                          <FiX />{" "}
                          <span className="text-[10px] font-bold uppercase">Reject Return</span>
                        </button>
                      </>
                    ) : (
                      <>
                        {nextStage && (
                          <button
                            type="button"
                            disabled={updateStatusMutation.isPending}
                            onClick={() =>
                              updateStatusMutation.mutate({
                                id: order._id,
                                status: nextStage.nextStatus,
                              })
                            }
                            className={`col-span-2 p-3 text-white rounded-xl transition-colors flex items-center justify-center gap-2 text-xs font-bold shadow-md disabled:opacity-50 ${nextStage.color}`}
                          >
                            <span>{nextStage.label}</span>
                            <FiArrowRight size={14} />
                          </button>
                        )}
                        <div className="relative col-span-2">
                          <select
                            value={order.orderStatus === "Paid" ? "Pending" : order.orderStatus}
                            onChange={(e) =>
                              updateStatusMutation.mutate({ id: order._id, status: e.target.value })
                            }
                            disabled={
                              order.orderStatus === "Cancelled" ||
                              order.orderStatus === "Delivered"
                            }
                            className={`w-full p-3 rounded-xl appearance-none outline-none font-bold text-xs uppercase tracking-wider border-2 transition-all cursor-pointer ${
                              order.orderStatus === "Pending" || order.orderStatus === "Paid"
                                ? "bg-amber-50 text-amber-700 border-amber-100"
                                : order.orderStatus === "Confirmed"
                                ? "bg-teal-50 text-teal-700 border-teal-100"
                                : order.orderStatus === "Processing"
                                ? "bg-blue-50 text-blue-600 border-blue-100"
                                : order.orderStatus === "Shipped"
                                ? "bg-purple-50 text-purple-600 border-purple-100"
                                : order.orderStatus === "Delivered"
                                ? "bg-green-50 text-green-600 border-green-100"
                                : order.orderStatus === "Cancelled"
                                ? "bg-red-50 text-red-600 border-red-100"
                                : "bg-gray-50 text-gray-600 border-gray-100"
                            }`}
                          >
                            <option value="Pending">Placed</option>
                            <option value="Confirmed">Confirmed</option>
                            <option value="Processing">Processing</option>
                            <option value="Shipped">Shipped</option>
                            <option value="Delivered">Delivered</option>
                            <option value="Cancelled">Cancelled</option>
                          </select>
                          <FiFilter className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none opacity-50 text-gray-600" />
                        </div>
                      </>
                    )}
                    <button
                      onClick={() => setOrderToDelete(order)}
                      className="p-2.5 bg-red-50 text-red-600 rounded-xl hover:bg-red-100 transition-colors flex items-center justify-center gap-2 col-span-2 mt-1"
                    >
                      <FiTrash2 size={14} />{" "}
                      <span className="text-[10px] font-bold uppercase">Delete Order</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Item List */}
              <div className="mt-8 pt-6 border-t border-gray-50">
                <div className="flex gap-4 overflow-x-auto pb-2">
                  {order.items.map((item, i) => (
                    <div
                      key={i}
                      className="flex-shrink-0 flex items-center gap-3 bg-surface p-2 rounded-xl pr-4 border border-gray-50"
                    >
                      <div className="w-10 h-10 rounded-lg overflow-hidden bg-white border border-gray-100 relative">
                        <Image
                          src={
                            item.product?.images?.filter(
                              (img) => typeof img === "string" && img.trim() !== ""
                            )?.[0] ||
                            item.product?.variants?.[0]?.images?.[0] ||
                            "https://images.unsplash.com/photo-1523381210434-271e8be1f52b?q=80&w=2070"
                          }
                          alt={item.product?.name || "Product"}
                          fill
                          className="object-cover"
                        />
                      </div>
                      <div className="text-[10px]">
                        <p className="font-bold text-gray-900 line-clamp-1">
                          {item.product?.name || "Product Deleted"}
                        </p>
                        <p className="text-gray-400">
                          Qty: {item.quantity}
                          {item.variant?.size ? ` • ${item.variant.size}` : ""}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          );
        })}

        {filteredOrders.length === 0 && (
          <div className="p-20 text-center text-gray-400 bg-white rounded-[2.5rem] border border-dashed border-gray-100">
            <FiShoppingBag size={48} className="mx-auto mb-4 opacity-10" />
            <p className="text-lg font-display">
              No {statusFilter === "All" ? "" : `${statusFilter.toLowerCase()} `}orders found.
            </p>
            {statusFilter !== "All" && (
              <button
                type="button"
                onClick={() => setStatusFilter("All")}
                className="mt-4 px-5 py-2 rounded-xl bg-gray-900 text-white text-xs font-bold hover:bg-gray-800 transition-colors"
              >
                View All Orders
              </button>
            )}
          </div>
        )}
      </div>

      {orderToDelete && (
        <ConfirmationModal
          isOpen={!!orderToDelete}
          onClose={() => setOrderToDelete(null)}
          onConfirm={() => deleteMutation.mutate(orderToDelete._id)}
          title="Delete Order"
          message={`Are you sure you want to delete order #${
            orderToDelete.orderId || orderToDelete._id.slice(-8).toUpperCase()
          }? This action cannot be undone.`}
          confirmText={deleteMutation.isPending ? "Deleting..." : "Delete Order"}
          type="danger"
        />
      )}
    </div>
  );
}
