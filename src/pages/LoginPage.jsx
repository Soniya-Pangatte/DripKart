import React, { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { useAuthStore } from "../lib/auth";
import { AuthArtPanel } from "../components/AuthArtPanel";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function getSafeRedirect(from) {
  if (typeof from === "string" && from.startsWith("/") && !from.startsWith("//")) {
    return from;
  }
  return "/";
}

export const LoginPage = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const signIn = useAuthStore((state) => state.signIn);
  const signInWithGoogle = useAuthStore((state) => state.signInWithGoogle);
  const loading = useAuthStore((state) => state.loading);
  const oauthLoading = useAuthStore((state) => state.oauthLoading);
  const storeError = useAuthStore((state) => state.error);
  const resetTransientState = useAuthStore((state) => state.resetTransientState);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [validationError, setValidationError] = useState(null);

  const redirectTo = getSafeRedirect(location.state?.from);

  useEffect(() => {
    resetTransientState();
    const handlePageShow = () => resetTransientState();
    window.addEventListener("pageshow", handlePageShow);
    return () => window.removeEventListener("pageshow", handlePageShow);
  }, [resetTransientState]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setValidationError(null);

    const trimmedEmail = email.trim();
    if (!EMAIL_REGEX.test(trimmedEmail)) {
      setValidationError("Please enter a valid email address.");
      return;
    }

    if (!password) {
      setValidationError("Please enter your password.");
      return;
    }

    try {
      await signIn({ email: trimmedEmail, password });
      navigate(redirectTo, { replace: true });
    } catch {
      // Error state is handled by useAuthStore
    }
  };

  const handleGoogleLogin = async () => {
    setValidationError(null);
    try {
      await signInWithGoogle(redirectTo);
    } catch {
      // Error state is handled by useAuthStore
    }
  };

  const authError = validationError || storeError;
  const isBusy = loading || oauthLoading;

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-[var(--bg-primary)] px-4 sm:px-6 lg:px-8 py-20">
      <div className="w-full max-w-7xl flex flex-col md:flex-row rounded-3xl overflow-hidden shadow-[var(--shadow-hover)] bg-[var(--surface-card)] border border-[var(--border-primary)]">

        {/* Shared Split Brand Panel (45%) */}
        <AuthArtPanel />

        {/* Right Form Panel (55%) */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, ease: "easeOut" }}
          className="w-full md:w-[55%] p-8 md:p-14 flex flex-col justify-center min-h-[650px] bg-[var(--surface-card)]"
        >
          <div className="max-w-md w-full mx-auto">
            <h2 className="text-3xl font-serif text-[var(--text-primary)] mb-8 font-light">
              Welcome Back
            </h2>

            {authError && (
              <div className="mb-6 text-sm text-red-800 bg-red-50 border border-red-200 p-4 rounded-2xl">
                {authError}
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-6" noValidate>
              {/* Email Input Field */}
              <div className="relative">
                <input
                  id="email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="luxury-input"
                  placeholder="Email Address"
                />
              </div>

              {/* Password Input Field */}
              <div className="relative">
                <input
                  id="password"
                  type="password"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="luxury-input"
                  placeholder="Password"
                />
              </div>

              {/* Sub Links Context Layout */}
              <div className="flex items-center justify-between gap-2 pt-2 pb-2 text-sm text-[var(--text-secondary)]">
                <Link
                  to="/forgot-password"
                  className="hover:text-[var(--text-primary)] transition-colors underline underline-offset-4"
                >
                  Forgot password?
                </Link>
              </div>

              {/* Main Submit Action */}
              <button
                type="submit"
                disabled={isBusy}
                className="luxury-button-primary w-full"
              >
                {loading ? "Logging in..." : "Continue"}
              </button>

            </form>

            {/* Visual Text Divider */}
            <div className="relative flex py-8 items-center">
              <div className="grow border-t border-[var(--border-primary)]"></div>
              <span className="flex-shrink mx-4 text-[var(--text-muted)] text-sm">or</span>
              <div className="grow border-t border-[var(--border-primary)]"></div>
            </div>

            {/* OAuth Federation Layout */}
            <div className="grid grid-cols-1 gap-4">
              <button
                type="button"
                disabled={isBusy}
                onClick={handleGoogleLogin}
                className="flex items-center justify-center gap-3 py-3.5 border border-[var(--border-primary)] rounded-2xl bg-transparent hover:bg-[var(--bg-section)] transition text-sm text-[var(--text-primary)] font-medium disabled:opacity-60 disabled:cursor-not-allowed"
              >
                <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                  />
                </svg>
                {oauthLoading ? "Connecting to Google..." : "Continue with Google"}
              </button>
            </div>

            <div className="mt-8 text-center text-sm text-[var(--text-secondary)]">
              Don&apos;t have an account?{" "}
              <Link
                to="/signup"
                state={{ from: redirectTo }}
                className="text-[var(--text-primary)] font-medium hover:underline underline-offset-4"
              >
                Sign up
              </Link>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default LoginPage;
