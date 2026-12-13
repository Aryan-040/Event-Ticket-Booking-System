import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import { useAuth } from '../hooks/useAuth';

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
 * Simple component to test logout functionality
 */
function LogoutTestComponent() {
  const { isAuthenticated, logout, user, isAdmin } = useAuth();
  
  return (
    <div>
      {isAuthenticated ? (
        <>
          <span data-testid="user-info">{user?.email}</span>
          <span data-testid="admin-status">{isAdmin ? 'admin' : 'user'}</span>
          <button onClick={logout} data-testid="logout-btn">
            Logout
          </button>
        </>
      ) : (
        <span data-testid="not-authenticated">Not Logged In</span>
      )}
    </div>
  );
}

describe('Logout Functionality', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('shows logout button when authenticated', async () => {
    const mockToken = createMockJWT({
      userId: '1',
      email: 'test@example.com',
      role: 'user',
    });
    localStorage.setItem('token', mockToken);

    render(
      <MemoryRouter>
        <AuthProvider>
          <LogoutTestComponent />
        </AuthProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByTestId('logout-btn')).toBeInTheDocument();
    });
  });

  it('shows not authenticated when no token', async () => {
    render(
      <MemoryRouter>
        <AuthProvider>
          <LogoutTestComponent />
        </AuthProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByTestId('not-authenticated')).toBeInTheDocument();
    });
    expect(screen.queryByTestId('logout-btn')).not.toBeInTheDocument();
  });

  it('clears localStorage when logout is called', async () => {
    const mockToken = createMockJWT({
      userId: '1',
      email: 'test@example.com',
      role: 'user',
    });
    localStorage.setItem('token', mockToken);

    render(
      <MemoryRouter>
        <AuthProvider>
          <LogoutTestComponent />
        </AuthProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByTestId('logout-btn')).toBeInTheDocument();
    });

    const logoutButton = screen.getByTestId('logout-btn');
    fireEvent.click(logoutButton);

    // Verify localStorage is cleared
    await waitFor(() => {
      expect(localStorage.getItem('token')).toBeNull();
    });
  });

  it('updates auth state after logout', async () => {
    const mockToken = createMockJWT({
      userId: '1',
      email: 'test@example.com',
      role: 'user',
    });
    localStorage.setItem('token', mockToken);

    render(
      <MemoryRouter>
        <AuthProvider>
          <LogoutTestComponent />
        </AuthProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByTestId('logout-btn')).toBeInTheDocument();
    });

    const logoutButton = screen.getByTestId('logout-btn');
    fireEvent.click(logoutButton);

    // After logout, should show not authenticated
    await waitFor(() => {
      expect(screen.getByTestId('not-authenticated')).toBeInTheDocument();
    });
    expect(screen.queryByTestId('logout-btn')).not.toBeInTheDocument();
  });

  it('correctly identifies admin users', async () => {
    const mockToken = createMockJWT({
      userId: '1',
      email: 'admin@example.com',
      role: 'admin',
    });
    localStorage.setItem('token', mockToken);

    render(
      <MemoryRouter>
        <AuthProvider>
          <LogoutTestComponent />
        </AuthProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByTestId('admin-status')).toHaveTextContent('admin');
    });
  });

  it('correctly identifies regular users', async () => {
    const mockToken = createMockJWT({
      userId: '1',
      email: 'user@example.com',
      role: 'user',
    });
    localStorage.setItem('token', mockToken);

    render(
      <MemoryRouter>
        <AuthProvider>
          <LogoutTestComponent />
        </AuthProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByTestId('admin-status')).toHaveTextContent('user');
    });
  });
});
