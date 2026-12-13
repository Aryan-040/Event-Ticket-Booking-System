import { useContext } from 'react';
import { AuthContext, AuthContextValue } from '../context/AuthContext';

/**
 * Custom hook for accessing authentication context
 * 
 * Provides access to:
 * - user: The current authenticated user (or null)
 * - token: The JWT token (or null)
 * - isAdmin: Whether the user has admin role
 * - isAuthenticated: Whether a user is currently logged in
 * - login: Function to authenticate a user
 * - register: Function to register a new user
 * - logout: Function to log out the current user
 * - loading: Whether auth state is being initialized
 * 
 * @throws Error if used outside of AuthProvider
 * @returns AuthContextValue
 * 
 * @example
 * ```tsx
 * function MyComponent() {
 *   const { user, isAuthenticated, login, logout } = useAuth();
 *   
 *   if (!isAuthenticated) {
 *     return <LoginForm onSubmit={login} />;
 *   }
 *   
 *   return (
 *     <div>
 *       <p>Welcome, {user?.name}!</p>
 *       <button onClick={logout}>Logout</button>
 *     </div>
 *   );
 * }
 * ```
 */
export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  
  return context;
}

export default useAuth;
