import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { CheckCircle2, Package } from "lucide-react";
import { formatAmount } from "@/lib/cartStore";
import { useAuthStore } from "@/lib/auth";
import {
  fetchOrderById,
  formatOrderDate,
  formatShippingAddress,
} from "@/lib/orders";

export default function OrderConfirmationPage() {
  const { orderId } = useParams();
  const location = useLocation();
  const user = useAuthStore((state) => state.user);

  const initialOrder = location.state?.confirmedOrder || null;
  const [order, setOrder] = useState(
    initialOrder && String(initialOrder.id) === String(orderId)
      ? initialOrder
      : null
  );
  const [loading, setLoading] = useState(!order);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!orderId || !user?.id) return;

    let active = true;
    setLoading(true);
    setError(null);

    fetchOrderById(orderId, user.id)
      .then((fetched) => {
        if (!active) return;
        if (fetched) {
          setOrder(fetched);
        } else if (!initialOrder) {
          setOrder(null);
        }
      })
      .catch((err) => {
        if (active && !initialOrder) {
          setError(err?.message || "Unable to load order confirmation.");
        }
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
          Loading order confirmation...
        </p>
      </main>
    );
  }

  if (error || !order) {
    return (
      <main className="min-h-[70vh] flex items-center justify-center bg-[var(--bg-primary)] text-[var(--text-primary)] px-4 py-20">
        <div className="max-w-lg w-full rounded-3xl border border-[var(--border-primary)] bg-[var(--surface-card)] p-8 text-center shadow-[var(--shadow-soft)] space-y-5">
          <h1 className="text-2xl font-serif font-light text-[var(--text-primary)]">
            Order Confirmation Not Found
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            {error || "We could not find an order matching that ID for your account."}
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
            <Link to="/orders">
              <button type="button" className="luxury-button-primary">
                View My Orders
              </button>
            </Link>
            <Link to="/shop">
              <button type="button" className="luxury-button-secondary">
                Continue Shopping
              </button>
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const items = Array.isArray(order.order_items) ? order.order_items : [];

  return (
    <main className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)] antialiased px-4 sm:px-6 lg:px-8 py-20">
      <div className="max-w-4xl mx-auto space-y-8">
        <div className="rounded-3xl border border-[var(--border-primary)] bg-[var(--surface-card)] p-8 sm:p-10 text-center shadow-[var(--shadow-soft)] space-y-4">
          <div className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700">
            <CheckCircle2 className="h-7 w-7" />
          </div>
          <p className="text-xs uppercase tracking-[0.3em] text-[var(--text-muted)]">
            Order Confirmed
          </p>
          <h1 className="text-3xl sm:text-4xl font-serif font-light text-[var(--text-primary)]">
            Thank you for your order, {order.customer_name}
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Order Number:{" "}
            <span className="font-semibold text-[var(--text-primary)]">
              {order.order_number}
            </span>
          </p>
          <p className="text-xs text-[var(--text-muted)]">
            Placed on {formatOrderDate(order.created_at)}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <section className="rounded-3xl border border-[var(--border-primary)] bg-[var(--surface-card)] p-6 shadow-[var(--shadow-soft)] space-y-3">
            <h2 className="text-lg font-serif font-medium text-[var(--text-primary)] border-b border-[var(--border-primary)] pb-3">
              Shipping Information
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
              Payment & Status
            </h2>
            <div className="flex justify-between text-sm">
              <span className="text-[var(--text-secondary)]">Payment Method</span>
              <span className="font-medium uppercase text-[var(--text-primary)]">
                {order.payment_method === "cod" ? "Cash on Delivery" : order.payment_method}
              </span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-[var(--text-secondary)]">Payment Status</span>
              <span className="font-medium capitalize text-[var(--text-primary)]">
                {order.payment_status}
              </span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-[var(--text-secondary)]">Order Status</span>
              <span className="font-medium capitalize text-[var(--text-primary)]">
                {order.order_status}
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
              Ordered Products
            </h2>
          </div>

          <div className="space-y-4">
            {items.map((item) => (
              <div
                key={item.id || `${item.product_id}-${item.selected_color}-${item.selected_size}`}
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
                    <h3 className="font-serif font-medium text-[var(--text-primary)] truncate">
                      {item.product_name}
                    </h3>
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

        <div className="flex flex-col sm:flex-row justify-center gap-4">
          <Link to="/orders">
            <button type="button" className="luxury-button-primary w-full sm:w-auto">
              View My Orders
            </button>
          </Link>
          <Link to="/shop">
            <button type="button" className="luxury-button-secondary w-full sm:w-auto">
              Continue Shopping
            </button>
          </Link>
        </div>
      </div>
    </main>
  );
}
