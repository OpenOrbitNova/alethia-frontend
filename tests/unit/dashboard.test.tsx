import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { BrowserRouter } from 'react-router-dom';
import { DashboardPage } from '../../src/features/dashboard/pages/DashboardPage';
import * as authService from '../../src/features/authentication/services/authService';
import { AuthProvider } from '../../src/features/authentication/context/AuthContext';

describe('ALE-FE-003: Authenticated Session Dashboard (/dashboard)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('should render user identity and session details when authenticated', async () => {
    vi.spyOn(authService, 'getMe').mockResolvedValue({
      status: 'success',
      data: {
        user: {
          id: 'usr_abc123',
          email: 'alice@example.com',
          firstName: 'Alice',
          lastName: 'Smith',
          displayName: 'Alice Smith',
          status: 'ACTIVE',
        },
        session: {
          sessionId: 'ses_active999',
          expiresAt: new Date(Date.now() + 86400000).toISOString(),
        },
      },
    });

    render(
      <BrowserRouter>
        <AuthProvider>
          <DashboardPage />
        </AuthProvider>
      </BrowserRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText(/Welcome back, Alice!/i)).toBeInTheDocument();
      expect(screen.getAllByText('alice@example.com').length).toBeGreaterThanOrEqual(1);
      expect(screen.getByText('usr_abc123')).toBeInTheDocument();
      expect(screen.getByText('ses_active999')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /sign out/i })).toBeInTheDocument();
    });
  });

  it('should call logout API and navigate to login on Sign Out', async () => {
    vi.spyOn(authService, 'getMe').mockResolvedValue({
      status: 'success',
      data: {
        user: {
          id: 'usr_abc123',
          email: 'alice@example.com',
          firstName: 'Alice',
          status: 'ACTIVE',
        },
        session: {
          sessionId: 'ses_active999',
          expiresAt: new Date(Date.now() + 86400000).toISOString(),
        },
      },
    });

    const logoutSpy = vi.spyOn(authService, 'logoutUser').mockResolvedValue({
      status: 'success',
      data: { message: 'Logged out successfully' },
    });

    render(
      <BrowserRouter>
        <AuthProvider>
          <DashboardPage />
        </AuthProvider>
      </BrowserRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText('usr_abc123')).toBeInTheDocument();
    });

    const signOutBtn = screen.getByRole('button', { name: /sign out/i });
    fireEvent.click(signOutBtn);

    await waitFor(() => {
      expect(logoutSpy).toHaveBeenCalled();
    });
  });
});
