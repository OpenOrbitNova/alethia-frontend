import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { HostedAuthorizationPage } from '../../src/features/oauth/pages/HostedAuthorizationPage';
import * as oauthService from '../../src/features/oauth/services/oauthService';

describe('Epic 19: SSO Frontend Experience (ALE-FE-021)', () => {
  const mockSsoTransaction: oauthService.HostedTransactionDetails = {
    transactionId: 'tx_sso_frontend_123',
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
    sso: {
      available: true,
      user: {
        id: '672b1234567890abcdef1234',
        email: 'faizan@acme.com',
        displayName: 'Faizan Khan',
      },
    },
  };

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  const renderHostedPage = (queryString = '?transaction_id=tx_sso_frontend_123') => {
    return render(
      <MemoryRouter initialEntries={[`/oauth/authorize${queryString}`]}>
        <HostedAuthorizationPage />
      </MemoryRouter>,
    );
  };

  it('renders SSO continuation screen with trusted application info and authenticated user', async () => {
    vi.spyOn(oauthService, 'getHostedTransactionDetails').mockResolvedValue({
      status: 'success',
      data: mockSsoTransaction,
    });

    renderHostedPage();

    expect(await screen.findByText('Continue with Alethia')).toBeInTheDocument();
    expect(screen.getByText('Welcome back, Faizan Khan')).toBeInTheDocument();
    expect(screen.getByText('faizan@acme.com')).toBeInTheDocument();
    expect(screen.getByText('Signed in')).toBeInTheDocument();

    // Verify scopes disclosure
    expect(screen.getByText('Requested Permissions')).toBeInTheDocument();
    expect(screen.getByText('Identity Verification')).toBeInTheDocument();

    // Buttons
    expect(screen.getByRole('button', { name: /Continue as Faizan Khan/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Use another account/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Cancel and return to Acme Dashboard/i })).toBeInTheDocument();
  });

  it('clicking Continue as user calls continueHostedTransaction and redirects to callback URL', async () => {
    vi.spyOn(oauthService, 'getHostedTransactionDetails').mockResolvedValue({
      status: 'success',
      data: mockSsoTransaction,
    });

    const continueSpy = vi.spyOn(oauthService, 'continueHostedTransaction').mockResolvedValue({
      status: 'success',
      data: {
        code: 'auth_code_sso_999',
        redirectUri: 'https://dashboard.acme.com/oauth/callback?code=auth_code_sso_999',
        user: {
          id: '672b1234567890abcdef1234',
          email: 'faizan@acme.com',
          displayName: 'Faizan Khan',
        },
      },
    });

    renderHostedPage();

    const continueBtn = await screen.findByRole('button', { name: /Continue as Faizan Khan/i });
    fireEvent.click(continueBtn);

    expect(continueSpy).toHaveBeenCalledWith('tx_sso_frontend_123');

    await waitFor(() => {
      expect(screen.getByText('Authorization Successful')).toBeInTheDocument();
    });
  });

  it('clicking Use another account switches view to login form, and back button restores SSO view', async () => {
    vi.spyOn(oauthService, 'getHostedTransactionDetails').mockResolvedValue({
      status: 'success',
      data: mockSsoTransaction,
    });

    renderHostedPage();

    const switchBtn = await screen.findByRole('button', { name: /Use another account/i });
    fireEvent.click(switchBtn);

    // Should now show the credentials form
    expect(await screen.findByPlaceholderText('user@example.com')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('••••••••')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Sign in & Authorize/i })).toBeInTheDocument();

    // Should display back button
    const backBtn = screen.getByRole('button', { name: /Back to continue as Faizan Khan/i });
    expect(backBtn).toBeInTheDocument();

    // Clicking back restores SSO view
    fireEvent.click(backBtn);
    expect(await screen.findByRole('button', { name: /Continue as Faizan Khan/i })).toBeInTheDocument();
  });

  it('displays tenant restriction error banner when account belongs to another organization', async () => {
    const crossTenantTransaction: oauthService.HostedTransactionDetails = {
      ...mockSsoTransaction,
      sso: {
        available: false,
        error: 'Your signed-in account is not authorized for this organization.',
      },
    };

    vi.spyOn(oauthService, 'getHostedTransactionDetails').mockResolvedValue({
      status: 'success',
      data: crossTenantTransaction,
    });

    renderHostedPage();

    expect(await screen.findByText('Access Restricted')).toBeInTheDocument();
    expect(
      screen.getByText('Your signed-in account is not authorized for this organization.'),
    ).toBeInTheDocument();

    // Regular login form is presented so user can sign in with an authorized account
    expect(screen.getByPlaceholderText('user@example.com')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('••••••••')).toBeInTheDocument();
  });

  it('cancelling authorization calls cancelHostedTransaction and redirects back with error', async () => {
    vi.spyOn(oauthService, 'getHostedTransactionDetails').mockResolvedValue({
      status: 'success',
      data: mockSsoTransaction,
    });

    const cancelSpy = vi.spyOn(oauthService, 'cancelHostedTransaction').mockResolvedValue({
      status: 'success',
      data: {
        transactionId: 'tx_sso_frontend_123',
        status: 'CANCELLED',
        redirectUri: 'https://dashboard.acme.com/oauth/callback',
      },
    });

    renderHostedPage();

    const cancelBtn = await screen.findByRole('button', { name: /Cancel and return to Acme Dashboard/i });
    fireEvent.click(cancelBtn);

    expect(cancelSpy).toHaveBeenCalledWith('tx_sso_frontend_123');
  });
});
