import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, test, vi } from 'vitest';
import ProtectedRoute from '../routes/ProtectedRoute';

const mockUseAuth = vi.fn();

vi.mock('../context/AuthContext', () => ({
  useAuth: () => mockUseAuth(),
}));

const renderRoutes = (initialPath) =>
  render(
    <MemoryRouter initialEntries={[initialPath]}>
      <Routes>
        <Route path="/login" element={<div>Login Page</div>} />
        <Route path="/student/dashboard" element={<div>Student Home</div>} />
        <Route
          path="/admin/dashboard"
          element={
            <ProtectedRoute allowedRoles={['ADMIN']}>
              <div>Admin Secret Panel</div>
            </ProtectedRoute>
          }
        />
      </Routes>
    </MemoryRouter>
  );

describe('ProtectedRoute', () => {
  test('redirects unauthenticated users to /login', () => {
    mockUseAuth.mockReturnValue({
      user: null,
      isAuthenticated: false,
      loading: false,
    });

    renderRoutes('/admin/dashboard');
    expect(screen.getByText('Login Page')).toBeInTheDocument();
  });

  test('redirects mismatched role to their own role dashboard', () => {
    mockUseAuth.mockReturnValue({
      user: { name: 'Alex', role: 'STUDENT' },
      isAuthenticated: true,
      loading: false,
    });

    renderRoutes('/admin/dashboard');
    expect(screen.getByText('Student Home')).toBeInTheDocument();
  });

  test('renders protected content when role matches', () => {
    mockUseAuth.mockReturnValue({
      user: { name: 'Elena', role: 'ADMIN' },
      isAuthenticated: true,
      loading: false,
    });

    renderRoutes('/admin/dashboard');
    expect(screen.getByText('Admin Secret Panel')).toBeInTheDocument();
  });
});
