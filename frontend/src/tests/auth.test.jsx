import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, test, vi, beforeEach } from 'vitest';
import Login from '../pages/auth/Login';
import Register from '../pages/auth/Register';
import { ThemeProvider } from '../context/ThemeContext';
import { ToastProvider } from '../context/ToastContext';

const mockLogin = vi.fn();
const mockRegister = vi.fn();

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({
    user: null,
    isAuthenticated: false,
    loading: false,
    login: mockLogin,
    register: mockRegister,
    logout: vi.fn(),
  }),
}));

const renderWithProviders = (ui) =>
  render(
    <ThemeProvider>
      <ToastProvider>
        <MemoryRouter>{ui}</MemoryRouter>
      </ToastProvider>
    </ThemeProvider>
  );

describe('Authentication Forms', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test('validates required email and password on Login form and submits valid credentials', async () => {
    const user = userEvent.setup();
    mockLogin.mockResolvedValue({ name: 'Alex', role: 'STUDENT' });

    renderWithProviders(<Login />);

    await user.click(screen.getByRole('button', { name: /sign in/i }));
    expect(await screen.findByText(/email address is required/i)).toBeInTheDocument();
    expect(screen.getByText(/password is required/i)).toBeInTheDocument();

    await user.type(screen.getByLabelText(/email address/i), 'alex@learnhub.dev');
    await user.type(screen.getByLabelText(/^password$/i), 'Password123');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(mockLogin).toHaveBeenCalledWith({
        email: 'alex@learnhub.dev',
        password: 'Password123',
      });
    });
  });

  test('displays server error on invalid login', async () => {
    const user = userEvent.setup();
    mockLogin.mockRejectedValue({
      response: { data: { message: 'Invalid email or password.' } },
    });

    renderWithProviders(<Login />);

    await user.type(screen.getByLabelText(/email address/i), 'wrong@learnhub.dev');
    await user.type(screen.getByLabelText(/^password$/i), 'BadPass123');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password.');
  });

  test('validates password confirmation mismatch and shows instructor approval hint on Register', async () => {
    const user = userEvent.setup();
    renderWithProviders(<Register />);

    await user.selectOptions(screen.getByLabelText(/account role/i), 'INSTRUCTOR');
    expect(
      screen.getByText(/pending until an administrator approves them/i)
    ).toBeInTheDocument();

    await user.type(screen.getByLabelText(/full name/i), 'Jordan Taylor');
    await user.type(screen.getByLabelText(/email address/i), 'jordan@learnhub.dev');
    await user.type(screen.getByLabelText(/^password$/i), 'Password123');
    await user.type(screen.getByLabelText(/^confirm password$/i), 'Mismatch123');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    expect(await screen.findByText(/passwords do not match/i)).toBeInTheDocument();
    expect(mockRegister).not.toHaveBeenCalled();
  });
});
