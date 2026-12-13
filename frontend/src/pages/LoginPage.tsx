import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

/**
 * LoginPage - User authentication page
 * Validates: Requirements 13.2, 13.3, 13.4
 * - 13.2: Login form with email and password
 * - 13.3: Store token and redirect on success
 * - 13.4: Display validation errors inline
 */
export function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState('');
  
  const navigate = useNavigate();
  const { login } = useAuth();

  /**
   * Validate form inputs
   * @returns true if validation passes, false otherwise
   */
  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};
    
    // Validate email is not empty
    if (!email.trim()) {
      newErrors.email = 'Email is required';
    } else {
      // Validate email format
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        newErrors.email = 'Please enter a valid email address';
      }
    }
    
    // Validate password is not empty
    if (!password) {
      newErrors.password = 'Password is required';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  /**
   * Handle form submission
   */
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Clear previous API error
    setApiError('');
    
    // Validate form
    if (!validate()) {
      return;
    }
    
    setLoading(true);
    
    try {
      await login(email, password);
      navigate('/');
    } catch (error) {
      if (error instanceof Error) {
        setApiError(error.message || 'Login failed. Please try again.');
      } else {
        setApiError('An unexpected error occurred. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  /**
   * Handle email input change
   */
  const handleEmailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setEmail(e.target.value);
    // Clear email error when user starts typing
    if (errors.email) {
      setErrors((prev) => {
        const { email: _, ...rest } = prev;
        return rest;
      });
    }
  };

  /**
   * Handle password input change
   */
  const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setPassword(e.target.value);
    // Clear password error when user starts typing
    if (errors.password) {
      setErrors((prev) => {
        const { password: _, ...rest } = prev;
        return rest;
      });
    }
  };

  return (
    <div className="min-h-[60vh] flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        <div>
          <h1 className="text-center text-3xl font-extrabold text-gray-900">
            Sign In
          </h1>
          <p className="mt-2 text-center text-sm text-gray-600">
            Sign in to your account to book tickets
          </p>
        </div>
        
        <form className="mt-8 space-y-6" onSubmit={handleSubmit} noValidate>
          {/* API Error Display */}
          {apiError && (
            <div
              role="alert"
              className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-md text-sm"
            >
              {apiError}
            </div>
          )}
          
          <div className="space-y-4">
            {/* Email Field */}
            <div>
              <label
                htmlFor="email"
                className="block text-sm font-medium text-gray-700"
              >
                Email address
                <span className="text-red-500 ml-1" aria-hidden="true">*</span>
              </label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                required
                aria-required="true"
                aria-invalid={!!errors.email}
                aria-describedby={errors.email ? 'email-error' : undefined}
                value={email}
                onChange={handleEmailChange}
                className={`mt-1 block w-full px-3 py-2 border rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm ${
                  errors.email
                    ? 'border-red-300 text-red-900 focus:ring-red-500 focus:border-red-500'
                    : 'border-gray-300'
                }`}
                placeholder="you@example.com"
              />
              {errors.email && (
                <p
                  id="email-error"
                  role="alert"
                  className="mt-1 text-sm text-red-600"
                >
                  {errors.email}
                </p>
              )}
            </div>
            
            {/* Password Field */}
            <div>
              <label
                htmlFor="password"
                className="block text-sm font-medium text-gray-700"
              >
                Password
                <span className="text-red-500 ml-1" aria-hidden="true">*</span>
              </label>
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                required
                aria-required="true"
                aria-invalid={!!errors.password}
                aria-describedby={errors.password ? 'password-error' : undefined}
                value={password}
                onChange={handlePasswordChange}
                className={`mt-1 block w-full px-3 py-2 border rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm ${
                  errors.password
                    ? 'border-red-300 text-red-900 focus:ring-red-500 focus:border-red-500'
                    : 'border-gray-300'
                }`}
                placeholder="Enter your password"
              />
              {errors.password && (
                <p
                  id="password-error"
                  role="alert"
                  className="mt-1 text-sm text-red-600"
                >
                  {errors.password}
                </p>
              )}
            </div>
          </div>

          {/* Submit Button */}
          <div>
            <button
              type="submit"
              disabled={loading}
              className={`w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 ${
                loading
                  ? 'bg-indigo-400 cursor-not-allowed'
                  : 'bg-indigo-600 hover:bg-indigo-700'
              }`}
            >
              {loading ? (
                <>
                  <svg
                    className="animate-spin -ml-1 mr-3 h-5 w-5 text-white"
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    role="status"
                    aria-label="Loading"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    />
                  </svg>
                  Signing in...
                </>
              ) : (
                'Sign In'
              )}
            </button>
          </div>
        </form>
        
        {/* Register Link */}
        <div className="text-center">
          <p className="text-sm text-gray-600">
            Don't have an account?{' '}
            <Link
              to="/register"
              className="font-medium text-indigo-600 hover:text-indigo-500"
            >
              Create account
            </Link>
          </p>
        </div>

        {/* Demo Credentials */}
        <div className="mt-6 rounded-lg border border-dashed border-indigo-200 bg-indigo-50 p-4">
          <p className="text-xs font-semibold text-indigo-500 uppercase tracking-wide mb-3">
            Demo Accounts
          </p>
          <div className="flex flex-col sm:flex-row gap-2">
            <button
              type="button"
              onClick={() => { setEmail('admin@example.com'); setPassword('admin1234'); setApiError(''); setErrors({}); }}
              className="flex-1 text-left px-3 py-2 rounded-md bg-white border border-indigo-200 hover:border-indigo-400 hover:bg-indigo-50 transition-colors group"
            >
              <span className="block text-xs font-medium text-indigo-700 group-hover:text-indigo-900">
                🛡️ Admin
              </span>
              <span className="block text-xs text-gray-500 mt-0.5">admin@example.com</span>
            </button>
            <button
              type="button"
              onClick={() => { setEmail('ankit@gmail.com'); setPassword('password123'); setApiError(''); setErrors({}); }}
              className="flex-1 text-left px-3 py-2 rounded-md bg-white border border-indigo-200 hover:border-indigo-400 hover:bg-indigo-50 transition-colors group"
            >
              <span className="block text-xs font-medium text-indigo-700 group-hover:text-indigo-900">
                👤 User
              </span>
              <span className="block text-xs text-gray-500 mt-0.5">ankit@gmail.com</span>
            </button>
          </div>
          <p className="text-xs text-gray-400 mt-2">Click a card to auto-fill credentials</p>
        </div>
      </div>
    </div>
  );
}

export default LoginPage;
