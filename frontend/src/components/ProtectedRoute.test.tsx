import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { ProtectedRoute } from './ProtectedRoute';
import { AuthProvider } from '../context/AuthContext';

/**
 * Test wrapper to render ProtectedRoute within Router and Auth context
 */
function renderWithRouter(
  ui: React.ReactElement,
  { initialEntries = ['/protected'] }: { initialEntries?: string[] } = {}
) {
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<div>Login Page</div>} />
          <Route path="/protected" element={ui} />
          <Route path="/" element={<div>Dashboard Page</div>} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>
  );
}

/**
 * Helper to create a valid JWT token for testing
 * The AuthContext decodes the token to extract user info
 */
function createMockJWT(payload: { userId: string; email: string; role: string }): string {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payloadWithExp = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + 3600, // Expires in 1 hour
  };
  const body = btoa(JSON.stringify(payloadWithExp));
  const signature = btoa('fake-signature');
  return `${header}.${body}.${signature}`;
}

describe('ProtectedRoute', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
  });

  describe('when user is not authenticated', () => {
    it('redirects to login when no token exists', async () => {
      renderWithRouter(
        <ProtectedRoute>
          <div>Protected Content</div>
        </ProtectedRoute>
      );

      await waitFor(() => {
        expect(screen.getByText('Login Page')).toBeInTheDocument();
      });
      expect(screen.queryByText('Protected Content')).not.toBeInTheDocument();
    });

    it('redirects to login when token is expired', async () => {
      // Create an expired token
      const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
      const payload = btoa(JSON.stringify({
        userId: '1',
        email: 'test@example.com',
        role: 'user',
        exp: Math.floor(Date.now() / 1000) - 3600, // Expired 1 hour ago
      }));
      const expiredToken = `${header}.${payload}.${btoa('signature')}`;
      localStorage.setItem('token', expiredToken);

      renderWithRouter(
        <ProtectedRoute>
          <div>Protected Content</div>
        </ProtectedRoute>
      );

      await waitFor(() => {
        expect(screen.getByText('Login Page')).toBeInTheDocument();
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

    it('renders children when authenticated', async () => {
      renderWithRouter(
        <ProtectedRoute>
          <div>Protected Content</div>
        </ProtectedRoute>
      );

      await waitFor(() => {
        expect(screen.getByText('Protected Content')).toBeInTheDocument();
      });
      expect(screen.queryByText('Login Page')).not.toBeInTheDocument();
    });

    it('renders children for non-admin routes when user is regular user', async () => {
      renderWithRouter(
        <ProtectedRoute adminOnly={false}>
          <div>Regular Protected Content</div>
        </ProtectedRoute>
      );

      await waitFor(() => {
        expect(screen.getByText('Regular Protected Content')).toBeInTheDocument();
      });
    });
  });

  describe('admin-only routes', () => {
    it('redirects regular user to dashboard on admin route', async () => {
      const mockToken = createMockJWT({
        userId: '1',
        email: 'test@example.com',
        role: 'user',
      });
      localStorage.setItem('token', mockToken);

      renderWithRouter(
        <ProtectedRoute adminOnly>
          <div>Admin Content</div>
        </ProtectedRoute>
      );

      await waitFor(() => {
        expect(screen.getByText('Dashboard Page')).toBeInTheDocument();
      });
      expect(screen.queryByText('Admin Content')).not.toBeInTheDocument();
    });

    it('renders children for admin user on admin route', async () => {
      const mockToken = createMockJWT({
        userId: '1',
        email: 'admin@example.com',
        role: 'admin',
      });
      localStorage.setItem('token', mockToken);

      renderWithRouter(
        <ProtectedRoute adminOnly>
          <div>Admin Content</div>
        </ProtectedRoute>
      );

      await waitFor(() => {
        expect(screen.getByText('Admin Content')).toBeInTheDocument();
      });
    });

    it('allows admin user to access non-admin routes', async () => {
      const mockToken = createMockJWT({
        userId: '1',
        email: 'admin@example.com',
        role: 'admin',
      });
      localStorage.setItem('token', mockToken);

      renderWithRouter(
        <ProtectedRoute>
          <div>Protected Content</div>
        </ProtectedRoute>
      );

      await waitFor(() => {
        expect(screen.getByText('Protected Content')).toBeInTheDocument();
      });
    });
  });

  describe('edge cases', () => {
    it('redirects to login when token is invalid', async () => {
      localStorage.setItem('token', 'invalid-token');

      renderWithRouter(
        <ProtectedRoute>
          <div>Protected Content</div>
        </ProtectedRoute>
      );

      await waitFor(() => {
        expect(screen.getByText('Login Page')).toBeInTheDocument();
      });
    });

    it('redirects to dashboard on admin route when user is not admin', async () => {
      const mockToken = createMockJWT({
        userId: '1',
        email: 'user@example.com',
        role: 'user',
      });
      localStorage.setItem('token', mockToken);

      renderWithRouter(
        <ProtectedRoute adminOnly>
          <div>Admin Content</div>
        </ProtectedRoute>
      );

      await waitFor(() => {
        expect(screen.getByText('Dashboard Page')).toBeInTheDocument();
      });
    });
  });
});
