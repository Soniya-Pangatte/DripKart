import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Minus, Plus, Trash2 } from "lucide-react";
import { formatAmount, parsePrice, useCartStore } from "@/lib/cartStore";

export default function CartPage() {
  const cart = useCartStore((state) => state.cart);
  const increaseQty = useCartStore((state) => state.increaseQty);
  const decreaseQty = useCartStore((state) => state.decreaseQty);
  const removeFromCart = useCartStore((state) => state.removeFromCart);
  const clearCart = useCartStore((state) => state.clearCart);

  const [statusMessage, setStatusMessage] = useState(null);
  const timerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  const showStatus = (message) => {
    setStatusMessage(message);
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }
    timerRef.current = setTimeout(() => {
      setStatusMessage(null);
    }, 3000);
  };

  const handleRemove = (item) => {
    removeFromCart(item.id);
    showStatus(`Removed "${item.name}" from your cart.`);
  };

  const handleClear = () => {
    clearCart();
    showStatus("Your cart has been cleared.");
  };

  const totalItems = cart.reduce((sum, item) => sum + item.qty, 0);
  const total = cart.reduce(
    (sum, item) => sum + parsePrice(item.price) * item.qty,
    0
  );

  return (
    <main className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)] antialiased px-4 sm:px-6 lg:px-8 py-20">
      <div className="max-w-7xl mx-auto w-full">
        <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-2 mb-10">
          <h1 className="text-4xl font-serif font-light text-[var(--text-primary)]">
            Your Cart
          </h1>
          {cart.length > 0 && (
            <p className="text-sm text-[var(--text-secondary)]">
              {totalItems} {totalItems === 1 ? "item" : "items"}
            </p>
          )}
        </div>

        {statusMessage && (
          <div
            role="status"
            className="mb-6 flex items-center justify-between rounded-2xl border border-[var(--border-primary)] bg-[var(--surface-card)] px-5 py-3.5 text-sm text-[var(--text-primary)] shadow-[var(--shadow-soft)]"
          >
            <span>{statusMessage}</span>
            <button
              type="button"
              onClick={() => setStatusMessage(null)}
              className="text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] ml-4"
            >
              Dismiss
            </button>
          </div>
        )}

        <div className="space-y-8">
          {cart.length === 0 ? (
            <div className="text-center py-20 rounded-3xl border border-[var(--border-primary)] bg-[var(--surface-card)] shadow-[var(--shadow-soft)]">
              <p className="text-[var(--text-muted)] text-lg mb-6">Your cart is currently empty.</p>
              <Link to="/shop">
                <button className="luxury-button-primary">Continue Shopping</button>
              </Link>
            </div>
          ) : (
            <>
              <div className="space-y-4">
                {cart.map((item) => {
                  const unitPrice = parsePrice(item.price);
                  const itemSubtotal = unitPrice * item.qty;

                  return (
                    <div
                      key={item.id}
                      className="flex flex-col lg:flex-row items-start lg:items-center justify-between border border-[var(--border-primary)] bg-[var(--surface-card)] p-6 rounded-3xl shadow-[var(--shadow-soft)] gap-6"
                    >
                      <div className="flex items-center gap-6">
                        <Link to={`/product/${item.productId ?? item.id}`} className="shrink-0">
                          <img
                            src={item.image}
                            alt={item.name}
                            loading="lazy"
                            decoding="async"
                            className="w-24 h-24 object-cover rounded-3xl border border-[var(--border-primary)]"
                          />
                        </Link>
                        <div className="space-y-1.5">
                          <Link
                            to={`/product/${item.productId ?? item.id}`}
                            className="hover:underline underline-offset-4"
                          >
                            <h2 className="font-serif font-medium text-lg text-[var(--text-primary)]">
                              {item.name}
                            </h2>
                          </Link>

                          {(item.color || item.size) && (
                            <div className="flex flex-wrap gap-2 text-xs text-[var(--text-secondary)]">
                              {item.color && (
                                <span className="rounded-full bg-[var(--surface-input)] border border-[var(--border-primary)] px-2.5 py-0.5">
                                  Color: {item.color}
                                </span>
                              )}
                              {item.size && (
                                <span className="rounded-full bg-[var(--surface-input)] border border-[var(--border-primary)] px-2.5 py-0.5">
                                  Size: {item.size}
                                </span>
                              )}
                            </div>
                          )}

                          <p className="text-sm text-[var(--text-secondary)]">
                            ₹{formatAmount(unitPrice)} each
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-6 w-full lg:w-auto">
                        {/* Quantity Controls */}
                        <div className="inline-flex items-center rounded-2xl border border-[var(--border-primary)] bg-[var(--surface-input)] p-1">
                          <button
                            type="button"
                            onClick={() => decreaseQty(item.id)}
                            disabled={item.qty <= 1}
                            aria-label={`Decrease quantity of ${item.name}`}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-[var(--text-primary)] transition hover:bg-[var(--btn-secondary-hover)] disabled:opacity-40 disabled:cursor-not-allowed"
                          >
                            <Minus className="h-4 w-4" />
                          </button>
                          <span
                            aria-label="Quantity"
                            className="min-w-[2.5rem] text-center text-sm font-medium text-[var(--text-primary)]"
                          >
                            {item.qty}
                          </span>
                          <button
                            type="button"
                            onClick={() => increaseQty(item.id)}
                            aria-label={`Increase quantity of ${item.name}`}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-[var(--text-primary)] transition hover:bg-[var(--btn-secondary-hover)]"
                          >
                            <Plus className="h-4 w-4" />
                          </button>
                        </div>

                        {/* Item Subtotal */}
                        <p className="text-base font-medium text-[var(--text-primary)] min-w-[88px] text-right">
                          ₹{formatAmount(itemSubtotal)}
                        </p>

                        {/* Remove Action */}
                        <button
                          type="button"
                          onClick={() => handleRemove(item)}
                          className="inline-flex items-center gap-1.5 text-sm font-medium text-red-700 hover:text-red-900 transition underline underline-offset-4"
                        >
                          <Trash2 className="h-4 w-4" />
                          Remove
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="mt-12 border-t border-[var(--border-primary)] pt-8 flex flex-col lg:flex-row items-center justify-between gap-6">
                <div>
                  <p className="text-sm text-[var(--text-secondary)] mb-1">
                    Subtotal ({totalItems} {totalItems === 1 ? "item" : "items"})
                  </p>
                  <h2 className="text-2xl font-serif font-medium text-[var(--text-primary)]">
                    Total: ₹{formatAmount(total)}
                  </h2>
                </div>

                <div className="flex flex-col sm:flex-row gap-4 w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={handleClear}
                    className="luxury-button-secondary w-full sm:w-auto"
                  >
                    Clear Cart
                  </button>

                  <Link to="/checkout" className="w-full sm:w-auto">
                    <button className="luxury-button-primary w-full">Checkout</button>
                  </Link>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </main>
  );
}

