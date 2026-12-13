import { useState, useCallback, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, Link, useLocation, useNavigate } from 'react-router-dom';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AuthProvider } from './context/AuthContext';
import { useAuth } from './hooks/useAuth';
import {
  LoginPage,
  RegisterPage,
  DashboardPage,
  MyBookingsPage,
  AdminEventsPage,
} from './pages';

/**
 * Navigation component that shows different links based on auth state
 * Uses AuthContext for state management and logout functionality
 * 
 * **Validates: Requirement 14.4** - Responsive navigation for mobile/tablet/desktop
 */
function Navigation() {
  const location = useLocation();
  const navigate = useNavigate();
  const { isAuthenticated, isAdmin, user, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  
  const userName = user?.name || '';
  
  /**
   * Handle logout - clears auth state and redirects to login
   */
  const handleLogout = useCallback(() => {
    logout();
    navigate('/login');
    setMobileMenuOpen(false);
  }, [logout, navigate]);

  /**
   * Close mobile menu when route changes
   */
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  /**
   * Close mobile menu when clicking outside
   */
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);
  
  // Don't show full nav on login/register pages
  const isAuthPage = location.pathname === '/login' || location.pathname === '/register';

  /**
   * Toggle mobile menu
   */
  const toggleMobileMenu = useCallback(() => {
    setMobileMenuOpen((prev) => !prev);
  }, []);

  /**
   * Get link classes with active state
   */
  const getLinkClasses = (path: string, isMobile = false) => {
    const isActive = location.pathname === path;
    const baseClasses = isMobile
      ? 'block px-4 py-3 text-base font-medium transition-colors min-h-[44px] flex items-center'
      : 'px-3 py-2 text-sm font-medium transition-colors min-h-[44px] flex items-center';
    
    return `${baseClasses} ${
      isActive
        ? 'text-primary-600 bg-primary-50 md:bg-transparent'
        : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50 md:hover:bg-transparent'
    }`;
  };
  
  return (
    <header className="bg-white shadow-sm relative z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <div className="flex items-center flex-shrink-0">
            <Link 
              to="/" 
              className="text-lg sm:text-xl font-bold text-primary-600 truncate"
            >
              <span className="hidden sm:inline">Event Ticket Booking</span>
              <span className="sm:hidden">EventTix</span>
            </Link>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center space-x-1">
            {isAuthenticated ? (
              <>
                <Link to="/" className={getLinkClasses('/')}>
                  Events
                </Link>
                <Link to="/bookings" className={getLinkClasses('/bookings')}>
                  My Bookings
                </Link>
                {isAdmin && (
                  <Link to="/admin/events" className={getLinkClasses('/admin/events')}>
                    Admin
                  </Link>
                )}
                <span className="text-gray-300 mx-2">|</span>
                <span className="text-gray-600 text-sm px-2 truncate max-w-[120px]" title={userName}>
                  {userName}
                </span>
                <button
                  onClick={handleLogout}
                  className="px-3 py-2 text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors min-h-[44px] flex items-center"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                {!isAuthPage && (
                  <>
                    <Link 
                      to="/login" 
                      className="px-3 py-2 text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors min-h-[44px] flex items-center"
                    >
                      Login
                    </Link>
                    <Link to="/register" className="btn-primary ml-2">
                      Sign Up
                    </Link>
                  </>
                )}
                {isAuthPage && (
                  location.pathname === '/login' ? (
                    <Link to="/register" className="btn-primary">
                      Sign Up
                    </Link>
                  ) : (
                    <Link 
                      to="/login" 
                      className="px-3 py-2 text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors min-h-[44px] flex items-center"
                    >
                      Login
                    </Link>
                  )
                )}
              </>
            )}
          </nav>

          {/* Mobile Menu Button */}
          <div className="md:hidden flex items-center">
            {/* Show login/signup on mobile for auth pages */}
            {!isAuthenticated && isAuthPage && (
              <div className="mr-2">
                {location.pathname === '/login' ? (
                  <Link to="/register" className="btn-primary text-sm px-3 py-1.5">
                    Sign Up
                  </Link>
                ) : (
                  <Link 
                    to="/login" 
                    className="text-sm font-medium text-gray-600 hover:text-gray-900 px-3 py-2"
                  >
                    Login
                  </Link>
                )}
              </div>
            )}
            
            {/* Hamburger menu only for authenticated users or non-auth pages */}
            {(isAuthenticated || !isAuthPage) && (
              <button
                type="button"
                onClick={toggleMobileMenu}
                className="inline-flex items-center justify-center p-2 rounded-md text-gray-600 hover:text-gray-900 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-primary-500 min-h-[44px] min-w-[44px]"
                aria-expanded={mobileMenuOpen}
                aria-controls="mobile-menu"
                aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
              >
                {mobileMenuOpen ? (
                  <svg
                    className="h-6 w-6"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                ) : (
                  <svg
                    className="h-6 w-6"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M4 6h16M4 12h16M4 18h16"
                    />
                  </svg>
                )}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Menu Dropdown */}
      {mobileMenuOpen && (
        <>
          {/* Backdrop */}
          <div 
            className="fixed inset-0 bg-black bg-opacity-25 md:hidden z-30"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          
          {/* Menu */}
          <nav
            id="mobile-menu"
            className="md:hidden absolute top-16 left-0 right-0 bg-white border-t border-gray-200 shadow-lg z-40"
          >
            <div className="px-2 pt-2 pb-3 space-y-1">
              {isAuthenticated ? (
                <>
                  {/* User info */}
                  <div className="px-4 py-3 border-b border-gray-100 mb-2">
                    <p className="text-sm font-medium text-gray-900 truncate">{userName}</p>
                    <p className="text-xs text-gray-500">{isAdmin ? 'Administrator' : 'User'}</p>
                  </div>
                  
                  <Link to="/" className={getLinkClasses('/', true)}>
                    <svg className="w-5 h-5 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                    Events
                  </Link>
                  <Link to="/bookings" className={getLinkClasses('/bookings', true)}>
                    <svg className="w-5 h-5 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z" />
                    </svg>
                    My Bookings
                  </Link>
                  {isAdmin && (
                    <Link to="/admin/events" className={getLinkClasses('/admin/events', true)}>
                      <svg className="w-5 h-5 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      </svg>
                      Admin Panel
                    </Link>
                  )}
                  
                  <div className="border-t border-gray-100 mt-2 pt-2">
                    <button
                      onClick={handleLogout}
                      className="w-full flex items-center px-4 py-3 text-base font-medium text-red-600 hover:bg-red-50 transition-colors min-h-[44px]"
                    >
                      <svg className="w-5 h-5 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                      </svg>
                      Logout
                    </button>
                  </div>
                </>
              ) : (
                !isAuthPage && (
                  <>
                    <Link
                      to="/login"
                      className="block px-4 py-3 text-base font-medium text-gray-600 hover:text-gray-900 hover:bg-gray-50 min-h-[44px] flex items-center"
                    >
                      Login
                    </Link>
                    <Link
                      to="/register"
                      className="block mx-4 mt-2 px-4 py-3 text-center text-base font-medium text-white bg-primary-600 hover:bg-primary-700 rounded-lg min-h-[44px]"
                    >
                      Sign Up
                    </Link>
                  </>
                )
              )}
            </div>
          </nav>
        </>
      )}
    </header>
  );
}

/**
 * AppContent component - contains the main app structure
 * Must be rendered inside BrowserRouter and AuthProvider
 */
function AppContent() {
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Header with Navigation */}
      <Navigation />

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex-grow w-full">
        <Routes>
          {/* Public Routes */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          
          {/* Protected Routes - Require Authentication */}
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <DashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/bookings"
            element={
              <ProtectedRoute>
                <MyBookingsPage />
              </ProtectedRoute>
            }
          />
          
          {/* Admin Only Routes */}
          <Route
            path="/admin/events"
            element={
              <ProtectedRoute adminOnly>
                <AdminEventsPage />
              </ProtectedRoute>
            }
          />
          
          {/* Catch-all redirect */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>

      {/* Footer */}
      <footer className="bg-white border-t mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <p className="text-center text-gray-500 text-sm">
            © {new Date().getFullYear()} Event Ticket Booking System. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}

/**
 * App component - root component with providers
 * Wraps the application with necessary context providers
 */
function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
