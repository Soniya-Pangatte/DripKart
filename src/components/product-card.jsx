import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useCartStore } from "@/lib/cartStore";
import { useWishlistStore } from "@/lib/wishlistStore";
import { Check, Heart, Star } from "lucide-react";

export default function ProductCard({ product }) {
  const addToCart = useCartStore((state) => state.addToCart);
  const wishlist = useWishlistStore((state) => state.wishlist);
  const toggleWishlist = useWishlistStore((state) => state.toggleWishlist);

  const [justAdded, setJustAdded] = useState(false);
  const [wishlistNotice, setWishlistNotice] = useState(null);
  const timerRef = useRef(null);
  const wishlistTimerRef = useRef(null);

  const isWishlisted = wishlist.some(
    (item) => String(item.id) === String(product.id)
  );

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      if (wishlistTimerRef.current) clearTimeout(wishlistTimerRef.current);
    };
  }, []);

  const handleAddToCart = () => {
    addToCart({
      productId: product.id,
      name: product.name,
      price: product.price,
      image: product.image,
      color: product.color ?? null,
      size: product.size ?? null,
    });

    setJustAdded(true);
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }
    timerRef.current = setTimeout(() => {
      setJustAdded(false);
    }, 1400);
  };

  const handleToggleWishlist = () => {
    const added = toggleWishlist(product);
    setWishlistNotice(added ? "Saved to wishlist" : "Removed from wishlist");
    if (wishlistTimerRef.current) {
      clearTimeout(wishlistTimerRef.current);
    }
    wishlistTimerRef.current = setTimeout(() => {
      setWishlistNotice(null);
    }, 1800);
  };

  return (
    <article className="luxury-card group relative overflow-hidden p-5 flex flex-col h-full">

      <div className="space-y-5 flex flex-col h-full">

        {/* CATEGORY */}
        <div className="flex items-center justify-between gap-2">
          <span className="rounded-full bg-[var(--surface-input)] px-3 py-1.5 text-[0.65rem] uppercase tracking-[0.2em] font-medium text-[var(--text-secondary)] border border-[var(--border-primary)]">
            {product.category || "Essentials"}
          </span>
          {wishlistNotice && (
            <span role="status" className="text-[0.7rem] font-medium text-[var(--accent)]">
              {wishlistNotice}
            </span>
          )}
        </div>

        {/* IMAGE */}
        <Link to={`/product/${product.id}`} className="block relative overflow-hidden rounded-xl bg-[var(--bg-section)] aspect-4/5">
          <img
            src={product.image}
            alt={product.name}
            loading="lazy"
            decoding="async"
            className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
          />
        </Link>

        {/* INFO */}
        <div className="space-y-4 flex-grow flex flex-col justify-end">

          <div className="flex items-start justify-between gap-3">

            <div>
              <Link to={`/product/${product.id}`} className="hover:underline underline-offset-4 decoration-[var(--border-primary)] transition-all">
                <h3 className="text-lg font-serif font-medium text-[var(--text-primary)] leading-snug">
                  {product.name}
                </h3>
              </Link>

              <p className="text-sm font-medium text-[var(--text-secondary)] mt-1">
                ₹{product.price}
              </p>
            </div>

            {product.rating !== undefined && product.rating !== null && (
              <div className="shrink-0 rounded-full bg-[var(--surface-input)] border border-[var(--border-primary)] px-2.5 py-1.5 text-xs text-[var(--text-secondary)] flex items-center gap-1.5 shadow-[inset_0_1px_2px_rgba(255,255,255,0.5)]">
                <Star className="h-3.5 w-3.5 text-[var(--accent)] fill-current" />
                <span className="font-medium">{product.rating}</span>
              </div>
            )}

          </div>

          {/* BUTTONS */}
          <div className="flex items-center gap-3 pt-1">
            <button
              type="button"
              onClick={handleAddToCart}
              className="luxury-button-primary flex-1 py-3 text-sm flex items-center justify-center gap-2"
            >
              {justAdded ? (
                <>
                  <Check className="h-4 w-4" />
                  Added
                </>
              ) : (
                "Add to Cart"
              )}
            </button>

            <button
              type="button"
              onClick={handleToggleWishlist}
              aria-pressed={isWishlisted}
              aria-label={isWishlisted ? "Remove from wishlist" : "Add to wishlist"}
              className={`luxury-button-secondary p-3 flex-shrink-0 flex items-center justify-center ${
                isWishlisted
                  ? "border-[var(--accent)] text-[var(--accent)] bg-[var(--surface-input)]"
                  : ""
              }`}
            >
              <Heart className={`h-4 w-4 ${isWishlisted ? "fill-current" : ""}`} />
            </button>
          </div>

        </div>

      </div>

    </article>
  );
}