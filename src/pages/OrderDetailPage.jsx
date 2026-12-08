import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Package } from "lucide-react";
import { formatAmount } from "@/lib/cartStore";
import { useAuthStore } from "@/lib/auth";
import {
  fetchOrderById,
  formatOrderDate,
  formatShippingAddress,
} from "@/lib/orders";

export default function OrderDetailPage() {
  const { orderId } = useParams();
  const user = useAuthStore((state) => state.user);

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!orderId || !user?.id) return;

    let active = true;
    setLoading(true);
    setError(null);

    fetchOrderById(orderId, user.id)
      .then((data) => {
        if (active) setOrder(data);
      })
      .catch((err) => {
        if (active) setError(err?.message || "Unable to load order details.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [orderId, user?.id]);

  if (loading) {
    return (
      <main className="min-h-[70vh] flex items-center justify-center bg-[var(--bg-primary)] text-[var(--text-primary)] px-4">
        <p className="text-sm uppercase tracking-widest text-[var(--text-secondary)]">
          Loading order details...
        </p>
      </main>
    );
  }

  if (error || !order) {
    return (
      <main className="min-h-[70vh] flex items-center justify-center bg-[var(--bg-primary)] text-[var(--text-primary)] px-4 py-20">
        <div className="max-w-lg w-full rounded-3xl border border-[var(--border-primary)] bg-[var(--surface-card)] p-8 text-center shadow-[var(--shadow-soft)] space-y-5">
          <h1 className="text-2xl font-serif font-light text-[var(--text-primary)]">
            Order Not Found
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            {error || "This order does not exist or you do not have permission to view it."}
          </p>
          <Link to="/orders" className="inline-block">
            <button type="button" className="luxury-button-primary">
              Back to My Orders
            </button>
          </Link>
        </div>
      </main>
    );
  }

  const items = Array.isArray(order.order_items) ? order.order_items : [];

  return (
    <main className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)] antialiased px-4 sm:px-6 lg:px-8 py-20">
      <div className="max-w-4xl mx-auto space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <Link
            to="/orders"
            className="inline-flex items-center gap-2 text-sm font-medium text-[var(--text-primary)] hover:underline underline-offset-4"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to My Orders
          </Link>
          <p className="text-xs text-[var(--text-muted)]">
            Placed on {formatOrderDate(order.created_at)}
          </p>
        </div>

        <div className="rounded-3xl border border-[var(--border-primary)] bg-[var(--surface-card)] p-6 sm:p-8 shadow-[var(--shadow-soft)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-widest text-[var(--text-muted)]">
              Order Number
            </p>
            <h1 className="text-2xl sm:text-3xl font-serif font-light text-[var(--text-primary)] mt-1">
              {order.order_number}
            </h1>
          </div>

          <div className="flex flex-wrap gap-2 text-xs">
            <span className="rounded-full bg-[var(--surface-input)] border border-[var(--border-primary)] px-3 py-1.5 capitalize text-[var(--text-secondary)]">
              Payment: {order.payment_status}
            </span>
            <span className="rounded-full bg-[var(--surface-input)] border border-[var(--border-primary)] px-3 py-1.5 capitalize text-[var(--text-primary)] font-medium">
              Status: {order.order_status}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <section className="rounded-3xl border border-[var(--border-primary)] bg-[var(--surface-card)] p-6 shadow-[var(--shadow-soft)] space-y-3">
            <h2 className="text-lg font-serif font-medium text-[var(--text-primary)] border-b border-[var(--border-primary)] pb-3">
              Customer & Shipping
            </h2>
            <p className="text-sm font-medium text-[var(--text-primary)]">
              {order.customer_name}
            </p>
            <p className="text-sm text-[var(--text-secondary)]">{order.email}</p>
            <p className="text-sm text-[var(--text-secondary)]">{order.phone}</p>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed pt-1">
              {formatShippingAddress(order.shipping_address)}
            </p>
          </section>

          <section className="rounded-3xl border border-[var(--border-primary)] bg-[var(--surface-card)] p-6 shadow-[var(--shadow-soft)] space-y-3">
            <h2 className="text-lg font-serif font-medium text-[var(--text-primary)] border-b border-[var(--border-primary)] pb-3">
              Payment Summary
            </h2>
            <div className="flex justify-between text-sm">
              <span className="text-[var(--text-secondary)]">Payment Method</span>
              <span className="font-medium text-[var(--text-primary)]">
                {order.payment_method === "cod" ? "Cash on Delivery" : order.payment_method}
              </span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-[var(--text-secondary)]">Subtotal</span>
              <span className="text-[var(--text-primary)]">
                ₹{formatAmount(order.subtotal)}
              </span>
            </div>
            <div className="flex justify-between text-base pt-3 border-t border-[var(--border-primary)]">
              <span className="font-medium text-[var(--text-primary)]">Total Amount</span>
              <span className="font-serif font-medium text-xl text-[var(--text-primary)]">
                ₹{formatAmount(order.total_amount)}
              </span>
            </div>
          </section>
        </div>

        <section className="rounded-3xl border border-[var(--border-primary)] bg-[var(--surface-card)] p-6 sm:p-8 shadow-[var(--shadow-soft)] space-y-5">
          <div className="flex items-center gap-2 border-b border-[var(--border-primary)] pb-3">
            <Package className="h-5 w-5 text-[var(--text-secondary)]" />
            <h2 className="text-lg font-serif font-medium text-[var(--text-primary)]">
              Items ({items.length})
            </h2>
          </div>

          <div className="space-y-4">
            {items.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-4 border border-[var(--border-primary)] bg-[var(--bg-primary)] p-4 rounded-2xl"
              >
                <div className="flex items-center gap-4 min-w-0">
                  {item.product_image && (
                    <img
                      src={item.product_image}
                      alt={item.product_name}
                      className="h-16 w-16 rounded-xl object-cover border border-[var(--border-primary)] shrink-0"
                    />
                  )}
                  <div className="min-w-0">
                    <Link
                      to={`/product/${item.product_id}`}
                      className="font-serif font-medium text-[var(--text-primary)] hover:underline underline-offset-4 block truncate"
                    >
                      {item.product_name}
                    </Link>
                    {(item.selected_color || item.selected_size) && (
                      <p className="text-xs text-[var(--text-muted)] mt-0.5">
                        {[item.selected_color, item.selected_size].filter(Boolean).join(" • ")}
                      </p>
                    )}
                    <p className="text-xs text-[var(--text-secondary)] mt-1">
                      ₹{formatAmount(item.unit_price)} × {item.quantity}
                    </p>
                  </div>
                </div>

                <p className="font-medium text-[var(--text-primary)] shrink-0">
                  ₹{formatAmount(item.subtotal)}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
