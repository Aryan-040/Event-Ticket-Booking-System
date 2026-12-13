import React, { createContext, useState, useEffect, useCallback, useMemo } from 'react';
import { User } from '../types';
import { RegisterData, JWTPayload } from '../types/auth';

const TOKEN_KEY = 'token';

/**
 * AuthContext value interface
 * Provides authentication state and methods across the application
 */
export interface AuthContextValue {
  user: User | null;
  token: string | null;
  isAdmin: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (data: RegisterData) => Promise<void>;
  logout: () => void;
  loading: boolean;
}

/**
 * Default context value - used when provider is not available
 */
const defaultContextValue: AuthContextValue = {
  user: null,
  token: null,
  isAdmin: false,
  isAuthenticated: false,
  login: async () => { throw new Error('AuthProvider not initialized'); },
  register: async () => { throw new Error('AuthProvider not initialized'); },
  logout: () => { throw new Error('AuthProvider not initialized'); },
  loading: true,
};

/**
 * AuthContext for managing authentication state
 */
export const AuthContext = createContext<AuthContextValue>(defaultContextValue);

/**
 * Decode a JWT token to extract payload (without verification)
 * Note: Verification is done server-side; this is only for reading claims
 */
function decodeJWT(token: string): JWTPayload | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) {
      return null;
    }
    
    const payload = parts[1];
    // Handle URL-safe base64 encoding
    const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
    const decoded = atob(base64);
    return JSON.parse(decoded) as JWTPayload;
  } catch {
    return null;
  }
}

/**
 * Check if a token is expired
 */
function isTokenExpired(payload: JWTPayload): boolean {
  const currentTime = Math.floor(Date.now() / 1000);
  return payload.exp < currentTime;
}

/**
 * Extract user from JWT payload
 */
function getUserFromPayload(payload: JWTPayload): User {
  return {
    id: payload.userId,
    email: payload.email,
    name: '', // Name is not in JWT, will be populated after login/register
    role: payload.role,
    createdAt: '',
    updatedAt: '',
  };
}

/**
 * Props for AuthProvider component
 */
interface AuthProviderProps {
  children: React.ReactNode;
}

/**
 * AuthProvider component
 * Manages authentication state and provides context to children
 */
export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  /**
   * Load token from localStorage on mount
   * Validates the token and sets user state if valid
   */
  useEffect(() => {
    const initializeAuth = () => {
      try {
        const savedToken = localStorage.getItem(TOKEN_KEY);
        
        if (savedToken) {
          const payload = decodeJWT(savedToken);
          
          if (payload && !isTokenExpired(payload)) {
            setToken(savedToken);
            setUser(getUserFromPayload(payload));
          } else {
            // Token is invalid or expired, clear it
            localStorage.removeItem(TOKEN_KEY);
          }
        }
      } catch (error) {
        // If anything goes wrong, clear the stored token
        localStorage.removeItem(TOKEN_KEY);
        console.error('Error initializing auth:', error);
      } finally {
        setLoading(false);
      }
    };

    initializeAuth();
  }, []);

  /**
   * Login with email and password
   * Calls the API, stores token, and sets user state
   * @throws Error if login fails
   */
  const login = useCallback(async (email: string, password: string): Promise<void> => {
    const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';
    
    const response = await fetch(`${apiUrl}/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email, password }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error?.message || 'Login failed');
    }

    const data = await response.json();
    const { token: newToken, user: userData } = data.data || data;

    // Store token in localStorage for persistence
    localStorage.setItem(TOKEN_KEY, newToken);
    
    // Update state
    setToken(newToken);
    setUser(userData);
  }, []);

  /**
   * Register a new user
   * Calls the API - does NOT auto-login after registration
   * @throws Error if registration fails
   */
  const register = useCallback(async (data: RegisterData): Promise<void> => {
    const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';
    
    const response = await fetch(`${apiUrl}/auth/register`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error?.message || 'Registration failed');
    }

    // Registration successful - user should login separately
    // This follows a common pattern where registration doesn't auto-login
  }, []);

  /**
   * Logout the current user
   * Clears token from localStorage and resets state
   */
  const logout = useCallback((): void => {
    localStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setUser(null);
  }, []);

  /**
   * Computed properties
   */
  const isAuthenticated = useMemo(() => !!token && !!user, [token, user]);
  const isAdmin = useMemo(() => user?.role === 'admin', [user]);

  /**
   * Memoized context value to prevent unnecessary re-renders
   */
  const contextValue = useMemo<AuthContextValue>(
    () => ({
      user,
      token,
      isAdmin,
      isAuthenticated,
      login,
      register,
      logout,
      loading,
    }),
    [user, token, isAdmin, isAuthenticated, login, register, logout, loading]
  );

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
};

export default AuthContext;
