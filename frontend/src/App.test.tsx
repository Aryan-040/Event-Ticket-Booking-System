import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { MemoryRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AuthProvider } from './context/AuthContext';
import {
  LoginPage,
  RegisterPage,
  DashboardPage,
  MyBookingsPage,
  AdminEventsPage,
} from './pages';

/**
 * Helper to create a valid JWT token for testing
 */
function createMockJWT(payload: { userId: string; email: string; role: string }): string {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payloadWithExp = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + 3600,
  };
  const body = btoa(JSON.stringify(payloadWithExp));
  const signature = btoa('fake-signature');
  return `${header}.${body}.${signature}`;
}

/**
 * Test wrapper that mimics App's route structure but uses MemoryRouter
 * for more predictable testing behavior
 */
function TestApp({ initialEntries = ['/'] }: { initialEntries?: string[] }) {
  return (
    <MemoryRouter initialEntries={initialEntries}>
      <AuthProvider>
        <div className="min-h-screen bg-gray-50 flex flex-col">
          <main>
            <Routes>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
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
              <Route
                path="/admin/events"
                element={
                  <ProtectedRoute adminOnly>
                    <AdminEventsPage />
                  </ProtectedRoute>
                }
              />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>
        </div>
      </AuthProvider>
    </MemoryRouter>
  );
}

describe('App Routing', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
  });

  describe('when user is not authenticated', () => {
    it('renders login page when navigating to /login', async () => {
      render(<TestApp initialEntries={['/login']} />);
      await waitFor(() => {
        expect(screen.getByRole('heading', { name: /sign in/i })).toBeInTheDocument();
      });
      expect(screen.getByText(/Sign in to your account/i)).toBeInTheDocument();
    });

    it('renders register page when navigating to /register', async () => {
      render(<TestApp initialEntries={['/register']} />);
      await waitFor(() => {
        expect(screen.getByRole('heading', { name: /register/i })).toBeInTheDocument();
      });
    });

    it('redirects to login from protected route /', async () => {
      render(<TestApp initialEntries={['/']} />);
      await waitFor(() => {
        expect(screen.getByRole('heading', { name: /sign in/i })).toBeInTheDocument();
      });
    });

    it('redirects to login from protected route /bookings', async () => {
      render(<TestApp initialEntries={['/bookings']} />);
      await waitFor(() => {
        expect(screen.getByRole('heading', { name: /sign in/i })).toBeInTheDocument();
      });
    });

    it('redirects to login from admin route /admin/events', async () => {
      render(<TestApp initialEntries={['/admin/events']} />);
      await waitFor(() => {
        expect(screen.getByRole('heading', { name: /sign in/i })).toBeInTheDocument();
      });
    });
  });

  describe('when user is authenticated', () => {
    beforeEach(() => {
      const mockToken = createMockJWT({
        userId: '1',
        email: 'test@example.com',
        role: 'user',
      });
      localStorage.setItem('token', mockToken);
    });

    it('renders dashboard page on /', async () => {
      render(<TestApp initialEntries={['/']} />);
      await waitFor(() => {
        expect(screen.getByText(/Upcoming Events/i)).toBeInTheDocument();
      });
    });

    it('renders my bookings page on /bookings', async () => {
      render(<TestApp initialEntries={['/bookings']} />);
      await waitFor(() => {
        expect(screen.getByText(/My Bookings/i)).toBeInTheDocument();
      });
    });

    it('redirects regular user from admin route to dashboard', async () => {
      render(<TestApp initialEntries={['/admin/events']} />);
      await waitFor(() => {
        expect(screen.getByText(/Upcoming Events/i)).toBeInTheDocument();
      });
    });
  });

  describe('when user is an admin', () => {
    beforeEach(() => {
      const mockToken = createMockJWT({
        userId: '1',
        email: 'admin@example.com',
        role: 'admin',
      });
      localStorage.setItem('token', mockToken);
    });

    it('renders admin events page on /admin/events', async () => {
      render(<TestApp initialEntries={['/admin/events']} />);
      await waitFor(() => {
        expect(screen.getByText(/Event Management/i)).toBeInTheDocument();
      });
    });

    it('renders dashboard page on /', async () => {
      render(<TestApp initialEntries={['/']} />);
      await waitFor(() => {
        expect(screen.getByText(/Upcoming Events/i)).toBeInTheDocument();
      });
    });
  });
});
