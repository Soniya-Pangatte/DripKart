import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AlertCircle, CheckCircle2, Lock, PackageCheck, ShieldCheck, Truck } from "lucide-react";
import { formatAmount, useCartStore } from "@/lib/cartStore";
import { useAuthStore } from "@/lib/auth";
import {
  placeCodOrder,
  validateCheckoutForm,
  verifyCartWithDatabase,
} from "@/lib/orders";

function getInitialFullName(user) {
  if (!user) return "";
  const first = user.user_metadata?.first_name;
  const last = user.user_metadata?.last_name;
  const combined = [first, last].filter(Boolean).join(" ").trim();
  return (
    combined ||
    user.user_metadata?.full_name ||
    user.user_metadata?.name ||
    ""
  );
}

function generateIdempotencyKey() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `dk-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export default function CheckoutPage() {
  const navigate = useNavigate();
  const cart = useCartStore((state) => state.cart);
  const clearCart = useCartStore((state) => state.clearCart);
  const user = useAuthStore((state) => state.user);

  const [formValues, setFormValues] = useState(() => ({
    fullName: getInitialFullName(user),
    email: user?.email || "",
    phone: "",
    houseNumber: "",
    street: "",
    city: "",
    state: "",
    pinCode: "",
    country: "India",
  }));

  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const [verifying, setVerifying] = useState(false);
  const [verifyError, setVerifyError] = useState(null);
  const [verifiedSummary, setVerifiedSummary] = useState(null);

  const isSubmittingRef = useRef(false);
  const hasPrefilledRef = useRef(false);

  // Sync user profile fields once when user finishes loading, without overwriting edits
  useEffect(() => {
    if (!user || hasPrefilledRef.current) return;
    hasPrefilledRef.current = true;
    setFormValues((prev) => ({
      ...prev,
      fullName: prev.fullName || getInitialFullName(user),
      email: prev.email || user.email || "",
    }));
  }, [user]);

  const cartSignature = useMemo(
    () => cart.map((i) => `${i.id}:${i.qty}`).join("|"),
    [cart]
  );

  const idempotencyKeyRef = useRef(generateIdempotencyKey());
  useEffect(() => {
    idempotencyKeyRef.current = generateIdempotencyKey();
  }, [cartSignature]);

  useEffect(() => {
    if (cart.length === 0) {
      setVerifiedSummary(null);
      setVerifyError(null);
      return;
    }

    let active = true;
    setVerifying(true);
    setVerifyError(null);

    verifyCartWithDatabase(cart)
      .then((summary) => {
        if (active) {
          setVerifiedSummary(summary);
        }
      })
      .catch((err) => {
        if (active) {
          setVerifiedSummary(null);
          setVerifyError(err?.message || "Unable to verify product prices from the server.");
        }
      })
      .finally(() => {
        if (active) {
          setVerifying(false);
        }
      });

    return () => {
      active = false;
    };
  }, [cart]);

  const handleFieldChange = (e) => {
    const { name, value } = e.target;
    setFormValues((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
  };

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    if (isSubmittingRef.current || submitting) return;

    setSubmitError(null);

    if (!user) {
      navigate("/login", { state: { from: "/checkout" }, replace: true });
      return;
    }

    if (cart.length === 0) {
      setSubmitError("Your cart is empty. Add items before placing an order.");
      return;
    }

    const validation = validateCheckoutForm(formValues);
    if (!validation.isValid) {
      setFieldErrors(validation.errors);
      setSubmitError("Please review and fix the highlighted form fields.");
      return;
    }

    isSubmittingRef.current = true;
    setSubmitting(true);

    try {
      // Re-verify live product prices and availability before creating the order
      const trustedSummary = await verifyCartWithDatabase(cart);
      setVerifiedSummary(trustedSummary);

      const created = await placeCodOrder({
        customerName: validation.normalizedValues.fullName,
        email: validation.normalizedValues.email,
        phone: validation.normalizedValues.phone,
        shippingAddress: validation.normalizedValues.shippingAddress,
        cartItems: trustedSummary.items,
        idempotencyKey: idempotencyKeyRef.current,
      });

      clearCart();
      navigate(`/order-confirmation/${created.order.id}`, {
        state: {
          confirmedOrder: {
            ...created.order,
            order_items: created.items || [],
          },
        },
        replace: true,
      });
    } catch (err) {
      setSubmitError(err?.message || "Unable to place your order. Please try again.");
    } finally {
      isSubmittingRef.current = false;
      setSubmitting(false);
    }
  };

  if (cart.length === 0) {
    return (
      <main className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)] antialiased px-4 sm:px-6 lg:px-8 py-20">
        <div className="max-w-3xl mx-auto text-center py-20 px-6 rounded-3xl border border-[var(--border-primary)] bg-[var(--surface-card)] shadow-[var(--shadow-soft)] space-y-6">
          <h1 className="text-4xl font-serif font-light text-[var(--text-primary)]">
            Your Cart Is Empty
          </h1>
          <p className="text-sm text-[var(--text-secondary)] max-w-md mx-auto">
            Add products to your shopping bag before proceeding to checkout.
          </p>
          <div className="flex flex-col sm:flex-row justify-center gap-4 pt-2">
            <Link to="/shop">
              <button type="button" className="luxury-button-primary">
                Continue Shopping
              </button>
            </Link>
            <Link to="/orders">
              <button type="button" className="luxury-button-secondary">
                View My Orders
              </button>
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const displayItems = verifiedSummary ? verifiedSummary.items : cart;
  const displaySubtotal = verifiedSummary
    ? verifiedSummary.subtotal
    : cart.reduce((sum, item) => sum + item.price * item.qty, 0);

  return (
    <main className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)] antialiased px-4 sm:px-6 lg:px-8 py-20">
      <div className="max-w-7xl mx-auto w-full">
        <div className="mb-10 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div>
            <h1 className="text-4xl font-serif font-light text-[var(--text-primary)]">
              Checkout
            </h1>
            <p className="text-sm text-[var(--text-secondary)] mt-2">
              Complete your shipping details to place your order.
            </p>
          </div>
          <Link
            to="/cart"
            className="text-sm font-medium text-[var(--text-primary)] underline underline-offset-4 hover:text-[var(--text-secondary)]"
          >
            Back to Cart
          </Link>
        </div>

        {(submitError || verifyError) && (
          <div
            role="alert"
            className="mb-8 flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
          >
            <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
            <span>{submitError || verifyError}</span>
          </div>
        )}

        {verifiedSummary?.priceChanged && (
          <div
            role="status"
            className="mb-8 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"
          >
            <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
            <span>
              Product prices were refreshed from our catalog to reflect the latest pricing.
            </span>
          </div>
        )}

        <form onSubmit={handlePlaceOrder} noValidate className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Left Side: Customer & Shipping Form + Payment Method */}
          <div className="lg:col-span-7 space-y-8">
            {/* Customer Information */}
            <section className="rounded-3xl border border-[var(--border-primary)] bg-[var(--surface-card)] p-6 sm:p-8 shadow-[var(--shadow-soft)] space-y-5">
              <h2 className="text-xl font-serif font-medium text-[var(--text-primary)] border-b border-[var(--border-primary)] pb-4">
                Customer Information
              </h2>

              <div className="space-y-4">
                <div>
                  <label htmlFor="fullName" className="block text-xs uppercase tracking-widest text-[var(--text-secondary)] mb-2">
                    Full Name *
                  </label>
                  <input
                    id="fullName"
                    name="fullName"
                    type="text"
                    required
                    value={formValues.fullName}
                    onChange={handleFieldChange}
                    placeholder="Enter your full name"
                    className="luxury-input"
                  />
                  {fieldErrors.fullName && (
                    <p className="mt-1.5 text-xs text-red-700">{fieldErrors.fullName}</p>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="email" className="block text-xs uppercase tracking-widest text-[var(--text-secondary)] mb-2">
                      Email Address *
                    </label>
                    <input
                      id="email"
                      name="email"
                      type="email"
                      required
                      value={formValues.email}
                      onChange={handleFieldChange}
                      placeholder="you@example.com"
                      className="luxury-input"
                    />
                    {fieldErrors.email && (
                      <p className="mt-1.5 text-xs text-red-700">{fieldErrors.email}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="phone" className="block text-xs uppercase tracking-widest text-[var(--text-secondary)] mb-2">
                      Phone Number *
                    </label>
                    <input
                      id="phone"
                      name="phone"
                      type="tel"
                      required
                      value={formValues.phone}
                      onChange={handleFieldChange}
                      placeholder="10-digit mobile number"
                      className="luxury-input"
                    />
                    {fieldErrors.phone && (
                      <p className="mt-1.5 text-xs text-red-700">{fieldErrors.phone}</p>
                    )}
                  </div>
                </div>
              </div>
            </section>

            {/* Shipping Address */}
            <section className="rounded-3xl border border-[var(--border-primary)] bg-[var(--surface-card)] p-6 sm:p-8 shadow-[var(--shadow-soft)] space-y-5">
              <h2 className="text-xl font-serif font-medium text-[var(--text-primary)] border-b border-[var(--border-primary)] pb-4">
                Shipping Address
              </h2>

              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="houseNumber" className="block text-xs uppercase tracking-widest text-[var(--text-secondary)] mb-2">
                      House / Flat Number *
                    </label>
                    <input
                      id="houseNumber"
                      name="houseNumber"
                      type="text"
                      required
                      value={formValues.houseNumber}
                      onChange={handleFieldChange}
                      placeholder="e.g. Flat 402, Rosewood Apt"
                      className="luxury-input"
                    />
                    {fieldErrors.houseNumber && (
                      <p className="mt-1.5 text-xs text-red-700">{fieldErrors.houseNumber}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="street" className="block text-xs uppercase tracking-widest text-[var(--text-secondary)] mb-2">
                      Street / Area *
                    </label>
                    <input
                      id="street"
                      name="street"
                      type="text"
                      required
                      value={formValues.street}
                      onChange={handleFieldChange}
                      placeholder="Street, locality, landmark"
                      className="luxury-input"
                    />
                    {fieldErrors.street && (
                      <p className="mt-1.5 text-xs text-red-700">{fieldErrors.street}</p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="city" className="block text-xs uppercase tracking-widest text-[var(--text-secondary)] mb-2">
                      City *
                    </label>
                    <input
                      id="city"
                      name="city"
                      type="text"
                      required
                      value={formValues.city}
                      onChange={handleFieldChange}
                      placeholder="City"
                      className="luxury-input"
                    />
                    {fieldErrors.city && (
                      <p className="mt-1.5 text-xs text-red-700">{fieldErrors.city}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="state" className="block text-xs uppercase tracking-widest text-[var(--text-secondary)] mb-2">
                      State *
                    </label>
                    <input
                      id="state"
                      name="state"
                      type="text"
                      required
                      value={formValues.state}
                      onChange={handleFieldChange}
                      placeholder="State"
                      className="luxury-input"
                    />
                    {fieldErrors.state && (
                      <p className="mt-1.5 text-xs text-red-700">{fieldErrors.state}</p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="pinCode" className="block text-xs uppercase tracking-widest text-[var(--text-secondary)] mb-2">
                      PIN Code *
                    </label>
                    <input
                      id="pinCode"
                      name="pinCode"
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      required
                      value={formValues.pinCode}
                      onChange={handleFieldChange}
                      placeholder="6-digit PIN code"
                      className="luxury-input"
                    />
                    {fieldErrors.pinCode && (
                      <p className="mt-1.5 text-xs text-red-700">{fieldErrors.pinCode}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="country" className="block text-xs uppercase tracking-widest text-[var(--text-secondary)] mb-2">
                      Country *
                    </label>
                    <input
                      id="country"
                      name="country"
                      type="text"
                      required
                      value={formValues.country}
                      onChange={handleFieldChange}
                      placeholder="Country"
                      className="luxury-input"
                    />
                    {fieldErrors.country && (
                      <p className="mt-1.5 text-xs text-red-700">{fieldErrors.country}</p>
                    )}
                  </div>
                </div>
              </div>
            </section>

            {/* Payment Method */}
            <section className="rounded-3xl border border-[var(--border-primary)] bg-[var(--surface-card)] p-6 sm:p-8 shadow-[var(--shadow-soft)] space-y-5">
              <h2 className="text-xl font-serif font-medium text-[var(--text-primary)] border-b border-[var(--border-primary)] pb-4">
                Payment Method
              </h2>

              <div className="rounded-2xl border-2 border-[var(--btn-primary)] bg-[var(--surface-input)] p-5 flex items-start gap-4">
                <CheckCircle2 className="h-5 w-5 text-[var(--btn-primary)] shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-sm text-[var(--text-primary)]">
                      Cash on Delivery (COD)
                    </span>
                    <span className="rounded-full bg-[var(--surface-card)] border border-[var(--border-primary)] px-2.5 py-0.5 text-[10px] uppercase tracking-widest text-[var(--text-secondary)]">
                      Available
                    </span>
                  </div>
                  <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                    Pay in cash or UPI upon delivery. Payment status remains pending until collected at delivery.
                  </p>
                </div>
              </div>

              <div className="rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-section)] p-4 flex items-start gap-3 text-xs text-[var(--text-secondary)]">
                <Lock className="h-4 w-4 shrink-0 mt-0.5 text-[var(--text-muted)]" />
                <span>
                  Online card/UPI checkout is currently disabled until a verified server-side payment gateway (such as Razorpay or Stripe Edge Function verification) is configured. DripKart never collects raw card numbers or CVV details.
                </span>
              </div>
            </section>
          </div>

          {/* Right Side: Order Summary */}
          <aside className="lg:col-span-5 rounded-3xl border border-[var(--border-primary)] bg-[var(--surface-card)] p-6 sm:p-8 shadow-[var(--shadow-soft)] space-y-6 lg:sticky lg:top-28">
            <div className="flex items-center justify-between border-b border-[var(--border-primary)] pb-4">
              <h2 className="text-xl font-serif font-medium text-[var(--text-primary)]">
                Order Summary
              </h2>
              {verifying && (
                <span className="text-xs text-[var(--text-muted)]">Verifying...</span>
              )}
            </div>

            <div className="space-y-4 max-h-[380px] overflow-y-auto pr-1">
              {displayItems.map((item) => {
                const lineSubtotal =
                  item.subtotal !== undefined ? item.subtotal : item.price * item.qty;

                return (
                  <div
                    key={item.id}
                    className="flex items-start justify-between gap-4 border border-[var(--border-primary)] bg-[var(--bg-primary)] p-4 rounded-2xl"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={item.image}
                        alt={item.name}
                        className="h-14 w-14 rounded-xl object-cover border border-[var(--border-primary)] shrink-0"
                      />
                      <div className="min-w-0">
                        <h3 className="font-serif font-medium text-sm text-[var(--text-primary)] truncate">
                          {item.name}
                        </h3>
                        {(item.color || item.size) && (
                          <p className="text-xs text-[var(--text-muted)] mt-0.5">
                            {[item.color, item.size].filter(Boolean).join(" • ")}
                          </p>
                        )}
                        <p className="text-xs text-[var(--text-secondary)] mt-1">
                          ₹{formatAmount(item.price)} × {item.qty}
                        </p>
                      </div>
                    </div>
                    <p className="font-medium text-sm text-[var(--text-primary)] shrink-0">
                      ₹{formatAmount(lineSubtotal)}
                    </p>
                  </div>
                );
              })}
            </div>

            <div className="pt-4 border-t border-[var(--border-primary)] space-y-3">
              <div className="flex justify-between text-sm text-[var(--text-secondary)]">
                <span>Subtotal</span>
                <span>₹{formatAmount(displaySubtotal)}</span>
              </div>
              <div className="flex justify-between items-center pt-2 border-t border-[var(--border-primary)]">
                <span className="text-[var(--text-primary)] font-medium">Order Total</span>
                <span className="text-2xl font-serif font-medium text-[var(--text-primary)]">
                  ₹{formatAmount(displaySubtotal)}
                </span>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting || verifying || Boolean(verifyError)}
              className="luxury-button-primary w-full py-4 text-base flex items-center justify-center gap-2"
            >
              <PackageCheck className="h-5 w-5" />
              {submitting ? "Placing Order..." : "Place Order (COD)"}
            </button>

            <div className="grid grid-cols-2 gap-3 pt-2 text-[10px] uppercase tracking-widest text-[var(--text-muted)]">
              <div className="flex items-center gap-1.5">
                <Truck className="h-4 w-4 shrink-0" />
                <span>Verified DB Pricing</span>
              </div>
              <div className="flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 shrink-0" />
                <span>Protected Order Flow</span>
              </div>
            </div>
          </aside>
        </form>
      </div>
    </main>
  );
}

