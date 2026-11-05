import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { BrowserRouter } from 'react-router-dom';
import { LoginPage } from '../../src/features/authentication/pages/LoginPage';
import * as authService from '../../src/features/authentication/services/authService';
import { ApiClientError } from '../../src/services/apiClient';

describe('ALE-FE-002: Login UI (/login)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  const renderComponent = () =>
    render(
      <BrowserRouter>
        <LoginPage />
      </BrowserRouter>,
    );

  it('should render login form with email and password fields', () => {
    renderComponent();

    expect(screen.getByPlaceholderText('user@example.com')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('••••••••••••')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /sign in/i })).toBeInTheDocument();
  });

  it('should show validation errors when submitting empty form', async () => {
    renderComponent();

    const submitBtn = screen.getByRole('button', { name: /sign in/i });
    fireEvent.click(submitBtn);

    expect(await screen.findByText('Email address is required')).toBeInTheDocument();
    expect(await screen.findByText('Password is required')).toBeInTheDocument();
  });

  it('should display account lock state when API indicates account is locked', async () => {
    vi.spyOn(authService, 'loginUser').mockRejectedValue(
      new ApiClientError(
        'Account is temporarily locked due to multiple failed login attempts.',
        'AUTHENTICATION_ERROR',
        401,
        'req-123',
        { lockedUntil: new Date(Date.now() + 900000).toISOString() },
      ),
    );

    renderComponent();

    const emailInput = screen.getByPlaceholderText('user@example.com');
    const passwordInput = screen.getByPlaceholderText('••••••••••••');
    const submitBtn = screen.getByRole('button', { name: /sign in/i });

    fireEvent.change(emailInput, { target: { value: 'locked@example.com' } });
    fireEvent.change(passwordInput, { target: { value: 'WrongPass123!' } });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByText('Account Temporarily Locked')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /account locked/i })).toBeDisabled();
    });
  });

  it('should render successful authentication state upon successful login', async () => {
    vi.spyOn(authService, 'loginUser').mockResolvedValue({
      status: 'success',
      data: {
        session: {
          sessionId: 'ses_test123456',
          expiresAt: new Date(Date.now() + 86400000).toISOString(),
        },
        user: {
          id: 'usr_abc',
          email: 'logged_in@example.com',
          status: 'ACTIVE',
        },
      },
    });

    renderComponent();

    const emailInput = screen.getByPlaceholderText('user@example.com');
    const passwordInput = screen.getByPlaceholderText('••••••••••••');
    const submitBtn = screen.getByRole('button', { name: /sign in/i });

    fireEvent.change(emailInput, { target: { value: 'logged_in@example.com' } });
    fireEvent.change(passwordInput, { target: { value: 'ValidPassword123!' } });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByText('Signed In Successfully')).toBeInTheDocument();
      expect(screen.getByText(/logged_in@example.com/)).toBeInTheDocument();
      expect(screen.getByText(/ses_test123456/)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /sign out/i })).toBeInTheDocument();
    });
  });
});
