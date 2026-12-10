import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { HostedAuthorizationPage } from '../../src/features/oauth/pages/HostedAuthorizationPage';
import * as oauthService from '../../src/features/oauth/services/oauthService';
import * as authService from '../../src/features/authentication/services/authService';
import { ApiClientError } from '../../src/services/apiClient';

describe('Epic 12: Hosted Authorization Flow (ALE-FE-015, ALE-FE-016, ALE-FE-017)', () => {
  const mockTransactionDetails: oauthService.HostedTransactionDetails = {
    transactionId: 'tx_auth_mock_123',
    application: {
      id: '672b1234567890abcdefcccc',
      name: 'Acme Storefront',
      slug: 'acme-storefront',
      clientId: 'alethia_app_123456789012345678901234',
    },
    scopes: ['openid', 'profile', 'email'],
    authMethods: {
      password: { enabled: true, configured: true, available: true },
      google: { enabled: true, configured: true, available: true },
      github: { enabled: true, configured: true, available: true },
    },
    redirectUri: 'https://client.example.com/oauth/callback',
    status: 'PENDING',
    expiresAt: new Date(Date.now() + 600000).toISOString(),
  };

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  const renderHostedPage = (queryString = '?transaction_id=tx_auth_mock_123') => {
    return render(
      <MemoryRouter initialEntries={[`/oauth/authorize${queryString}`]}>
        <HostedAuthorizationPage />
      </MemoryRouter>,
    );
  };

  describe('ALE-FE-015: Hosted Authorization Page Presentation', () => {
    it('should display error when no transaction ID and no OAuth parameters are provided', async () => {
      renderHostedPage('');

      expect(
        await screen.findByText(/Invalid authorization request/i),
      ).toBeInTheDocument();
      expect(screen.getByText('Unable to Authorize')).toBeInTheDocument();
    });

    it('should fetch and display application name and Alethia branding', async () => {
      vi.spyOn(oauthService, 'getHostedTransactionDetails').mockResolvedValue({
        status: 'success',
        data: mockTransactionDetails,
      });

      renderHostedPage('?transaction_id=tx_auth_mock_123');

      expect(await screen.findByText('Sign in to Acme Storefront')).toBeInTheDocument();
      expect(screen.getByText('Secured by Alethia Identity')).toBeInTheDocument();
      expect(screen.getByText('Email Address')).toBeInTheDocument();
    });

    it('should initiate transaction when standard OAuth query parameters are passed directly', async () => {
      vi.spyOn(oauthService, 'initiateOAuthAuthorization').mockResolvedValue({
        status: 'success',
        data: {
          transactionId: 'tx_init_456',
          hostedAuthUrl: '/oauth/authorize?transaction_id=tx_init_456',
          authenticated: false,
        },
      });

      vi.spyOn(oauthService, 'getHostedTransactionDetails').mockResolvedValue({
        status: 'success',
        data: {
          ...mockTransactionDetails,
          transactionId: 'tx_init_456',
        },
      });

      renderHostedPage(
        '?client_id=alethia_app_123456789012345678901234&redirect_uri=https%3A%2F%2Fclient.example.com%2Foauth%2Fcallback&response_type=code',
      );

      expect(oauthService.initiateOAuthAuthorization).toHaveBeenCalledWith(
        expect.objectContaining({
          client_id: 'alethia_app_123456789012345678901234',
          redirect_uri: 'https://client.example.com/oauth/callback',
          response_type: 'code',
        }),
      );

      expect(await screen.findByText('Sign in to Acme Storefront')).toBeInTheDocument();
    });

    it('should display expired warning if transaction status is EXPIRED', async () => {
      vi.spyOn(oauthService, 'getHostedTransactionDetails').mockResolvedValue({
        status: 'success',
        data: {
          ...mockTransactionDetails,
          status: 'EXPIRED',
        },
      });

      renderHostedPage('?transaction_id=tx_auth_mock_123');

      expect(await screen.findByText('Authorization Expired')).toBeInTheDocument();
      expect(
        screen.getByText(/This authorization request has expired for security reasons/i),
      ).toBeInTheDocument();
      expect(screen.getByRole('link', { name: /return to application/i })).toHaveAttribute(
        'href',
        'https://client.example.com/oauth/callback',
      );
    });

    it('should handle cancel button by cancelling transaction and redirecting with access_denied', async () => {
      vi.spyOn(oauthService, 'getHostedTransactionDetails').mockResolvedValue({
        status: 'success',
        data: mockTransactionDetails,
      });

      const cancelSpy = vi.spyOn(oauthService, 'cancelHostedTransaction').mockResolvedValue({
        status: 'success',
        data: {
          transactionId: 'tx_auth_mock_123',
          status: 'CANCELLED',
          redirectUri: 'https://client.example.com/oauth/callback',
        },
      });

      // Mock window.location
      const originalLocation = window.location;
      delete (window as any).location;
      window.location = { ...originalLocation, href: '' } as any;

      renderHostedPage('?transaction_id=tx_auth_mock_123');

      const cancelBtn = await screen.findByRole('button', {
        name: /cancel and return to acme storefront/i,
      });
      fireEvent.click(cancelBtn);

      await waitFor(() => {
        expect(cancelSpy).toHaveBeenCalledWith('tx_auth_mock_123');
        expect(window.location.href).toContain('error=access_denied');
      });

      (window as any).location = originalLocation;
    });
  });

  describe('ALE-FE-016: Hosted Password Login', () => {
    it('should validate form and authenticate password credentials', async () => {
      vi.spyOn(oauthService, 'getHostedTransactionDetails').mockResolvedValue({
        status: 'success',
        data: mockTransactionDetails,
      });

      const authSpy = vi.spyOn(oauthService, 'authenticateHostedTransaction').mockResolvedValue({
        status: 'success',
        data: {
          session: {
            sessionId: 'ses_mock_999',
            expiresAt: new Date(Date.now() + 86400000).toISOString(),
          },
          user: {
            id: 'usr_mock_111',
            email: 'customer@example.com',
            displayName: 'Customer',
          },
          redirectUri: 'https://client.example.com/oauth/callback?code=alethia_auth_code_123',
        },
      });

      const originalLocation = window.location;
      delete (window as any).location;
      window.location = { ...originalLocation, href: '' } as any;

      renderHostedPage('?transaction_id=tx_auth_mock_123');

      expect(await screen.findByPlaceholderText('user@example.com')).toBeInTheDocument();
      const emailInput = screen.getByPlaceholderText('user@example.com');
      const passwordInput = screen.getByPlaceholderText('••••••••');
      const submitBtn = screen.getByRole('button', { name: /sign in & authorize/i });

      // Empty submission validation
      fireEvent.click(submitBtn);
      expect(await screen.findByText('Email address is required')).toBeInTheDocument();

      // Valid submission
      fireEvent.change(emailInput, { target: { value: 'customer@example.com' } });
      fireEvent.change(passwordInput, { target: { value: 'ValidPassword123!' } });
      fireEvent.click(submitBtn);

      await waitFor(() => {
        expect(authSpy).toHaveBeenCalledWith('tx_auth_mock_123', {
          email: 'customer@example.com',
          password: 'ValidPassword123!',
        });
        expect(window.location.href).toContain('code=alethia_auth_code_123');
      });

      (window as any).location = originalLocation;
    });

    it('should display lockout message when backend returns account locked error', async () => {
      vi.spyOn(oauthService, 'getHostedTransactionDetails').mockResolvedValue({
        status: 'success',
        data: mockTransactionDetails,
      });

      vi.spyOn(oauthService, 'authenticateHostedTransaction').mockRejectedValue(
        new ApiClientError(
          'Account is temporarily locked due to multiple failed login attempts. Please try again in 15 minutes.',
          'AUTHENTICATION_ERROR',
          401,
        ),
      );

      renderHostedPage('?transaction_id=tx_auth_mock_123');

      const emailInput = await screen.findByPlaceholderText('user@example.com');
      const passwordInput = screen.getByPlaceholderText('••••••••');
      const submitBtn = screen.getByRole('button', { name: /sign in & authorize/i });

      fireEvent.change(emailInput, { target: { value: 'locked@example.com' } });
      fireEvent.change(passwordInput, { target: { value: 'WrongPass!' } });
      fireEvent.click(submitBtn);

      expect(await screen.findByText('Account Temporarily Locked')).toBeInTheDocument();
      expect(screen.getByText(/temporarily locked due to multiple failed login attempts/i)).toBeInTheDocument();
    });
  });

  describe('ALE-FE-017: Hosted External Provider Login', () => {
    it('should display Google and GitHub buttons when both are available', async () => {
      vi.spyOn(oauthService, 'getHostedTransactionDetails').mockResolvedValue({
        status: 'success',
        data: mockTransactionDetails,
      });

      renderHostedPage('?transaction_id=tx_auth_mock_123');

      expect(await screen.findByRole('button', { name: /continue with google/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /continue with github/i })).toBeInTheDocument();
      expect(screen.getByText(/or sign in with password/i)).toBeInTheDocument();
    });

    it('should hide provider buttons when disabled in application configuration', async () => {
      vi.spyOn(oauthService, 'getHostedTransactionDetails').mockResolvedValue({
        status: 'success',
        data: {
          ...mockTransactionDetails,
          authMethods: {
            password: { enabled: true, configured: true, available: true },
            google: { enabled: false, configured: false, available: false },
            github: { enabled: false, configured: false, available: false },
          },
        },
      });

      renderHostedPage('?transaction_id=tx_auth_mock_123');

      await screen.findByPlaceholderText('user@example.com');
      expect(screen.queryByRole('button', { name: /continue with google/i })).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /continue with github/i })).not.toBeInTheDocument();
      expect(screen.queryByText(/or sign in with password/i)).not.toBeInTheDocument();
    });

    it('should initiate provider OAuth and redirect when provider button is clicked', async () => {
      vi.spyOn(oauthService, 'getHostedTransactionDetails').mockResolvedValue({
        status: 'success',
        data: mockTransactionDetails,
      });

      const initiateSpy = vi.spyOn(authService, 'initiateOAuthLogin').mockResolvedValue({
        status: 'success',
        data: {
          authorizationUrl: 'https://accounts.google.com/o/oauth2/v2/auth?client_id=mock_google',
          state: 'state_google_123',
        },
      });

      const originalLocation = window.location;
      delete (window as any).location;
      window.location = { ...originalLocation, href: '' } as any;

      renderHostedPage('?transaction_id=tx_auth_mock_123');

      const googleBtn = await screen.findByRole('button', { name: /continue with google/i });
      fireEvent.click(googleBtn);

      await waitFor(() => {
        expect(initiateSpy).toHaveBeenCalledWith('google', {
          applicationId: '672b1234567890abcdefcccc',
          redirectUri: 'https://client.example.com/oauth/callback',
          oauthTransactionId: 'tx_auth_mock_123',
        });
        expect(window.location.href).toBe('https://accounts.google.com/o/oauth2/v2/auth?client_id=mock_google');
      });

      (window as any).location = originalLocation;
    });

    it('should display notice when no authentication methods are enabled', async () => {
      vi.spyOn(oauthService, 'getHostedTransactionDetails').mockResolvedValue({
        status: 'success',
        data: {
          ...mockTransactionDetails,
          authMethods: {
            password: { enabled: false, configured: false, available: false },
            google: { enabled: false, configured: false, available: false },
            github: { enabled: false, configured: false, available: false },
          },
        },
      });

      renderHostedPage('?transaction_id=tx_auth_mock_123');

      expect(await screen.findByText('No Authentication Methods Enabled')).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /sign in & authorize/i })).not.toBeInTheDocument();
    });
  });

  describe('OAuth First-Time Consent Screen Flow', () => {
    it('should transition to consent screen when user logs in and consent is required', async () => {
      vi.spyOn(oauthService, 'getHostedTransactionDetails').mockResolvedValue({
        status: 'success',
        data: mockTransactionDetails,
      });

      vi.spyOn(oauthService, 'authenticateHostedTransaction').mockResolvedValue({
        status: 'success',
        data: {
          consentRequired: true,
          user: {
            id: 'usr_first_time_111',
            email: 'newuser@example.com',
            displayName: 'New User',
          },
          scopes: ['openid', 'profile', 'email'],
        },
      });

      renderHostedPage('?transaction_id=tx_auth_mock_123');

      const emailInput = await screen.findByPlaceholderText('user@example.com');
      const passwordInput = screen.getByPlaceholderText('••••••••');
      const submitBtn = screen.getByRole('button', { name: /sign in & authorize/i });

      fireEvent.change(emailInput, { target: { value: 'newuser@example.com' } });
      fireEvent.change(passwordInput, { target: { value: 'ValidPassword123!' } });
      fireEvent.click(submitBtn);

      // Verify consent screen appears
      expect(await screen.findByRole('heading', { name: /authorize acme storefront/i })).toBeInTheDocument();
      expect(screen.getByText('newuser@example.com')).toBeInTheDocument();
      expect(screen.getByText(/would like permission to/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /authorize acme storefront/i })).toBeInTheDocument();
    });

    it('should grant consent and redirect to client callback with code when user clicks Authorize', async () => {
      vi.spyOn(oauthService, 'getHostedTransactionDetails').mockResolvedValue({
        status: 'success',
        data: {
          ...mockTransactionDetails,
          consentRequired: true,
          authenticatedUser: {
            id: 'usr_first_time_111',
            email: 'newuser@example.com',
            displayName: 'New User',
          },
        },
      });

      const grantSpy = vi.spyOn(oauthService, 'grantOAuthConsent').mockResolvedValue({
        status: 'success',
        data: {
          transactionId: 'tx_auth_mock_123',
          redirectUri: 'https://client.example.com/oauth/callback?code=code_after_consent_777',
          code: 'code_after_consent_777',
        },
      });

      const originalLocation = window.location;
      delete (window as any).location;
      window.location = { ...originalLocation, href: '' } as any;

      renderHostedPage('?transaction_id=tx_auth_mock_123&consent_required=true');

      expect(await screen.findByRole('heading', { name: /authorize acme storefront/i })).toBeInTheDocument();
      const authorizeBtn = screen.getByRole('button', { name: /authorize acme storefront/i });
      fireEvent.click(authorizeBtn);

      await waitFor(() => {
        expect(grantSpy).toHaveBeenCalledWith('tx_auth_mock_123');
        expect(window.location.href).toBe('https://client.example.com/oauth/callback?code=code_after_consent_777');
      });

      (window as any).location = originalLocation;
    });
  });
});
