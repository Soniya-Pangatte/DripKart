import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { useAuthStore } from "@/lib/auth";
import { AuthArtPanel } from "@/components/AuthArtPanel";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function ForgotPasswordPage() {
  const resetPassword = useAuthStore((state) => state.resetPassword);
  const loading = useAuthStore((state) => state.loading);
  const error = useAuthStore((state) => state.error);
  const resetTransientState = useAuthStore((state) => state.resetTransientState);

  const [email, setEmail] = useState("");
  const [localError, setLocalError] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);

  useEffect(() => {
    resetTransientState();
  }, [resetTransientState]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLocalError(null);
    setSuccessMessage(null);

    const trimmedEmail = email.trim();
    if (!EMAIL_REGEX.test(trimmedEmail)) {
      setLocalError("Please enter a valid email address.");
      return;
    }

    try {
      await resetPassword(trimmedEmail);
      setSuccessMessage(
        "If an account exists for that email, a password reset link has been sent. Please check your inbox."
      );
      setEmail("");
    } catch {
      // Error state is handled by useAuthStore
    }
  };

  const displayError = localError || error;

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-[var(--bg-primary)] px-4 sm:px-6 lg:px-8 py-20">
      <div className="w-full max-w-7xl flex flex-col md:flex-row rounded-3xl overflow-hidden shadow-[var(--shadow-hover)] bg-[var(--surface-card)] border border-[var(--border-primary)]">
        <AuthArtPanel />

        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, ease: "easeOut" }}
          className="w-full md:w-[55%] p-8 md:p-14 flex flex-col justify-center min-h-[650px] bg-[var(--surface-card)]"
        >
          <div className="max-w-md w-full mx-auto">
            <h2 className="text-3xl font-serif text-[var(--text-primary)] mb-3 font-light">
              Reset Password
            </h2>
            <p className="text-sm text-[var(--text-secondary)] mb-8">
              Enter the email address associated with your account and we&apos;ll send you a password reset link.
            </p>

            {displayError && (
              <div className="mb-6 text-sm text-red-800 bg-red-50 border border-red-200 p-4 rounded-2xl">
                {displayError}
              </div>
            )}

            {successMessage && (
              <div className="mb-6 text-sm text-emerald-900 bg-emerald-50 border border-emerald-200 p-4 rounded-2xl">
                {successMessage}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-6" noValidate>
              <div className="relative">
                <input
                  id="reset-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="luxury-input"
                  placeholder="Email Address"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="luxury-button-primary w-full"
              >
                {loading ? "Sending reset link..." : "Send Reset Link"}
              </button>
            </form>

            <div className="mt-8 text-center text-sm text-[var(--text-secondary)]">
              Remembered your password?{" "}
              <Link
                to="/login"
                className="text-[var(--text-primary)] font-medium hover:underline underline-offset-4"
              >
                Back to Login
              </Link>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
