import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { BrowserRouter, MemoryRouter } from 'react-router-dom';
import { LoginPage } from '../../src/features/authentication/pages/LoginPage';
import * as authService from '../../src/features/authentication/services/authService';
import * as appService from '../../src/features/applications/services/applicationService';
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

describe('ALE-FE-014: Hosted GitHub Login UI', () => {
  const appId = 'app_test_123';

  beforeEach(() => {
    vi.restoreAllMocks();
    if (typeof localStorage !== 'undefined' && typeof localStorage.clear === 'function') {
      localStorage.clear();
    }
    if (typeof sessionStorage !== 'undefined' && typeof sessionStorage.clear === 'function') {
      sessionStorage.clear();
    }
  });

  it('should display Continue with GitHub button when GitHub authentication is enabled', async () => {
    vi.spyOn(appService, 'getAuthenticationMethods').mockResolvedValue({
      status: 'success',
      data: {
        applicationId: appId,
        methods: {
          password: { enabled: true, configured: true, available: true },
          google: { enabled: true, configured: true, available: true },
          github: { enabled: true, configured: true, available: true },
        },
      },
    });

    render(
      <MemoryRouter initialEntries={[`/login?applicationId=${appId}`]}>
        <LoginPage />
      </MemoryRouter>,
    );

    expect(await screen.findByRole('button', { name: /continue with github/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /continue with google/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /sign in/i })).toBeInTheDocument();
  });

  it('should hide Continue with GitHub button when GitHub authentication is disabled', async () => {
    vi.spyOn(appService, 'getAuthenticationMethods').mockResolvedValue({
      status: 'success',
      data: {
        applicationId: appId,
        methods: {
          password: { enabled: true, configured: true, available: true },
          google: { enabled: true, configured: true, available: true },
          github: { enabled: false, configured: false, available: false },
        },
      },
    });

    render(
      <MemoryRouter initialEntries={[`/login?applicationId=${appId}`]}>
        <LoginPage />
      </MemoryRouter>,
    );

    // Google and password should be visible
    expect(await screen.findByRole('button', { name: /continue with google/i })).toBeInTheDocument();
    // GitHub should NOT be visible
    expect(screen.queryByRole('button', { name: /continue with github/i })).not.toBeInTheDocument();
  });

  it('should initiate GitHub OAuth authorization flow when clicked and redirect browser', async () => {
    vi.spyOn(appService, 'getAuthenticationMethods').mockResolvedValue({
      status: 'success',
      data: {
        applicationId: appId,
        methods: {
          password: { enabled: true, configured: true, available: true },
          google: { enabled: false, configured: false, available: false },
          github: { enabled: true, configured: true, available: true },
        },
      },
    });

    const initiateSpy = vi.spyOn(authService, 'initiateOAuthLogin').mockResolvedValue({
      status: 'success',
      data: {
        authorizationUrl: 'https://github.com/login/oauth/authorize?client_id=123&state=xyz',
        state: 'xyz',
      },
    });

    // Mock window.location.assign
    const assignMock = vi.fn();
    Object.defineProperty(window, 'location', {
      writable: true,
      configurable: true,
      value: { assign: assignMock, href: '' },
    });

    render(
      <MemoryRouter initialEntries={[`/login?applicationId=${appId}&redirect_uri=https://app.example.com/cb`]}>
        <LoginPage />
      </MemoryRouter>,
    );

    const githubBtn = await screen.findByRole('button', { name: /continue with github/i });
    fireEvent.click(githubBtn);

    await waitFor(() => {
      expect(initiateSpy).toHaveBeenCalledWith('github', {
        applicationId: appId,
        redirectUri: 'https://app.example.com/cb',
      });
      expect(assignMock).toHaveBeenCalledWith('https://github.com/login/oauth/authorize?client_id=123&state=xyz');
    });

    // Security check: Verify no provider tokens or secrets stored in localStorage or sessionStorage
    const localVal1 = typeof localStorage?.getItem === 'function' ? localStorage.getItem('alethia_github_secret') : null;
    const localVal2 = typeof localStorage?.getItem === 'function' ? localStorage.getItem('access_token') : null;
    const sessionVal = typeof sessionStorage?.getItem === 'function' ? sessionStorage.getItem('access_token') : null;
    expect(localVal1).toBeNull();
    expect(localVal2).toBeNull();
    expect(sessionVal).toBeNull();
  });

  it('should display friendly error when redirected back with access_denied error parameter', async () => {
    render(
      <MemoryRouter initialEntries={['/login?error=access_denied&error_description=User%20denied%20access']}>
        <LoginPage />
      </MemoryRouter>,
    );

    expect(await screen.findByText(/authentication was cancelled/i)).toBeInTheDocument();
  });
});
