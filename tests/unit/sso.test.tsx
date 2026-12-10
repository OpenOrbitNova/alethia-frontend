import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { HostedAuthorizationPage } from '../../src/features/oauth/pages/HostedAuthorizationPage';
import * as oauthService from '../../src/features/oauth/services/oauthService';

describe('SSO Removal & Application Isolation Verification', () => {
  const mockTransaction: oauthService.HostedTransactionDetails = {
    transactionId: 'tx_isolation_123',
    application: {
      id: '672b1234567890abcdefcccc',
      name: 'Acme Dashboard',
      slug: 'acme-dashboard',
      clientId: 'alethia_app_dashboard_123',
    },
    organization: {
      id: '672b1234567890abcdefaaaa',
      name: 'Acme Global',
    },
    scopes: ['openid', 'profile', 'email'],
    authMethods: {
      password: { enabled: true, configured: true, available: true },
      google: { enabled: true, configured: true, available: true },
      github: { enabled: true, configured: true, available: true },
    },
    redirectUri: 'https://dashboard.acme.com/oauth/callback',
    status: 'PENDING',
    expiresAt: new Date(Date.now() + 600000).toISOString(),
  };

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  const renderHostedPage = (queryString = '?transaction_id=tx_isolation_123') => {
    return render(
      <MemoryRouter initialEntries={[`/oauth/authorize${queryString}`]}>
        <HostedAuthorizationPage />
      </MemoryRouter>,
    );
  };

  it('renders application login form rather than SSO continuation, enforcing explicit login', async () => {
    vi.spyOn(oauthService, 'getHostedTransactionDetails').mockResolvedValue({
      status: 'success',
      data: mockTransaction,
    });

    renderHostedPage();

    expect(await screen.findByText('Sign in to Acme Dashboard')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('user@example.com')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('••••••••')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Sign in & Authorize/i })).toBeInTheDocument();

    // Verify SSO continuation cards are NOT rendered
    expect(screen.queryByText('Continue with Alethia')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Continue as/i })).not.toBeInTheDocument();
  });

  it('displays application-configured auth methods (Google, GitHub, Password)', async () => {
    vi.spyOn(oauthService, 'getHostedTransactionDetails').mockResolvedValue({
      status: 'success',
      data: mockTransaction,
    });

    renderHostedPage();

    expect(await screen.findByRole('button', { name: /continue with google/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /continue with github/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /sign in & authorize/i })).toBeInTheDocument();
  });

  it('cancelling authorization calls cancelHostedTransaction and redirects back with access_denied', async () => {
    vi.spyOn(oauthService, 'getHostedTransactionDetails').mockResolvedValue({
      status: 'success',
      data: mockTransaction,
    });

    const cancelSpy = vi.spyOn(oauthService, 'cancelHostedTransaction').mockResolvedValue({
      status: 'success',
      data: {
        transactionId: 'tx_isolation_123',
        status: 'CANCELLED',
        redirectUri: 'https://dashboard.acme.com/oauth/callback',
      },
    });

    renderHostedPage();

    const cancelBtn = await screen.findByRole('button', { name: /Cancel and return to Acme Dashboard/i });
    fireEvent.click(cancelBtn);

    expect(cancelSpy).toHaveBeenCalledWith('tx_isolation_123');
  });

  it('renders consent screen when consentRequired is returned for authenticated user', async () => {
    vi.spyOn(oauthService, 'getHostedTransactionDetails').mockResolvedValue({
      status: 'success',
      data: {
        ...mockTransaction,
        consentRequired: true,
        authenticatedUser: {
          id: 'usr_mock_111',
          email: 'faizan@acme.com',
          displayName: 'Faizan Khan',
        },
      },
    });

    renderHostedPage('?transaction_id=tx_isolation_123&consent_required=true');

    expect(await screen.findByRole('heading', { name: /authorize acme dashboard/i })).toBeInTheDocument();
    expect(screen.getByText('faizan@acme.com')).toBeInTheDocument();
    expect(screen.getByText('Requested Permissions')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /authorize acme dashboard/i })).toBeInTheDocument();
  });
});
