import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Heart, ShoppingBag, Trash2 } from "lucide-react";
import { formatAmount, useCartStore } from "@/lib/cartStore";
import { useWishlistStore } from "@/lib/wishlistStore";

export default function WishlistPage() {
  const wishlist = useWishlistStore((state) => state.wishlist);
  const removeFromWishlist = useWishlistStore((state) => state.removeFromWishlist);
  const clearWishlist = useWishlistStore((state) => state.clearWishlist);
  const addToCart = useCartStore((state) => state.addToCart);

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
    removeFromWishlist(item.id);
    showStatus(`Removed "${item.name}" from your wishlist.`);
  };

  const handleAddToCart = (item) => {
    addToCart({
      productId: item.id,
      name: item.name,
      price: item.price,
      image: item.image,
      color: null,
      size: null,
    });
    showStatus(`Added "${item.name}" to your cart.`);
  };

  const handleClear = () => {
    clearWishlist();
    showStatus("Your wishlist has been cleared.");
  };

  return (
    <main className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)] antialiased px-4 sm:px-6 lg:px-8 py-20">
      <div className="max-w-7xl mx-auto w-full">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-10">
          <div>
            <h1 className="text-4xl font-serif font-light text-[var(--text-primary)]">
              Your Wishlist
            </h1>
            {wishlist.length > 0 && (
              <p className="text-sm text-[var(--text-secondary)] mt-2">
                {wishlist.length} {wishlist.length === 1 ? "saved item" : "saved items"}
              </p>
            )}
          </div>

          <div className="flex items-center gap-3">
            {wishlist.length > 0 && (
              <button
                type="button"
                onClick={handleClear}
                className="luxury-button-secondary"
              >
                Clear Wishlist
              </button>
            )}
            <Link to="/shop">
              <button type="button" className="luxury-button-secondary">
                Continue Shopping
              </button>
            </Link>
          </div>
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

        {wishlist.length === 0 ? (
          <div className="text-center py-20 px-6 rounded-3xl border border-[var(--border-primary)] bg-[var(--surface-card)] shadow-[var(--shadow-soft)] space-y-6">
            <div className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-full bg-[var(--surface-input)] border border-[var(--border-primary)] text-[var(--text-muted)]">
              <Heart className="h-6 w-6" />
            </div>
            <div className="space-y-2">
              <p className="text-xl font-serif font-light text-[var(--text-primary)]">
                Your wishlist is currently empty.
              </p>
              <p className="text-sm text-[var(--text-muted)]">
                Save your favorite pieces while browsing to revisit them anytime.
              </p>
            </div>
            <Link to="/shop" className="inline-block">
              <button type="button" className="luxury-button-primary">
                Continue Shopping
              </button>
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {wishlist.map((item) => (
              <article
                key={String(item.id)}
                className="luxury-card p-5 flex flex-col justify-between h-full"
              >
                <div className="space-y-4">
                  {item.category && (
                    <span className="inline-block rounded-full bg-[var(--surface-input)] px-3 py-1 text-[0.65rem] uppercase tracking-[0.2em] font-medium text-[var(--text-secondary)] border border-[var(--border-primary)]">
                      {item.category}
                    </span>
                  )}

                  <Link
                    to={`/product/${item.id}`}
                    className="block overflow-hidden rounded-xl bg-[var(--bg-section)] aspect-4/5 border border-[var(--border-primary)]"
                  >
                    <img
                      src={item.image}
                      alt={item.name}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover transition-transform duration-700 ease-out hover:scale-105"
                    />
                  </Link>

                  <div className="space-y-1">
                    <Link
                      to={`/product/${item.id}`}
                      className="hover:underline underline-offset-4"
                    >
                      <h2 className="text-lg font-serif font-medium text-[var(--text-primary)] leading-snug">
                        {item.name}
                      </h2>
                    </Link>
                    <p className="text-sm font-medium text-[var(--text-secondary)]">
                      ₹{formatAmount(item.price)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 pt-5">
                  <button
                    type="button"
                    onClick={() => handleAddToCart(item)}
                    className="luxury-button-primary flex-1 py-3 px-4 text-sm flex items-center justify-center gap-2"
                  >
                    <ShoppingBag className="h-4 w-4" />
                    Add to Cart
                  </button>

                  <button
                    type="button"
                    onClick={() => handleRemove(item)}
                    aria-label={`Remove ${item.name} from wishlist`}
                    className="luxury-button-secondary p-3 flex-shrink-0 flex items-center justify-center text-red-700 hover:text-red-900"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
