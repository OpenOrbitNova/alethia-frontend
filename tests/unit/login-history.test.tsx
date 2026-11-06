import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { BrowserRouter } from 'react-router-dom';
import { LoginHistoryPage } from '../../src/features/settings/pages/LoginHistoryPage';
import * as authService from '../../src/features/authentication/services/authService';
import * as loginHistoryService from '../../src/features/settings/services/loginHistoryService';
import { AuthProvider } from '../../src/features/authentication/context/AuthContext';

describe('Epic 21: Login History UI (ALE-FE-023)', () => {
  const mockUser = {
    id: 'usr_sec_100',
    email: 'security.user@example.com',
    displayName: 'Security Admin',
    status: 'ACTIVE',
  };

  const mockHistoryData: loginHistoryService.LoginHistoryItem[] = [
    {
      id: 'log_1',
      type: 'AUTH_SUCCESS',
      status: 'SUCCESS',
      ipAddress: '203.0.113.195',
      device: {
        browser: 'Firefox 118',
        os: 'Linux',
        type: 'desktop',
      },
      application: {
        id: 'app_dashboard',
        name: 'Alethia Console',
      },
      createdAt: '2026-11-06T14:30:00Z',
    },
    {
      id: 'log_2',
      type: 'AUTH_FAILURE',
      status: 'FAILURE',
      ipAddress: '198.51.100.42',
      device: {
        browser: 'Safari',
        os: 'iOS',
        type: 'mobile',
      },
      createdAt: '2026-11-05T20:15:00Z',
    },
  ];

  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(authService, 'getMe').mockResolvedValue({
      status: 'success',
      data: {
        user: mockUser,
        session: { sessionId: 'ses_1', expiresAt: '2026-11-07T10:00:00Z' },
      },
    });
  });

  it('renders login history list with success and failure indicators, IP, and device info', async () => {
    vi.spyOn(loginHistoryService, 'getLoginHistory').mockResolvedValue({
      data: mockHistoryData,
      pagination: {
        page: 1,
        limit: 25,
        total: 2,
        totalPages: 1,
      },
    });

    render(
      <BrowserRouter>
        <AuthProvider>
          <LoginHistoryPage />
        </AuthProvider>
      </BrowserRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText('Login History')).toBeInTheDocument();
      expect(screen.getByText(/Firefox 118 · Linux/i)).toBeInTheDocument();
      expect(screen.getByText(/203\.0\.113\.195/)).toBeInTheDocument();
      expect(screen.getByText('Alethia Console')).toBeInTheDocument();

      // Successful vs Failed statuses
      expect(screen.getByText('Success')).toBeInTheDocument();
      expect(screen.getByText('Failed')).toBeInTheDocument();
      expect(screen.getByText(/Safari · iOS/i)).toBeInTheDocument();
      expect(screen.getByText(/198\.51\.100\.42/)).toBeInTheDocument();
    });
  });

  it('supports pagination controls to navigate across pages', async () => {
    const getHistorySpy = vi.spyOn(loginHistoryService, 'getLoginHistory').mockResolvedValue({
      data: mockHistoryData,
      pagination: {
        page: 1,
        limit: 25,
        total: 50,
        totalPages: 2,
      },
    });

    render(
      <BrowserRouter>
        <AuthProvider>
          <LoginHistoryPage />
        </AuthProvider>
      </BrowserRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText(/50 total/i)).toBeInTheDocument();
    });

    const nextBtn = screen.getByRole('button', { name: /Next/i });
    expect(nextBtn).toBeEnabled();
    fireEvent.click(nextBtn);

    await waitFor(() => {
      expect(getHistorySpy).toHaveBeenCalledWith(2, 25);
    });
  });

  it('renders empty state when there are no login events recorded', async () => {
    vi.spyOn(loginHistoryService, 'getLoginHistory').mockResolvedValue({
      data: [],
      pagination: {
        page: 1,
        limit: 25,
        total: 0,
        totalPages: 1,
      },
    });

    render(
      <BrowserRouter>
        <AuthProvider>
          <LoginHistoryPage />
        </AuthProvider>
      </BrowserRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText('No login activity recorded')).toBeInTheDocument();
    });
  });

  it('renders error state and allows retry when API fails', async () => {
    vi.spyOn(loginHistoryService, 'getLoginHistory').mockRejectedValueOnce(
      new Error('Network connectivity issue'),
    );

    render(
      <BrowserRouter>
        <AuthProvider>
          <LoginHistoryPage />
        </AuthProvider>
      </BrowserRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText('Network connectivity issue')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Retry/i })).toBeInTheDocument();
    });

    // Mock success on retry
    vi.spyOn(loginHistoryService, 'getLoginHistory').mockResolvedValueOnce({
      data: mockHistoryData,
      pagination: { page: 1, limit: 25, total: 2, totalPages: 1 },
    });

    fireEvent.click(screen.getByRole('button', { name: /Retry/i }));

    await waitFor(() => {
      expect(screen.getByText(/Firefox 118 · Linux/i)).toBeInTheDocument();
    });
  });
});
