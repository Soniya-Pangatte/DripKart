import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuthStore } from "@/lib/auth";

function getSafeRedirect(from) {
  if (typeof from === "string" && from.startsWith("/") && !from.startsWith("//")) {
    return from;
  }
  return "/";
}

export default function GuestRoute({ children }) {
  const user = useAuthStore((state) => state.user);
  const authInitialized = useAuthStore((state) => state.authInitialized);
  const location = useLocation();

  if (!authInitialized) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center bg-[var(--bg-primary)] text-[var(--text-secondary)]">
        <p className="text-sm font-medium tracking-widest uppercase">
          Loading...
        </p>
      </div>
    );
  }

  if (user) {
    const destination = getSafeRedirect(location.state?.from);
    return <Navigate to={destination} replace />;
  }

  return children ? children : <Outlet />;
}
