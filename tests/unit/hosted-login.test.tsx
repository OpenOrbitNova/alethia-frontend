import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { HostedLoginPage } from '../../src/features/oauth/pages/HostedLoginPage';
import * as hostedLoginService from '../../src/features/oauth/services/hostedLoginService';
import { ApiClientError } from '../../src/services/apiClient';

describe('Epic 28 Frontend: Hosted Login Flow (ALE-FE-029, ALE-FE-030, ALE-FE-032)', () => {
  const mockConfig: hostedLoginService.HostedLoginConfig = {
    session: {
      id: 'hl_sess_12345',
      redirectUri: 'https://app.example.com/callback',
      state: 'oauth_state_123',
    },
    application: {
      id: 'app_123',
      name: 'Acme Developer Portal',
      slug: 'acme-dev-portal',
      description: 'Official developer workspace',
      clientId: 'alethia_app_1111222233334444',
    },
    organization: {
      name: 'Acme Technologies',
      slug: 'acme-tech',
    },
    authentication: {
      password: true,
      google: true,
      github: true,
    },
    accessPolicy: {
      type: 'PUBLIC',
      allowedDomains: [],
    },
  };

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  const renderHostedLoginPage = (queryString = '?token=hl_sample_bootstrap_token_123') => {
    return render(
      <MemoryRouter initialEntries={[`/hosted-login${queryString}`]}>
        <HostedLoginPage />
      </MemoryRouter>,
    );
  };

  describe('ALE-FE-029: Bootstrap Token & URL Sanitization', () => {
    it('renders error message when no bootstrap token is provided in URL', async () => {
      renderHostedLoginPage('');

      expect(
        await screen.findByText(/Missing hosted login bootstrap token/i),
      ).toBeInTheDocument();
      expect(screen.getByText('Login Session Expired or Invalid')).toBeInTheDocument();
    });

    it('cleans URL via replaceState and loads application config', async () => {
      const replaceStateSpy = vi.spyOn(window.history, 'replaceState');
      vi.spyOn(hostedLoginService, 'getHostedLoginConfig').mockResolvedValue({
        status: 'success',
        data: mockConfig,
      });
      vi.spyOn(hostedLoginService, 'authorizeHostedLogin').mockRejectedValue(
        new ApiClientError('Unauthorized', 'UNAUTHORIZED', 401),
      );

      renderHostedLoginPage('?token=hl_bootstrap_abc');

      expect(replaceStateSpy).toHaveBeenCalled();
      expect(await screen.findByText('Acme Developer Portal')).toBeInTheDocument();
      expect(screen.getByText(/Acme Technologies/)).toBeInTheDocument();
      expect(screen.getByText('Public Access')).toBeInTheDocument();
    });

    it('handles expired or invalid bootstrap token with fatal error state', async () => {
      vi.spyOn(hostedLoginService, 'getHostedLoginConfig').mockRejectedValue(
        new ApiClientError('Hosted login session has expired or was already completed', 'FORBIDDEN', 403),
      );

      renderHostedLoginPage('?token=hl_expired');

      expect(await screen.findByText('Login Session Expired or Invalid')).toBeInTheDocument();
      expect(
        screen.getByText(/Hosted login session has expired or was already completed/i),
      ).toBeInTheDocument();
    });
  });

  describe('ALE-FE-030: Application Hosted Login UI & SSO Isolation', () => {
    it('requires explicit login and does not auto-redirect seamlessly without user action', async () => {
      vi.spyOn(hostedLoginService, 'getHostedLoginConfig').mockResolvedValue({
        status: 'success',
        data: mockConfig,
      });

      renderHostedLoginPage('?token=hl_valid_token');

      // The user must be presented with the login form, NOT seamlessly auto-logged in
      expect(await screen.findByText('Acme Developer Portal')).toBeInTheDocument();
      expect(screen.getByPlaceholderText('user@example.com')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Sign In & Continue/i })).toBeInTheDocument();
    });

    it('renders login options (Password, Google, GitHub) for the configured application', async () => {
      vi.spyOn(hostedLoginService, 'getHostedLoginConfig').mockResolvedValue({
        status: 'success',
        data: mockConfig,
      });

      renderHostedLoginPage('?token=hl_valid_token');

      expect(await screen.findByText('Acme Developer Portal')).toBeInTheDocument();
      expect(screen.getByText('Continue with Google')).toBeInTheDocument();
      expect(screen.getByText('Continue with GitHub')).toBeInTheDocument();
      expect(screen.getByPlaceholderText('user@example.com')).toBeInTheDocument();
      expect(screen.getByPlaceholderText('••••••••••••')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Sign In & Continue/i })).toBeInTheDocument();
    });

    it('submits credentials and redirects upon successful authorization', async () => {
      vi.spyOn(hostedLoginService, 'getHostedLoginConfig').mockResolvedValue({
        status: 'success',
        data: mockConfig,
      });
      const authSpy = vi.spyOn(hostedLoginService, 'authorizeHostedLogin')
        .mockResolvedValueOnce({
          status: 'success',
          data: {
            code: 'auth_code_pwd_xyz',
            state: 'oauth_state_123',
            redirect_uri: 'https://app.example.com/callback',
            redirect_url: 'https://app.example.com/callback?code=auth_code_pwd_xyz&state=oauth_state_123',
          },
        });

      renderHostedLoginPage('?token=hl_valid_token');

      await screen.findByText('Acme Developer Portal');

      fireEvent.change(screen.getByPlaceholderText('user@example.com'), {
        target: { value: 'test@example.com' },
      });
      fireEvent.change(screen.getByPlaceholderText('••••••••••••'), {
        target: { value: 'SecurePassword123!' },
      });

      fireEvent.click(screen.getByRole('button', { name: /Sign In & Continue/i }));

      await waitFor(() => {
        expect(authSpy).toHaveBeenCalledWith(
          expect.objectContaining({
            token: 'hl_valid_token',
            email: 'test@example.com',
            password: 'SecurePassword123!',
          }),
        );
      });
    });
  });

  describe('ALE-FE-032: Onboarding & Policy Denials', () => {
    it('handles INVITATION_REQUIRED denial by showing invitation input field and alert', async () => {
      vi.spyOn(hostedLoginService, 'getHostedLoginConfig').mockResolvedValue({
        status: 'success',
        data: {
          ...mockConfig,
          accessPolicy: { type: 'INVITE_ONLY', allowedDomains: [] },
        },
      });

      vi.spyOn(hostedLoginService, 'authorizeHostedLogin').mockRejectedValue(
        new ApiClientError(
          'Application is invite-only and requires an active invitation',
          'FORBIDDEN',
          403,
        ),
      );

      renderHostedLoginPage('?token=hl_valid_token');

      await screen.findByText('Acme Developer Portal');
      fireEvent.change(screen.getByPlaceholderText('user@example.com'), { target: { value: 'guest@example.com' } });
      fireEvent.change(screen.getByPlaceholderText('••••••••••••'), { target: { value: 'Password123!' } });
      fireEvent.click(screen.getByRole('button', { name: /Sign In & Continue/i }));

      expect(await screen.findByText('Invitation Required')).toBeInTheDocument();
      expect(
        screen.getByText(/This application requires an invitation to sign in/i),
      ).toBeInTheDocument();
      expect(screen.getByPlaceholderText('inv_...')).toBeInTheDocument();
    });

    it('handles DOMAIN_NOT_ALLOWED denial with clear warning banner', async () => {
      vi.spyOn(hostedLoginService, 'getHostedLoginConfig').mockResolvedValue({
        status: 'success',
        data: {
          ...mockConfig,
          accessPolicy: { type: 'DOMAIN_RESTRICTED', allowedDomains: ['acme.com'] },
        },
      });

      vi.spyOn(hostedLoginService, 'authorizeHostedLogin').mockRejectedValue(
        new ApiClientError(
          'User email domain is not authorized for this application',
          'FORBIDDEN',
          403,
        ),
      );

      renderHostedLoginPage('?token=hl_valid_token');

      await screen.findByText('Acme Developer Portal');
      fireEvent.change(screen.getByPlaceholderText('user@example.com'), { target: { value: 'outsider@gmail.com' } });
      fireEvent.change(screen.getByPlaceholderText('••••••••••••'), { target: { value: 'Password123!' } });
      fireEvent.click(screen.getByRole('button', { name: /Sign In & Continue/i }));

      expect(await screen.findByText('Unauthorized Email Domain')).toBeInTheDocument();
      expect(
        screen.getByText(/Your email domain is not authorized to access this application/i),
      ).toBeInTheDocument();
    });

    it('handles USER_SUSPENDED denial with appropriate notice', async () => {
      vi.spyOn(hostedLoginService, 'getHostedLoginConfig').mockResolvedValue({
        status: 'success',
        data: mockConfig,
      });

      vi.spyOn(hostedLoginService, 'authorizeHostedLogin').mockRejectedValue(
        new ApiClientError(
          'User application access is suspended',
          'FORBIDDEN',
          403,
        ),
      );

      renderHostedLoginPage('?token=hl_valid_token');

      await screen.findByText('Acme Developer Portal');
      fireEvent.change(screen.getByPlaceholderText('user@example.com'), { target: { value: 'suspended@example.com' } });
      fireEvent.change(screen.getByPlaceholderText('••••••••••••'), { target: { value: 'Password123!' } });
      fireEvent.click(screen.getByRole('button', { name: /Sign In & Continue/i }));

      expect(await screen.findByText('Access Suspended')).toBeInTheDocument();
      expect(
        screen.getByText(/Your access to this application has been suspended or revoked/i),
      ).toBeInTheDocument();
    });
  });

  describe('Custom Templates, Themes & Application Logo', () => {
    it('renders application custom logo image when logoUrl is configured', async () => {
      const configWithLogo: hostedLoginService.HostedLoginConfig = {
        ...mockConfig,
        application: {
          ...mockConfig.application,
          branding: {
            layout: 'CARD_CENTERED',
            theme: 'DARK',
            logoUrl: 'https://cdn.example.com/acme-logo.svg',
          },
        },
      };

      vi.spyOn(hostedLoginService, 'getHostedLoginConfig').mockResolvedValue({
        status: 'success',
        data: configWithLogo,
      });

      renderHostedLoginPage('?token=hl_valid_token');

      const logoImg = await screen.findByAltText('Acme Developer Portal');
      expect(logoImg).toBeInTheDocument();
      expect(logoImg).toHaveAttribute('src', 'https://cdn.example.com/acme-logo.svg');
    });

    it('toggles between Sign In and Sign Up modes and submits registration', async () => {
      vi.spyOn(hostedLoginService, 'getHostedLoginConfig').mockResolvedValue({
        status: 'success',
        data: mockConfig,
      });

      const authorizeSpy = vi.spyOn(hostedLoginService, 'authorizeHostedLogin').mockResolvedValue({
        status: 'success',
        data: {
          code: 'auth_code_signup_123',
          state: 'oauth_state_123',
          redirect_uri: 'https://app.example.com/callback',
          redirect_url: 'https://app.example.com/callback?code=auth_code_signup_123',
        },
      });

      renderHostedLoginPage('?token=hl_valid_token');

      await screen.findByText('Acme Developer Portal');
      expect(screen.getByRole('button', { name: /Sign In & Continue/i })).toBeInTheDocument();

      // Click "Sign up" toggle link
      const signUpToggle = screen.getByRole('button', { name: /^Sign up$/i });
      fireEvent.click(signUpToggle);

      // Sign up 5 fields should now be present
      expect(screen.getByPlaceholderText('Jane')).toBeInTheDocument();
      expect(screen.getByPlaceholderText('Doe')).toBeInTheDocument();
      expect(screen.getByPlaceholderText('user@example.com')).toBeInTheDocument();
      expect(screen.getAllByPlaceholderText('••••••••••••').length).toBe(2);
      expect(screen.getByRole('button', { name: /Create Account & Continue/i })).toBeInTheDocument();

      // Fill in signup details
      fireEvent.change(screen.getByPlaceholderText('Jane'), { target: { value: 'Alice' } });
      fireEvent.change(screen.getByPlaceholderText('Doe'), { target: { value: 'Smith' } });
      fireEvent.change(screen.getByPlaceholderText('user@example.com'), { target: { value: 'alice@example.com' } });
      const passwordInputs = screen.getAllByPlaceholderText('••••••••••••');
      fireEvent.change(passwordInputs[0], { target: { value: 'SecurePass123!' } });
      fireEvent.change(passwordInputs[1], { target: { value: 'SecurePass123!' } });

      fireEvent.click(screen.getByRole('button', { name: /Create Account & Continue/i }));

      await waitFor(() => {
        expect(authorizeSpy).toHaveBeenCalledWith(
          expect.objectContaining({
            token: 'hl_valid_token',
            email: 'alice@example.com',
            password: 'SecurePass123!',
            mode: 'signup',
            isSignUp: true,
            name: 'Alice Smith',
          })
        );
      });
    });

    it('renders Split Left layout when configured in application branding', async () => {
      const configSplit: hostedLoginService.HostedLoginConfig = {
        ...mockConfig,
        application: {
          ...mockConfig.application,
          branding: {
            layout: 'SPLIT_LEFT',
            theme: 'MIDNIGHT',
            tagline: 'Custom Aerospace Authentication Platform',
          },
        },
      };

      vi.spyOn(hostedLoginService, 'getHostedLoginConfig').mockResolvedValue({
        status: 'success',
        data: configSplit,
      });

      renderHostedLoginPage('?token=hl_valid_token');

      expect(await screen.findByTestId('layout-split-left')).toBeInTheDocument();
      expect(screen.getByText('Custom Aerospace Authentication Platform')).toBeInTheDocument();
      expect(screen.getByText('Enterprise single sign-on & multi-method auth')).toBeInTheDocument();
    });

    it('renders Minimal layout when configured in application branding', async () => {
      const configMinimal: hostedLoginService.HostedLoginConfig = {
        ...mockConfig,
        application: {
          ...mockConfig.application,
          branding: {
            layout: 'MINIMAL',
            theme: 'EMERALD',
          },
        },
      };

      vi.spyOn(hostedLoginService, 'getHostedLoginConfig').mockResolvedValue({
        status: 'success',
        data: configMinimal,
      });

      renderHostedLoginPage('?token=hl_valid_token');

      expect(await screen.findByTestId('layout-minimal')).toBeInTheDocument();
      expect(screen.getByText(/Sign in via/i)).toBeInTheDocument();
    });
  });
});

