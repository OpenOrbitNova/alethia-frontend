import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { BrowserRouter } from 'react-router-dom';
import { ConnectedAccountsPage } from '../../src/features/settings/pages/ConnectedAccountsPage';
import * as authService from '../../src/features/authentication/services/authService';
import * as identitiesService from '../../src/features/settings/services/identitiesService';
import { AuthProvider } from '../../src/features/authentication/context/AuthContext';
import { ApiClientError } from '../../src/services/apiClient';

describe('Epic 22: Connected Accounts UI (ALE-FE-024)', () => {
  const mockUser = {
    id: 'usr_sec_100',
    email: 'user@example.com',
    displayName: 'Test User',
    status: 'ACTIVE',
  };

  const mockConnectedAccounts: identitiesService.ConnectedIdentitiesData = {
    hasPassword: true,
    providers: [
      {
        id: 'id_google_99',
        provider: 'GOOGLE',
        providerEmail: 'user@gmail.com',
        email: 'user@gmail.com',
        connectedAt: '2026-09-15T10:00:00Z',
        lastUsedAt: '2026-11-06T08:30:00Z',
      },
      {
        id: 'id_github_88',
        provider: 'GITHUB',
        providerEmail: 'user_dev',
        email: 'user_dev@github.com',
        connectedAt: '2026-10-01T12:00:00Z',
      },
    ],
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
    vi.spyOn(identitiesService, 'getConnectedIdentities').mockResolvedValue(mockConnectedAccounts);
  });

  it('renders connected identity providers with connection dates and email', async () => {
    render(
      <BrowserRouter>
        <AuthProvider>
          <ConnectedAccountsPage />
        </AuthProvider>
      </BrowserRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText('Connected Accounts')).toBeInTheDocument();
      expect(screen.getByText('Google')).toBeInTheDocument();
      expect(screen.getByText('user@gmail.com')).toBeInTheDocument();
      expect(screen.getByText('GitHub')).toBeInTheDocument();
      expect(screen.getByText('user_dev@github.com')).toBeInTheDocument();
    });
  });

  it('opens confirmation modal and successfully unlinks account when confirmed', async () => {
    const unlinkSpy = vi.spyOn(identitiesService, 'unlinkProvider').mockResolvedValue();

    render(
      <BrowserRouter>
        <AuthProvider>
          <ConnectedAccountsPage />
        </AuthProvider>
      </BrowserRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText('Google')).toBeInTheDocument();
    });

    // Click disconnect for Google
    const disconnectButtons = screen.getAllByRole('button', { name: /Disconnect/i });
    fireEvent.click(disconnectButtons[0]);

    // Modal appears
    await waitFor(() => {
      expect(screen.getByText('Disconnect GOOGLE?')).toBeInTheDocument();
      expect(
        screen.getByText(/You will no longer be able to use your GOOGLE account/i),
      ).toBeInTheDocument();
    });

    // Confirm in modal
    const confirmBtn = screen.getByRole('button', { name: /Confirm Disconnect/i });
    fireEvent.click(confirmBtn);

    await waitFor(() => {
      expect(unlinkSpy).toHaveBeenCalledWith('id_google_99');
      expect(screen.getByText(/GOOGLE account was successfully disconnected/i)).toBeInTheDocument();
    });
  });

  it('closes modal without calling unlinkProvider when Cancel is clicked', async () => {
    const unlinkSpy = vi.spyOn(identitiesService, 'unlinkProvider');

    render(
      <BrowserRouter>
        <AuthProvider>
          <ConnectedAccountsPage />
        </AuthProvider>
      </BrowserRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText('Google')).toBeInTheDocument();
    });

    const disconnectButtons = screen.getAllByRole('button', { name: /Disconnect/i });
    fireEvent.click(disconnectButtons[0]);

    await waitFor(() => {
      expect(screen.getByText('Disconnect GOOGLE?')).toBeInTheDocument();
    });

    const cancelBtn = screen.getByRole('button', { name: /Cancel/i });
    fireEvent.click(cancelBtn);

    await waitFor(() => {
      expect(screen.queryByText('Disconnect GOOGLE?')).not.toBeInTheDocument();
    });

    expect(unlinkSpy).not.toHaveBeenCalled();
  });

  it('displays user-friendly rejection when attempting to disconnect the sole authentication method', async () => {
    const apiError = new ApiClientError(
      'Cannot disconnect your only authentication method. Please configure a password or connect another provider first.',
      'LAST_AUTH_METHOD',
      400,
    );
    vi.spyOn(identitiesService, 'unlinkProvider').mockRejectedValue(apiError);

    render(
      <BrowserRouter>
        <AuthProvider>
          <ConnectedAccountsPage />
        </AuthProvider>
      </BrowserRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText('Google')).toBeInTheDocument();
    });

    const disconnectButtons = screen.getAllByRole('button', { name: /Disconnect/i });
    fireEvent.click(disconnectButtons[0]);

    const confirmBtn = screen.getByRole('button', { name: /Confirm Disconnect/i });
    fireEvent.click(confirmBtn);

    await waitFor(() => {
      expect(
        screen.getByText(
          /Cannot disconnect your only authentication method. Please configure a password or connect another provider first./i,
        ),
      ).toBeInTheDocument();
    });
  });

  it('renders empty state when no third-party accounts are connected', async () => {
    vi.spyOn(identitiesService, 'getConnectedIdentities').mockResolvedValue({
      hasPassword: true,
      providers: [],
    });

    render(
      <BrowserRouter>
        <AuthProvider>
          <ConnectedAccountsPage />
        </AuthProvider>
      </BrowserRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText('No connected accounts')).toBeInTheDocument();
    });
  });
});
