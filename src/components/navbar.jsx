"use client"

import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { formatAmount, useCartStore } from "@/lib/cartStore";
import { useAuthStore } from "@/lib/auth";
import { useWishlistStore } from "@/lib/wishlistStore";
import { filterAndSortProducts, useProductStore } from "@/lib/productStore";
import { Heart, LogOut, Menu, Package, Search, ShoppingBag, User, Sparkles, X } from "lucide-react";
import { Sheet, SheetTrigger, SheetContent, SheetHeader, SheetTitle, SheetDescription, SheetClose } from "@/components/ui/sheet";

const NAV_LINKS = [
  { label: "Home", href: "/" },
  { label: "Shop", href: "/shop" },
  { label: "About", href: "/about" },
  { label: "Contact", href: "/contact" }
];

function getUserDisplayName(user) {
  if (!user) return "";
  const first = user.user_metadata?.first_name;
  const last = user.user_metadata?.last_name;
  const combined = [first, last].filter(Boolean).join(" ").trim();
  return (
    combined ||
    user.user_metadata?.full_name ||
    user.user_metadata?.name ||
    user.email ||
    "Account"
  );
}

export default function Navbar() {
  const navigate = useNavigate();
  const location = useLocation();
  const cart = useCartStore((state) => state.cart);
  const cartCount = useMemo(
    () => cart.reduce((total, item) => total + item.qty, 0),
    [cart]
  );

  const wishlistCount = useWishlistStore((state) => state.wishlist.length);

  const products = useProductStore((state) => state.products);
  const productsLoading = useProductStore((state) => state.loading);
  const fetchProducts = useProductStore((state) => state.fetchProducts);

  const user = useAuthStore((state) => state.user);
  const authInitialized = useAuthStore((state) => state.authInitialized);
  const signOut = useAuthStore((state) => state.signOut);
  const loading = useAuthStore((state) => state.loading);

  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchInput, setSearchInput] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [mobileSearchInput, setMobileSearchInput] = useState("");

  const menuRef = useRef(null);
  const searchRef = useRef(null);
  const searchInputRef = useRef(null);

  const displayName = getUserDisplayName(user);

  // Close mobile drawer and dropdowns whenever route changes
  useEffect(() => {
    setMobileOpen(false);
    setMenuOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchInput);
    }, 220);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    if (searchOpen) {
      fetchProducts();
      searchInputRef.current?.focus();
    }
  }, [searchOpen, fetchProducts]);

  useEffect(() => {
    function handleOutsideClick(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setSearchOpen(false);
      }
    }
    function handleEscape(e) {
      if (e.key === "Escape") {
        setMenuOpen(false);
        setSearchOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  const searchResults = useMemo(() => {
    if (!debouncedQuery.trim()) return [];
    return filterAndSortProducts(products, { searchQuery: debouncedQuery }).slice(0, 6);
  }, [products, debouncedQuery]);

  const navigateToSearch = (rawQuery) => {
    const trimmed = String(rawQuery ?? "").trim();
    if (trimmed) {
      navigate(`/shop?q=${encodeURIComponent(trimmed)}`);
    } else {
      navigate("/shop");
    }
    setSearchOpen(false);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    navigateToSearch(searchInput);
  };

  const handleMobileSearchSubmit = (e) => {
    e.preventDefault();
    setMobileOpen(false);
    navigateToSearch(mobileSearchInput);
  };

  const handleSearchToggle = () => {
    setSearchOpen((prev) => {
      const next = !prev;
      if (next && location.pathname === "/shop") {
        const params = new URLSearchParams(location.search);
        const currentQ = params.get("q") || "";
        setSearchInput(currentQ);
      }
      return next;
    });
  };

  const handleLogout = async () => {
    try {
      setMenuOpen(false);
      await signOut();
      navigate("/");
    } catch (err) {
      console.error("Logout failed:", err);
    }
  };

  return (
    <header ref={searchRef} className="sticky top-0 z-50 bg-[var(--bg-nav)] border-b border-[var(--border-primary)] backdrop-blur-md shadow-[0_4px_20px_rgba(46,39,35,0.02)]">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8 py-4">
        
        {/* Brand Logo */}
        <Link to="/" className="flex items-center gap-3 text-[var(--text-primary)]">
          <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--bg-section)] text-[var(--text-primary)] shadow-sm">
            <Sparkles className="h-5 w-5" />
          </span>
          <div className="flex flex-col leading-tight">
            <span className="text-sm font-semibold uppercase tracking-[0.28em]">DripKart</span>
            <span className="text-xs text-[var(--text-secondary)]">Quiet luxury essentials</span>
          </div>
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden items-center gap-8 md:flex">
          {NAV_LINKS.map((link) => (
            <Link key={link.label} to={link.href} className="text-sm font-medium text-[var(--text-secondary)] transition hover:text-[var(--text-primary)]">
              {link.label}
            </Link>
          ))}
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-3">
          <div className="hidden items-center gap-3 md:flex">
            <button
              type="button"
              onClick={handleSearchToggle}
              aria-expanded={searchOpen}
              aria-label="Toggle product search"
              className={`inline-flex h-11 w-11 items-center justify-center rounded-full border transition ${
                searchOpen
                  ? "border-[var(--btn-primary)] bg-[var(--surface-card)] text-[var(--text-primary)]"
                  : "border-[var(--border-primary)] bg-transparent text-[var(--text-secondary)] hover:bg-[var(--btn-secondary-hover)] hover:border-[var(--btn-primary)]"
              }`}
            >
              <Search className="h-5 w-5" />
            </button>
            <Link
              to="/wishlist"
              aria-label="Wishlist"
              className="relative inline-flex h-11 w-11 items-center justify-center rounded-full border border-[var(--border-primary)] bg-transparent text-[var(--text-secondary)] transition hover:bg-[var(--btn-secondary-hover)] hover:border-[var(--btn-primary)]"
            >
              <Heart className="h-5 w-5" />
              {wishlistCount > 0 && (
                <span className="absolute -top-2 -right-2 flex h-5 w-5 items-center justify-center rounded-full bg-[var(--accent)] text-white text-[0.65rem] font-medium">
                  {wishlistCount}
                </span>
              )}
            </Link>
            <Link
              to="/cart"
              aria-label="Shopping cart"
              className="relative inline-flex h-11 w-11 items-center justify-center rounded-full border border-[var(--border-primary)] bg-transparent text-[var(--text-secondary)] transition hover:bg-[var(--btn-secondary-hover)] hover:border-[var(--btn-primary)]"
            >
              <ShoppingBag className="h-5 w-5" />
              {cartCount > 0 && (
                <span className="absolute -top-2 -right-2 flex h-5 w-5 items-center justify-center rounded-full bg-[var(--btn-primary)] text-white text-[0.65rem] font-medium">
                  {cartCount}
                </span>
              )}
            </Link>

            {user ? (
              <div className="relative" ref={menuRef}>
                <button
                  type="button"
                  onClick={() => setMenuOpen((prev) => !prev)}
                  aria-expanded={menuOpen}
                  aria-label="Account menu"
                  className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[var(--border-primary)] bg-[var(--surface-card)] text-[var(--text-primary)] transition hover:bg-[var(--btn-secondary-hover)] hover:border-[var(--btn-primary)]"
                >
                  <User className="h-5 w-5" />
                </button>

                {menuOpen && (
                  <div className="absolute right-0 mt-3 w-64 rounded-2xl border border-[var(--border-primary)] bg-[var(--surface-card)] p-4 shadow-[var(--shadow-hover)] z-50">
                    <div className="border-b border-[var(--border-primary)] pb-3 mb-3">
                      <p className="text-sm font-medium text-[var(--text-primary)] truncate">
                        {displayName}
                      </p>
                      {user.email && (
                        <p className="text-xs text-[var(--text-muted)] truncate mt-0.5">
                          {user.email}
                        </p>
                      )}
                    </div>
                    <Link
                      to="/orders"
                      onClick={() => setMenuOpen(false)}
                      className="w-full flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-[var(--text-primary)] hover:bg-[var(--btn-secondary-hover)] transition mb-1"
                    >
                      <Package className="h-4 w-4" />
                      <span>My Orders</span>
                    </Link>
                    <button
                      type="button"
                      disabled={loading}
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-[var(--text-primary)] hover:bg-[var(--btn-secondary-hover)] transition disabled:opacity-60"
                    >
                      <LogOut className="h-4 w-4" />
                      <span>{loading ? "Signing out..." : "Logout"}</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <Link
                to="/login"
                aria-label="Sign in"
                className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[var(--border-primary)] bg-transparent text-[var(--text-secondary)] transition hover:bg-[var(--btn-secondary-hover)] hover:border-[var(--btn-primary)]"
              >
                <User className="h-5 w-5" />
              </Link>
            )}

            <div className="flex items-center gap-3 ml-2 border-l border-[var(--border-primary)] pl-5">
              {!authInitialized ? (
                <span className="text-xs text-[var(--text-muted)] px-3 py-2">...</span>
              ) : user ? (
                <>
                  <span className="text-sm font-medium text-[var(--text-primary)] max-w-[150px] truncate" title={user.email || displayName}>
                    {displayName}
                  </span>
                  <button
                    type="button"
                    disabled={loading}
                    onClick={handleLogout}
                    className="luxury-button-secondary inline-flex items-center gap-2"
                  >
                    <LogOut className="h-4 w-4" />
                    {loading ? "Logging out..." : "Logout"}
                  </button>
                </>
              ) : (
                <>
                  <Link to="/login">
                    <button className="luxury-button-secondary">
                      Login
                    </button>
                  </Link>
                  <Link to="/signup">
                    <button className="luxury-button-primary">
                      Sign Up
                    </button>
                  </Link>
                </>
              )}
            </div>
          </div>

          {/* Mobile Quick Cart & Wishlist + Menu Toggle */}
          <div className="flex items-center gap-2 md:hidden">
            <Link
              to="/wishlist"
              aria-label="Wishlist"
              className="relative inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border-primary)] text-[var(--text-primary)]"
            >
              <Heart className="h-4 w-4" />
              {wishlistCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-[var(--accent)] text-white text-[0.6rem] font-medium">
                  {wishlistCount}
                </span>
              )}
            </Link>
            <Link
              to="/cart"
              aria-label="Shopping cart"
              className="relative inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border-primary)] text-[var(--text-primary)]"
            >
              <ShoppingBag className="h-4 w-4" />
              {cartCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-[var(--btn-primary)] text-white text-[0.6rem] font-medium">
                  {cartCount}
                </span>
              )}
            </Link>
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <button className="inline-flex h-11 w-11 items-center justify-center rounded-full text-[var(--text-primary)] hover:bg-[var(--btn-secondary-hover)] transition" aria-label="Open menu">
                  <Menu className="h-5 w-5" />
                </button>
              </SheetTrigger>
              <SheetContent showCloseButton={false} className="bg-[var(--bg-primary)] border-[var(--border-primary)] overflow-y-auto">
                <SheetHeader>
                  <div className="flex items-center justify-between gap-3">
                    <SheetTitle className="text-[var(--text-primary)] font-serif font-normal">Menu</SheetTitle>
                    <SheetClose asChild>
                      <button className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[var(--border-primary)] bg-transparent text-[var(--text-secondary)] transition hover:bg-[var(--btn-secondary-hover)]">
                        <X className="h-5 w-5" />
                      </button>
                    </SheetClose>
                  </div>
                  <SheetDescription className="text-[var(--text-muted)]">Navigate our collections.</SheetDescription>
                </SheetHeader>

                {/* Mobile Search */}
                <form onSubmit={handleMobileSearchSubmit} className="mt-6 flex items-center gap-2">
                  <input
                    type="text"
                    value={mobileSearchInput}
                    onChange={(e) => setMobileSearchInput(e.target.value)}
                    placeholder="Search products..."
                    aria-label="Search products"
                    className="luxury-input text-sm py-2.5"
                  />
                  <SheetClose asChild>
                    <button
                      type="submit"
                      className="luxury-button-primary px-4 py-2.5 text-xs shrink-0"
                    >
                      Go
                    </button>
                  </SheetClose>
                </form>

                <div className="mt-6 flex flex-col gap-4">
                  {NAV_LINKS.map((link) => (
                    <SheetClose asChild key={link.label}>
                      <Link
                        to={link.href}
                        className="rounded-2xl border border-[var(--border-primary)] bg-[var(--surface-card)] px-5 py-4 text-lg font-medium text-[var(--text-primary)] transition hover:border-[var(--btn-primary)] hover:shadow-sm"
                      >
                        {link.label}
                      </Link>
                    </SheetClose>
                  ))}
                  <SheetClose asChild>
                    <Link
                      to="/wishlist"
                      className="rounded-2xl border border-[var(--border-primary)] bg-[var(--surface-card)] px-5 py-4 text-lg font-medium text-[var(--text-primary)] transition hover:border-[var(--btn-primary)] hover:shadow-sm flex items-center justify-between"
                    >
                      <span>Wishlist</span>
                      {wishlistCount > 0 && (
                        <span className="rounded-full bg-[var(--accent)] px-2.5 py-0.5 text-xs text-white">
                          {wishlistCount}
                        </span>
                      )}
                    </Link>
                  </SheetClose>
                </div>

                <div className="mt-8 rounded-2xl bg-[var(--bg-section)] p-5 border border-[var(--border-primary)]">
                  {user ? (
                    <div className="space-y-4">
                      <div>
                        <p className="text-xs uppercase tracking-widest text-[var(--text-muted)]">
                          Signed in as
                        </p>
                        <p className="text-sm font-medium text-[var(--text-primary)] mt-1 truncate">
                          {displayName}
                        </p>
                        {user.email && (
                          <p className="text-xs text-[var(--text-secondary)] truncate">
                            {user.email}
                          </p>
                        )}
                      </div>
                      <SheetClose asChild>
                        <Link
                          to="/orders"
                          className="luxury-button-primary w-full flex items-center justify-center gap-2"
                        >
                          <Package className="h-4 w-4" />
                          My Orders
                        </Link>
                      </SheetClose>
                      <SheetClose asChild>
                        <button
                          type="button"
                          disabled={loading}
                          onClick={handleLogout}
                          className="luxury-button-secondary w-full flex items-center justify-center gap-2"
                        >
                          <LogOut className="h-4 w-4" />
                          {loading ? "Logging out..." : "Logout"}
                        </button>
                      </SheetClose>
                    </div>
                  ) : (
                    <>
                      <p className="text-sm text-[var(--text-secondary)] mb-5">Elevate your wardrobe.</p>
                      <div className="flex flex-col gap-3">
                        <SheetClose asChild>
                          <Link to="/login" className="w-full">
                            <button className="luxury-button-secondary w-full">
                              Login
                            </button>
                          </Link>
                        </SheetClose>
                        <SheetClose asChild>
                          <Link to="/signup" className="w-full">
                            <button className="luxury-button-primary w-full">
                              Sign Up
                            </button>
                          </Link>
                        </SheetClose>
                      </div>
                    </>
                  )}
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </div>

      {/* Expandable Desktop Search Bar */}
      {searchOpen && (
        <div className="hidden md:block border-t border-[var(--border-primary)] bg-[var(--surface-card)]">
          <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-4 space-y-3">
            <form onSubmit={handleSearchSubmit} className="flex items-center gap-3">
              <div className="relative flex-1">
                <Search className="h-4 w-4 text-[var(--text-muted)] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Search DripKart essentials by name..."
                  aria-label="Search DripKart essentials"
                  className="luxury-input pl-10 pr-10 text-sm"
                />
                {searchInput && (
                  <button
                    type="button"
                    onClick={() => setSearchInput("")}
                    aria-label="Clear search query"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)] p-1"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
              <button type="submit" className="luxury-button-primary py-3 px-6 text-sm">
                Search
              </button>
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                aria-label="Close search"
                className="luxury-button-secondary py-3 px-4 text-sm"
              >
                Close
              </button>
            </form>

            {debouncedQuery.trim() && (
              <div className="rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-primary)] p-3">
                {productsLoading && products.length === 0 ? (
                  <p className="text-xs text-[var(--text-muted)] px-2 py-2">
                    Searching products...
                  </p>
                ) : searchResults.length === 0 ? (
                  <p className="text-xs text-[var(--text-secondary)] px-2 py-2">
                    No matching products found for &ldquo;{debouncedQuery.trim()}&rdquo;.
                  </p>
                ) : (
                  <div className="divide-y divide-[var(--border-primary)]">
                    {searchResults.map((item) => (
                      <Link
                        key={item.id}
                        to={`/product/${item.id}`}
                        onClick={() => setSearchOpen(false)}
                        className="flex items-center justify-between gap-4 px-3 py-2.5 rounded-xl hover:bg-[var(--btn-secondary-hover)] transition"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <img
                            src={item.image}
                            alt={item.name}
                            className="h-10 w-10 rounded-lg object-cover border border-[var(--border-primary)] shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-[var(--text-primary)] truncate">
                              {item.name}
                            </p>
                            {item.category && (
                              <p className="text-xs text-[var(--text-muted)] truncate">
                                {item.category}
                              </p>
                            )}
                          </div>
                        </div>
                        <span className="text-sm font-medium text-[var(--text-secondary)] shrink-0">
                          ₹{formatAmount(item.price)}
                        </span>
                      </Link>
                    ))}
                    <div className="pt-2 px-3 flex justify-end">
                      <button
                        type="button"
                        onClick={() => navigateToSearch(debouncedQuery)}
                        className="text-xs font-medium text-[var(--text-primary)] underline underline-offset-4 hover:text-[var(--text-secondary)]"
                      >
                        View all results in Shop
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}