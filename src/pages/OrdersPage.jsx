import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Package } from "lucide-react";
import { formatAmount } from "@/lib/cartStore";
import { useAuthStore } from "@/lib/auth";
import { fetchUserOrders, formatOrderDate } from "@/lib/orders";

export default function OrdersPage() {
  const user = useAuthStore((state) => state.user);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!user?.id) return;

    let active = true;
    setLoading(true);
    setError(null);

    fetchUserOrders(user.id)
      .then((data) => {
        if (active) setOrders(data);
      })
      .catch((err) => {
        if (active) setError(err?.message || "Unable to load your order history.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [user?.id]);

  return (
    <main className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)] antialiased px-4 sm:px-6 lg:px-8 py-20">
      <div className="max-w-5xl mx-auto w-full">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-10">
          <div>
            <h1 className="text-4xl font-serif font-light text-[var(--text-primary)]">
              My Orders
            </h1>
            <p className="text-sm text-[var(--text-secondary)] mt-2">
              View your past orders and current fulfillment details.
            </p>
          </div>
          <Link to="/shop">
            <button type="button" className="luxury-button-secondary">
              Continue Shopping
            </button>
          </Link>
        </div>

        {loading ? (
          <div className="py-20 text-center rounded-3xl border border-[var(--border-primary)] bg-[var(--surface-card)]">
            <p className="text-sm uppercase tracking-widest text-[var(--text-secondary)]">
              Loading your orders...
            </p>
          </div>
        ) : error ? (
          <div className="rounded-3xl border border-red-200 bg-red-50 p-8 text-center text-red-800 space-y-3">
            <p className="font-medium">Could not load order history</p>
            <p className="text-sm">{error}</p>
          </div>
        ) : orders.length === 0 ? (
          <div className="text-center py-20 px-6 rounded-3xl border border-[var(--border-primary)] bg-[var(--surface-card)] shadow-[var(--shadow-soft)] space-y-6">
            <div className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-full bg-[var(--surface-input)] border border-[var(--border-primary)] text-[var(--text-muted)]">
              <Package className="h-6 w-6" />
            </div>
            <div className="space-y-2">
              <p className="text-xl font-serif font-light text-[var(--text-primary)]">
                You haven&apos;t placed any orders yet.
              </p>
              <p className="text-sm text-[var(--text-muted)]">
                Explore our collection and place your first order.
              </p>
            </div>
            <Link to="/shop" className="inline-block">
              <button type="button" className="luxury-button-primary">
                Shop Collection
              </button>
            </Link>
          </div>
        ) : (
          <div className="space-y-6">
            {orders.map((order) => {
              const items = Array.isArray(order.order_items) ? order.order_items : [];
              const totalUnits = items.reduce((sum, i) => sum + (i.quantity || 0), 0);

              return (
                <article
                  key={order.id}
                  className="rounded-3xl border border-[var(--border-primary)] bg-[var(--surface-card)] p-6 sm:p-8 shadow-[var(--shadow-soft)] space-y-5"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border-primary)] pb-4">
                    <div>
                      <p className="text-xs uppercase tracking-widest text-[var(--text-muted)]">
                        Order {order.order_number}
                      </p>
                      <p className="text-sm text-[var(--text-secondary)] mt-1">
                        {formatOrderDate(order.created_at)}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="rounded-full bg-[var(--surface-input)] border border-[var(--border-primary)] px-3 py-1 capitalize text-[var(--text-secondary)]">
                        Payment: {order.payment_status}
                      </span>
                      <span className="rounded-full bg-[var(--surface-input)] border border-[var(--border-primary)] px-3 py-1 capitalize text-[var(--text-primary)] font-medium">
                        Status: {order.order_status}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1 min-w-0">
                      <p className="text-sm font-medium text-[var(--text-primary)]">
                        {totalUnits} {totalUnits === 1 ? "item" : "items"}
                      </p>
                      <p className="text-sm text-[var(--text-secondary)] truncate">
                        {items.map((i) => `${i.product_name} (×${i.quantity})`).join(", ") || "Order items"}
                      </p>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-6 shrink-0">
                      <div className="text-left sm:text-right">
                        <p className="text-xs text-[var(--text-muted)]">Total</p>
                        <p className="text-xl font-serif font-medium text-[var(--text-primary)]">
                          ₹{formatAmount(order.total_amount)}
                        </p>
                      </div>

                      <Link
                        to={`/orders/${order.id}`}
                        className="luxury-button-secondary py-2.5 px-4 text-sm inline-flex items-center gap-2"
                      >
                        Details
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}
