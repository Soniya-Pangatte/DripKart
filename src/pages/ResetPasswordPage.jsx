import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { useAuthStore } from "@/lib/auth";
import { AuthArtPanel } from "@/components/AuthArtPanel";

export default function ResetPasswordPage() {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const session = useAuthStore((state) => state.session);
  const authInitialized = useAuthStore((state) => state.authInitialized);
  const isPasswordRecovery = useAuthStore((state) => state.isPasswordRecovery);
  const updatePassword = useAuthStore((state) => state.updatePassword);
  const loading = useAuthStore((state) => state.loading);
  const error = useAuthStore((state) => state.error);
  const resetTransientState = useAuthStore((state) => state.resetTransientState);

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [localError, setLocalError] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);

  useEffect(() => {
    resetTransientState();
  }, [resetTransientState]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLocalError(null);
    setSuccessMessage(null);

    if (password.length < 6) {
      setLocalError("Password must be at least 6 characters long.");
      return;
    }

    if (password !== confirmPassword) {
      setLocalError("Passwords do not match.");
      return;
    }

    try {
      await updatePassword(password);
      setSuccessMessage("Your password has been updated successfully.");
      setPassword("");
      setConfirmPassword("");
      setTimeout(() => {
        navigate("/", { replace: true });
      }, 1500);
    } catch {
      // Error state is managed by useAuthStore
    }
  };

  const hasRecoveryAccess = Boolean(session || user || isPasswordRecovery);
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
              Set New Password
            </h2>

            {!authInitialized ? (
              <p className="text-sm text-[var(--text-secondary)]">
                Verifying recovery session...
              </p>
            ) : !hasRecoveryAccess ? (
              <div className="space-y-6 mt-4">
                <div className="text-sm text-red-800 bg-red-50 border border-red-200 p-4 rounded-2xl">
                  This password reset link is invalid or has expired. Please request a new one.
                </div>
                <Link
                  to="/forgot-password"
                  className="luxury-button-primary inline-block w-full text-center"
                >
                  Request New Reset Link
                </Link>
              </div>
            ) : (
              <>
                <p className="text-sm text-[var(--text-secondary)] mb-8">
                  Choose a strong new password for your DripKart account.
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

                <form onSubmit={handleSubmit} className="space-y-5" noValidate>
                  <div className="relative">
                    <input
                      id="new-password"
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="luxury-input"
                      placeholder="New Password (min 6 characters)"
                    />
                  </div>

                  <div className="relative">
                    <input
                      id="confirm-new-password"
                      type="password"
                      required
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="luxury-input"
                      placeholder="Confirm New Password"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="luxury-button-primary w-full"
                  >
                    {loading ? "Updating password..." : "Update Password"}
                  </button>
                </form>
              </>
            )}
          </div>
        </motion.div>
      </div>
    </div>
  );
}
