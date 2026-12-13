import { describe, it, expect, vi, beforeEach, Mock } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BrowserRouter, MemoryRouter } from 'react-router-dom';
import { AuthProvider, AuthContext, AuthContextValue } from '../context/AuthContext';
import RegisterPage from './RegisterPage';

// Mock the useNavigate hook
const mockNavigate = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

/**
 * Test utility to render RegisterPage with all necessary providers
 */
const renderRegisterPage = () => {
  return render(
    <BrowserRouter>
      <AuthProvider>
        <RegisterPage />
      </AuthProvider>
    </BrowserRouter>
  );
};

/**
 * Test utility to render RegisterPage with a custom auth context
 */
const renderRegisterPageWithContext = (contextValue: Partial<AuthContextValue>) => {
  const defaultContext: AuthContextValue = {
    user: null,
    token: null,
    isAdmin: false,
    isAuthenticated: false,
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
    loading: false,
  };

  const mergedContext = { ...defaultContext, ...contextValue };

  return render(
    <MemoryRouter>
      <AuthContext.Provider value={mergedContext}>
        <RegisterPage />
      </AuthContext.Provider>
    </MemoryRouter>
  );
};

describe('RegisterPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  /**
   * Form rendering tests
   * Validates: Requirement 13.1 - Registration form with name, email, and password fields
   */
  describe('Form rendering', () => {
    it('should render registration form with name, email, and password fields', () => {
      renderRegisterPage();

      // Check for form heading
      expect(screen.getByRole('heading', { name: /register/i })).toBeInTheDocument();

      // Check for name field
      const nameInput = screen.getByLabelText(/name/i);
      expect(nameInput).toBeInTheDocument();
      expect(nameInput).toHaveAttribute('type', 'text');

      // Check for email field
      const emailInput = screen.getByLabelText(/email/i);
      expect(emailInput).toBeInTheDocument();
      expect(emailInput).toHaveAttribute('type', 'email');

      // Check for password field
      const passwordInput = screen.getByLabelText(/password/i);
      expect(passwordInput).toBeInTheDocument();
      expect(passwordInput).toHaveAttribute('type', 'password');
    });

    it('should render register button', () => {
      renderRegisterPage();

      const submitButton = screen.getByRole('button', { name: /register|sign up|create account/i });
      expect(submitButton).toBeInTheDocument();
      expect(submitButton).toHaveAttribute('type', 'submit');
    });

    it('should have link to login page', () => {
      renderRegisterPage();

      const loginLink = screen.getByRole('link', { name: /login|sign in/i });
      expect(loginLink).toBeInTheDocument();
      expect(loginLink).toHaveAttribute('href', '/login');
    });
  });

  /**
   * Form validation tests
   * Validates: Requirement 13.4 - Display validation errors inline on forms
   */
  describe('Form validation', () => {
    it('should show error for empty name', async () => {
      renderRegisterPage();

      const submitButton = screen.getByRole('button', { name: /register|sign up|create account/i });
      
      // Submit without filling name
      fireEvent.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText(/name is required|name cannot be empty|please enter your name/i)).toBeInTheDocument();
      });
    });

    it('should show error for empty email', async () => {
      renderRegisterPage();

      // Fill name but leave email empty
      const nameInput = screen.getByLabelText(/name/i);
      await userEvent.type(nameInput, 'Test User');

      const submitButton = screen.getByRole('button', { name: /register|sign up|create account/i });
      fireEvent.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText(/email is required|email cannot be empty|please enter your email/i)).toBeInTheDocument();
      });
    });

    it('should show error for invalid email format', async () => {
      renderRegisterPage();

      const nameInput = screen.getByLabelText(/name/i);
      const emailInput = screen.getByLabelText(/email/i);
      
      await userEvent.type(nameInput, 'Test User');
      await userEvent.type(emailInput, 'invalid-email');

      const submitButton = screen.getByRole('button', { name: /register|sign up|create account/i });
      fireEvent.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText(/invalid email|valid email|email format/i)).toBeInTheDocument();
      });
    });

    it('should show error for password shorter than 8 characters', async () => {
      renderRegisterPage();

      const nameInput = screen.getByLabelText(/name/i);
      const emailInput = screen.getByLabelText(/email/i);
      const passwordInput = screen.getByLabelText(/password/i);

      await userEvent.type(nameInput, 'Test User');
      await userEvent.type(emailInput, 'test@example.com');
      await userEvent.type(passwordInput, '1234567'); // 7 characters

      const submitButton = screen.getByRole('button', { name: /register|sign up|create account/i });
      fireEvent.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText(/password.*8|at least 8|minimum.*8/i)).toBeInTheDocument();
      });
    });

    it('should disable submit while loading', async () => {
      const mockRegister = vi.fn().mockImplementation(() => new Promise(() => {})); // Never resolves
      
      renderRegisterPageWithContext({ register: mockRegister });

      const nameInput = screen.getByLabelText(/name/i);
      const emailInput = screen.getByLabelText(/email/i);
      const passwordInput = screen.getByLabelText(/password/i);
      const submitButton = screen.getByRole('button', { name: /register|sign up|create account/i });

      await userEvent.type(nameInput, 'Test User');
      await userEvent.type(emailInput, 'test@example.com');
      await userEvent.type(passwordInput, 'password123');

      fireEvent.click(submitButton);

      await waitFor(() => {
        expect(submitButton).toBeDisabled();
      });
    });
  });

  /**
   * Form submission tests
   * Validates: Requirement 13.1, 13.4
   */
  describe('Form submission', () => {
    it('should call register API with form data', async () => {
      const mockRegister = vi.fn().mockResolvedValue(undefined);
      
      renderRegisterPageWithContext({ register: mockRegister });

      const nameInput = screen.getByLabelText(/name/i);
      const emailInput = screen.getByLabelText(/email/i);
      const passwordInput = screen.getByLabelText(/password/i);
      const submitButton = screen.getByRole('button', { name: /register|sign up|create account/i });

      await userEvent.type(nameInput, 'Test User');
      await userEvent.type(emailInput, 'test@example.com');
      await userEvent.type(passwordInput, 'password123');

      fireEvent.click(submitButton);

      await waitFor(() => {
        expect(mockRegister).toHaveBeenCalledWith({
          name: 'Test User',
          email: 'test@example.com',
          password: 'password123',
        });
      });
    });

    it('should show error message on registration failure', async () => {
      const mockRegister = vi.fn().mockRejectedValue(new Error('Registration failed'));
      
      renderRegisterPageWithContext({ register: mockRegister });

      const nameInput = screen.getByLabelText(/name/i);
      const emailInput = screen.getByLabelText(/email/i);
      const passwordInput = screen.getByLabelText(/password/i);
      const submitButton = screen.getByRole('button', { name: /register|sign up|create account/i });

      await userEvent.type(nameInput, 'Test User');
      await userEvent.type(emailInput, 'test@example.com');
      await userEvent.type(passwordInput, 'password123');

      fireEvent.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText(/registration failed|failed to register|error/i)).toBeInTheDocument();
      });
    });

    it('should show success message or redirect on successful registration', async () => {
      const mockRegister = vi.fn().mockResolvedValue(undefined);
      
      renderRegisterPageWithContext({ register: mockRegister });

      const nameInput = screen.getByLabelText(/name/i);
      const emailInput = screen.getByLabelText(/email/i);
      const passwordInput = screen.getByLabelText(/password/i);
      const submitButton = screen.getByRole('button', { name: /register|sign up|create account/i });

      await userEvent.type(nameInput, 'Test User');
      await userEvent.type(emailInput, 'test@example.com');
      await userEvent.type(passwordInput, 'password123');

      fireEvent.click(submitButton);

      await waitFor(() => {
        // Either shows success message or navigates to login
        const hasSuccessMessage = screen.queryByText(/success|registered|account created/i);
        const wasNavigated = mockNavigate.mock.calls.some(
          (call) => call[0] === '/login' || call[0]?.pathname === '/login'
        );
        
        expect(hasSuccessMessage || wasNavigated).toBeTruthy();
      });
    });

    it('should handle duplicate email error', async () => {
      const mockRegister = vi.fn().mockRejectedValue(new Error('Email already registered'));
      
      renderRegisterPageWithContext({ register: mockRegister });

      const nameInput = screen.getByLabelText(/name/i);
      const emailInput = screen.getByLabelText(/email/i);
      const passwordInput = screen.getByLabelText(/password/i);
      const submitButton = screen.getByRole('button', { name: /register|sign up|create account/i });

      await userEvent.type(nameInput, 'Test User');
      await userEvent.type(emailInput, 'existing@example.com');
      await userEvent.type(passwordInput, 'password123');

      fireEvent.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText(/email already registered|email.*exists|already.*use/i)).toBeInTheDocument();
      });
    });
  });

  /**
   * Accessibility tests
   */
  describe('Accessibility', () => {
    it('should have properly associated labels with form fields', () => {
      renderRegisterPage();

      const nameInput = screen.getByLabelText(/name/i);
      const emailInput = screen.getByLabelText(/email/i);
      const passwordInput = screen.getByLabelText(/password/i);

      expect(nameInput).toHaveAttribute('id');
      expect(emailInput).toHaveAttribute('id');
      expect(passwordInput).toHaveAttribute('id');
    });

    it('should mark required fields appropriately', () => {
      renderRegisterPage();

      const nameInput = screen.getByLabelText(/name/i);
      const emailInput = screen.getByLabelText(/email/i);
      const passwordInput = screen.getByLabelText(/password/i);

      // Fields should be required either via HTML attribute or aria-required
      expect(
        nameInput.hasAttribute('required') || nameInput.getAttribute('aria-required') === 'true'
      ).toBeTruthy();
      expect(
        emailInput.hasAttribute('required') || emailInput.getAttribute('aria-required') === 'true'
      ).toBeTruthy();
      expect(
        passwordInput.hasAttribute('required') || passwordInput.getAttribute('aria-required') === 'true'
      ).toBeTruthy();
    });
  });
});
