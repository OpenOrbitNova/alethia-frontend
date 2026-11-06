import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { BrowserRouter } from 'react-router-dom';
import { SecurityDashboardPage } from '../../src/features/settings/pages/SecurityDashboardPage';
import * as authService from '../../src/features/authentication/services/authService';
import * as sessionService from '../../src/features/settings/services/sessionService';
import * as identitiesService from '../../src/features/settings/services/identitiesService';
import * as loginHistoryService from '../../src/features/settings/services/loginHistoryService';
import { AuthProvider } from '../../src/features/authentication/context/AuthContext';

describe('Epic 21: Security Dashboard UI (ALE-FE-022)', () => {
  const mockUser = {
    id: 'usr_sec_100',
    email: 'security.user@example.com',
    displayName: 'Security Admin',
    status: 'ACTIVE',
  };

  const mockSessions: sessionService.SessionItem[] = [
    {
      sessionId: 'ses_1',
      device: { type: 'desktop', browser: 'Chrome', os: 'macOS' },
      ipAddress: '127.0.0.1',
      createdAt: '2026-11-06T10:00:00Z',
      lastActiveAt: '2026-11-06T12:00:00Z',
      expiresAt: '2026-11-07T10:00:00Z',
      status: 'ACTIVE',
      current: true,
    },
    {
      sessionId: 'ses_2',
      device: { type: 'mobile', browser: 'Mobile Safari', os: 'iOS' },
      ipAddress: '192.168.1.5',
      createdAt: '2026-11-05T08:00:00Z',
      lastActiveAt: '2026-11-06T09:00:00Z',
      expiresAt: '2026-11-07T08:00:00Z',
      status: 'ACTIVE',
      current: false,
    },
  ];

  const mockIdentities: identitiesService.ConnectedIdentitiesData = {
    hasPassword: true,
    providers: [
      {
        id: 'id_google_1',
        provider: 'GOOGLE',
        providerEmail: 'security.user@gmail.com',
        email: 'security.user@gmail.com',
        connectedAt: '2026-10-01T00:00:00Z',
      },
    ],
  };

  const mockLoginHistoryResponse: loginHistoryService.LoginHistoryResponse = {
    data: [
      {
        id: 'evt_log_1',
        type: 'AUTH_SUCCESS',
        status: 'SUCCESS',
        ipAddress: '127.0.0.1',
        device: {
          browser: 'Chrome 120.0',
          os: 'macOS',
          type: 'desktop',
        },
        application: {
          id: 'app_admin',
          name: 'Admin Console',
        },
        createdAt: '2026-11-06T12:00:00Z',
      },
    ],
    pagination: {
      page: 1,
      limit: 1,
      total: 15,
      totalPages: 15,
    },
  };

  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(authService, 'getMe').mockResolvedValue({
      status: 'success',
      data: {
        user: mockUser,
        session: { sessionId: 'ses_1', expiresAt: '2026-11-07T10:00:00Z' },
      },
    });
    vi.spyOn(sessionService, 'getSessions').mockResolvedValue(mockSessions);
    vi.spyOn(identitiesService, 'getConnectedIdentities').mockResolvedValue(mockIdentities);
    vi.spyOn(loginHistoryService, 'getLoginHistory').mockResolvedValue(mockLoginHistoryResponse);
  });

  it('renders the security dashboard with summary indicators and navigation cards', async () => {
    render(
      <BrowserRouter>
        <AuthProvider>
          <SecurityDashboardPage />
        </AuthProvider>
      </BrowserRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText('Security Settings')).toBeInTheDocument();

      // Active sessions count & description
      expect(screen.getByText('2 Sessions')).toBeInTheDocument();
      expect(
        screen.getByText(/2 active sessions across devices and browsers/i),
      ).toBeInTheDocument();

      // Password status
      expect(
        screen.getByText(/Your password credential is active and protected with Argon2id/i),
      ).toBeInTheDocument();
      expect(screen.getByText('Enabled')).toBeInTheDocument();

      // Connected accounts count
      expect(screen.getByText('1 Connected')).toBeInTheDocument();
      expect(
        screen.getByText(/1 external identity provider linked/i),
      ).toBeInTheDocument();

      // Recent login activity
      expect(screen.getByText('SUCCESS')).toBeInTheDocument();
      expect(screen.getByText(/Chrome 120.0 · macOS/i)).toBeInTheDocument();
    });

    // Check navigation links
    expect(screen.getByRole('link', { name: /Manage Sessions/i })).toHaveAttribute(
      'href',
      '/settings/security/sessions',
    );
    expect(screen.getByRole('link', { name: /Manage Accounts/i })).toHaveAttribute(
      'href',
      '/settings/security/connected-accounts',
    );
    expect(screen.getByRole('link', { name: /View History/i })).toHaveAttribute(
      'href',
      '/settings/security/login-history',
    );
  });

  it('never displays sensitive authentication tokens, password hashes, or session secrets', async () => {
    render(
      <BrowserRouter>
        <AuthProvider>
          <SecurityDashboardPage />
        </AuthProvider>
      </BrowserRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText('Security Settings')).toBeInTheDocument();
    });

    const bodyText = document.body.textContent || '';
    expect(bodyText).not.toContain('passwordHash');
    expect(bodyText).not.toContain('refreshToken');
    expect(bodyText).not.toContain('clientSecret');
    expect(bodyText).not.toContain('argon2id');
  });

  it('handles refresh button click by reloading dashboard data', async () => {
    render(
      <BrowserRouter>
        <AuthProvider>
          <SecurityDashboardPage />
        </AuthProvider>
      </BrowserRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText('Security Settings')).toBeInTheDocument();
    });

    const refreshBtn = screen.getByRole('button', { name: /Refresh security data/i });
    await waitFor(() => {
      expect(refreshBtn).not.toBeDisabled();
    });

    const initialSessionsCalls = vi.mocked(sessionService.getSessions).mock.calls.length;
    const initialIdentitiesCalls = vi.mocked(identitiesService.getConnectedIdentities).mock.calls.length;

    fireEvent.click(refreshBtn);

    await waitFor(() => {
      expect(vi.mocked(sessionService.getSessions).mock.calls.length).toBeGreaterThan(
        initialSessionsCalls,
      );
      expect(vi.mocked(identitiesService.getConnectedIdentities).mock.calls.length).toBeGreaterThan(
        initialIdentitiesCalls,
      );
    });
  });

  it('renders fallback when no password is set on the account', async () => {
    vi.spyOn(identitiesService, 'getConnectedIdentities').mockResolvedValue({
      hasPassword: false,
      providers: mockIdentities.providers,
    });

    render(
      <BrowserRouter>
        <AuthProvider>
          <SecurityDashboardPage />
        </AuthProvider>
      </BrowserRouter>,
    );

    await waitFor(() => {
      expect(
        screen.getByText(/No password set\. You sign in using external identity providers\./i),
      ).toBeInTheDocument();
      expect(screen.getByText('Disabled')).toBeInTheDocument();
    });
  });
});
