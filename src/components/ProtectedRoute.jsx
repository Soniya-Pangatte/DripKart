import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuthStore } from "@/lib/auth";

export default function ProtectedRoute({ children }) {
  const user = useAuthStore((state) => state.user);
  const authInitialized = useAuthStore((state) => state.authInitialized);
  const location = useLocation();

  if (!authInitialized) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center bg-[var(--bg-primary)] text-[var(--text-secondary)]">
        <p className="text-sm font-medium tracking-widest uppercase">
          Verifying session...
        </p>
      </div>
    );
  }

  if (!user) {
    const from = `${location.pathname}${location.search}${location.hash}`;
    return <Navigate to="/login" state={{ from }} replace />;
  }

  return children ? children : <Outlet />;
}
