import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

interface ProtectedRouteProps {
  children: React.ReactNode;
  adminOnly?: boolean;
}

/**
 * ProtectedRoute component that wraps routes requiring authentication.
 * 
 * - Redirects to /login if user is not authenticated
 * - Redirects to / if adminOnly is true and user is not an admin
 * 
 * Uses AuthContext to check authentication state.
 */
export function ProtectedRoute({ children, adminOnly = false }: ProtectedRouteProps) {
  const location = useLocation();
  const { isAuthenticated, isAdmin, loading } = useAuth();
  
  // Show nothing while auth state is loading
  // This prevents flash of login page on refresh
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
      </div>
    );
  }
  
  // If not authenticated, redirect to login
  if (!isAuthenticated) {
    // Save the attempted location for redirecting after login
    return <Navigate to="/login" state={{ from: location }} replace />;
  }
  
  // If adminOnly route and user is not admin, redirect to dashboard
  if (adminOnly && !isAdmin) {
    return <Navigate to="/" replace />;
  }
  
  // User is authenticated (and is admin if required), render children
  return <>{children}</>;
}

export default ProtectedRoute;
