import { useEffect, useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { consumePostAuthRedirect, useAuthStore } from "@/lib/auth";

function extractUrlError(search, hash) {
  const searchParams = new URLSearchParams(search);
  const hashParams = new URLSearchParams(hash.startsWith("#") ? hash.slice(1) : hash);

  const errorCode = searchParams.get("error") || hashParams.get("error");
  const errorDescription =
    searchParams.get("error_description") || hashParams.get("error_description");

  if (!errorCode && !errorDescription) return null;

  if (errorCode === "access_denied") {
    return "Google sign-in was cancelled. You can try again anytime.";
  }

  return (
    errorDescription ||
    "Authentication could not be completed. Please try signing in again."
  );
}

export default function AuthCallbackPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const user = useAuthStore((state) => state.user);
  const authInitialized = useAuthStore((state) => state.authInitialized);
  const initializeAuth = useAuthStore((state) => state.initializeAuth);
  const resetTransientState = useAuthStore((state) => state.resetTransientState);

  const [callbackError, setCallbackError] = useState(() =>
    extractUrlError(location.search, location.hash)
  );

  useEffect(() => {
    resetTransientState();
    initializeAuth();
  }, [initializeAuth, resetTransientState]);

  useEffect(() => {
    const urlError = extractUrlError(location.search, location.hash);
    if (urlError) {
      setCallbackError(urlError);
      return;
    }

    if (authInitialized && user) {
      const target = consumePostAuthRedirect();
      navigate(target, { replace: true });
    }
  }, [authInitialized, user, location.search, location.hash, navigate]);

  useEffect(() => {
    if (callbackError || !authInitialized || user) return;

    const timer = setTimeout(() => {
      setCallbackError(
        "Unable to complete sign-in. The authentication session may have expired or been cancelled."
      );
    }, 4000);

    return () => clearTimeout(timer);
  }, [callbackError, authInitialized, user]);

  return (
    <div className="min-h-[75vh] w-full flex items-center justify-center bg-[var(--bg-primary)] px-4 sm:px-6 lg:px-8 py-20">
      <div className="w-full max-w-md rounded-3xl border border-[var(--border-primary)] bg-[var(--surface-card)] p-8 md:p-10 text-center shadow-[var(--shadow-soft)] space-y-6">
        {callbackError ? (
          <>
            <h1 className="text-2xl font-serif font-light text-[var(--text-primary)]">
              Authentication Issue
            </h1>
            <div className="text-sm text-red-800 bg-red-50 border border-red-200 p-4 rounded-2xl">
              {callbackError}
            </div>
            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <Link to="/login" className="luxury-button-primary flex-1 text-center">
                Back to Login
              </Link>
              <Link to="/signup" className="luxury-button-secondary flex-1 text-center">
                Sign Up
              </Link>
            </div>
          </>
        ) : (
          <>
            <h1 className="text-2xl font-serif font-light text-[var(--text-primary)]">
              Completing Sign In
            </h1>
            <p className="text-sm text-[var(--text-secondary)]">
              Please wait while we verify your session and redirect you...
            </p>
          </>
        )}
      </div>
    </div>
  );
}
