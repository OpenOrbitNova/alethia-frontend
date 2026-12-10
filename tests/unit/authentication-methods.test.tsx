import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { AuthenticationMethodsManager } from '../../src/features/applications/components/AuthenticationMethodsManager';
import { AuthenticationPage } from '../../src/features/applications/pages/AuthenticationPage';
import * as appService from '../../src/features/applications/services/applicationService';
import { ApiClientError } from '../../src/services/apiClient';

describe('Epic 8: Application Authentication Methods UI (ALE-FE-011)', () => {
  const appId = 'app_123';

  const mockApp: appService.ApplicationDto = {
    id: appId,
    organizationId: 'org_123',
    name: 'Acme Web Client',
    slug: 'acme-web-client',
    clientId: 'alethia_app_123',
    status: 'ACTIVE',
    authMethods: ['PASSWORD'],
    createdAt: '2026-02-01T12:00:00.000Z',
    updatedAt: '2026-02-01T12:00:00.000Z',
  };

  const mockMethodsInitial: appService.ApplicationAuthMethods = {
    password: { enabled: true, configured: true, available: true },
    google: { enabled: false, configured: false, available: false },
    github: { enabled: false, configured: true, available: false },
  };

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  describe('AuthenticationMethodsManager Component', () => {
    it('should display loading state initially', async () => {
      vi.spyOn(appService, 'getAuthenticationMethods').mockReturnValue(
        new Promise(() => {}), // never resolves during this check
      );

      render(
        <MemoryRouter>
          <AuthenticationMethodsManager applicationId={appId} />
        </MemoryRouter>,
      );

      expect(screen.getByText(/loading authentication methods/i)).toBeInTheDocument();
    });

    it('should display all authentication methods with their configured and enabled statuses', async () => {
      vi.spyOn(appService, 'getAuthenticationMethods').mockResolvedValue({
        status: 'success',
        data: {
          applicationId: appId,
          methods: mockMethodsInitial,
        },
      });

      render(
        <MemoryRouter>
          <AuthenticationMethodsManager applicationId={appId} />
        </MemoryRouter>,
      );

      // Verify provider names are rendered
      expect(await screen.findByRole('heading', { name: /Password \(Argon2id\)/i })).toBeInTheDocument();
      expect(screen.getByRole('heading', { name: /Google OAuth 2\.0/i })).toBeInTheDocument();
      expect(screen.getByRole('heading', { name: /GitHub OAuth/i })).toBeInTheDocument();

      // Configured badges: password & github are configured, google is not configured
      const configuredBadges = screen.getAllByText('Configured');
      expect(configuredBadges).toHaveLength(2);

      const notConfiguredBadges = screen.getAllByText('Not configured');
      expect(notConfiguredBadges).toHaveLength(1);

      // Enabled vs Disabled badges
      expect(screen.getByText('Enabled')).toBeInTheDocument();
      const disabledBadges = screen.getAllByText('Disabled');
      expect(disabledBadges).toHaveLength(2);
    });

    it('should disable toggle when provider is not configured and prevent enabling', async () => {
      vi.spyOn(appService, 'getAuthenticationMethods').mockResolvedValue({
        status: 'success',
        data: {
          applicationId: appId,
          methods: mockMethodsInitial,
        },
      });

      const updateSpy = vi.spyOn(appService, 'updateAuthenticationMethods');

      render(
        <MemoryRouter>
          <AuthenticationMethodsManager applicationId={appId} />
        </MemoryRouter>,
      );

      await screen.findByRole('heading', { name: /Google OAuth 2\.0/i });

      const googleToggle = screen.getByRole('switch', { name: /toggle google oauth 2\.0/i });
      expect(googleToggle).toBeDisabled();

      // Clicking disabled toggle should not invoke API
      fireEvent.click(googleToggle);
      expect(updateSpy).not.toHaveBeenCalled();
    });

    it('should prevent disabling the only active authentication method', async () => {
      vi.spyOn(appService, 'getAuthenticationMethods').mockResolvedValue({
        status: 'success',
        data: {
          applicationId: appId,
          methods: mockMethodsInitial, // only password is enabled
        },
      });

      const updateSpy = vi.spyOn(appService, 'updateAuthenticationMethods');

      render(
        <MemoryRouter>
          <AuthenticationMethodsManager applicationId={appId} />
        </MemoryRouter>,
      );

      await screen.findByText(/Password \(Argon2id\)/i);

      const passwordToggle = screen.getByRole('switch', { name: /toggle password/i });
      expect(passwordToggle).toBeDisabled();
      expect(
        screen.getByText(/at least one authentication method must remain enabled/i),
      ).toBeInTheDocument();

      fireEvent.click(passwordToggle);
      expect(updateSpy).not.toHaveBeenCalled();
    });

    it('should allow enabling a configured method', async () => {
      vi.spyOn(appService, 'getAuthenticationMethods').mockResolvedValue({
        status: 'success',
        data: {
          applicationId: appId,
          methods: mockMethodsInitial, // github is configured but disabled
        },
      });

      const updatedMethods: appService.ApplicationAuthMethods = {
        password: { enabled: true, configured: true, available: true },
        google: { enabled: false, configured: false, available: false },
        github: { enabled: true, configured: true, available: true },
      };

      const updateSpy = vi.spyOn(appService, 'updateAuthenticationMethods').mockResolvedValue({
        status: 'success',
        data: {
          applicationId: appId,
          methods: updatedMethods,
        },
      });

      const onUpdated = vi.fn();

      render(
        <MemoryRouter>
          <AuthenticationMethodsManager applicationId={appId} onUpdated={onUpdated} />
        </MemoryRouter>,
      );

      await screen.findByRole('heading', { name: /GitHub OAuth/i });

      const githubToggle = screen.getByRole('switch', { name: /toggle github oauth/i });
      expect(githubToggle).not.toBeDisabled();

      fireEvent.click(githubToggle);

      await waitFor(() => {
        expect(updateSpy).toHaveBeenCalledWith(appId, { github: true });
      });

      expect(onUpdated).toHaveBeenCalledWith(updatedMethods);
      expect(await screen.findByText(/github authentication enabled successfully/i)).toBeInTheDocument();
    });

    it('should allow disabling an active method when another method is also active', async () => {
      const twoMethodsActive: appService.ApplicationAuthMethods = {
        password: { enabled: true, configured: true, available: true },
        google: { enabled: false, configured: false, available: false },
        github: { enabled: true, configured: true, available: true },
      };

      vi.spyOn(appService, 'getAuthenticationMethods').mockResolvedValue({
        status: 'success',
        data: {
          applicationId: appId,
          methods: twoMethodsActive,
        },
      });

      const updatedAfterDisable: appService.ApplicationAuthMethods = {
        password: { enabled: true, configured: true, available: true },
        google: { enabled: false, configured: false, available: false },
        github: { enabled: false, configured: true, available: false },
      };

      const updateSpy = vi.spyOn(appService, 'updateAuthenticationMethods').mockResolvedValue({
        status: 'success',
        data: {
          applicationId: appId,
          methods: updatedAfterDisable,
        },
      });

      render(
        <MemoryRouter>
          <AuthenticationMethodsManager applicationId={appId} />
        </MemoryRouter>,
      );

      await screen.findByRole('heading', { name: /GitHub OAuth/i });

      const githubToggle = screen.getByRole('switch', { name: /toggle github oauth/i });
      expect(githubToggle).not.toBeDisabled();
      expect(githubToggle).toHaveAttribute('aria-checked', 'true');

      fireEvent.click(githubToggle);

      await waitFor(() => {
        expect(updateSpy).toHaveBeenCalledWith(appId, { github: false });
      });

      expect(await screen.findByText(/github authentication disabled successfully/i)).toBeInTheDocument();
    });

    it('should handle API errors and show error message banner', async () => {
      const twoMethodsActive: appService.ApplicationAuthMethods = {
        password: { enabled: true, configured: true, available: true },
        google: { enabled: false, configured: false, available: false },
        github: { enabled: true, configured: true, available: true },
      };

      vi.spyOn(appService, 'getAuthenticationMethods').mockResolvedValue({
        status: 'success',
        data: {
          applicationId: appId,
          methods: twoMethodsActive,
        },
      });

      vi.spyOn(appService, 'updateAuthenticationMethods').mockRejectedValue(
        new ApiClientError('Server rejected authentication update', 'VALIDATION_ERROR', 400),
      );

      render(
        <MemoryRouter>
          <AuthenticationMethodsManager applicationId={appId} />
        </MemoryRouter>,
      );

      await screen.findByRole('heading', { name: /GitHub OAuth/i });
      const githubToggle = screen.getByRole('switch', { name: /toggle github oauth/i });

      fireEvent.click(githubToggle);

      expect(await screen.findByText('Server rejected authentication update')).toBeInTheDocument();
    });

    it('should enforce read-only state for VIEWER role', async () => {
      vi.spyOn(appService, 'getAuthenticationMethods').mockResolvedValue({
        status: 'success',
        data: {
          applicationId: appId,
          methods: {
            password: { enabled: true, configured: true, available: true },
            google: { enabled: true, configured: true, available: true },
            github: { enabled: false, configured: true, available: false },
          },
        },
      });

      render(
        <MemoryRouter>
          <AuthenticationMethodsManager applicationId={appId} isReadOnly={true} />
        </MemoryRouter>,
      );

      expect(await screen.findByText(/read-only mode/i)).toBeInTheDocument();

      const switches = screen.getAllByRole('switch');
      switches.forEach((s) => {
        expect(s).toBeDisabled();
      });
    });

    it('should open configuration modal, display callback URI, and successfully save credentials', async () => {
      vi.spyOn(appService, 'getAuthenticationMethods').mockResolvedValue({
        status: 'success',
        data: {
          applicationId: appId,
          methods: mockMethodsInitial, // Google is not configured
        },
      });

      const saveSpy = vi.spyOn(appService, 'saveProviderConfig').mockResolvedValue({
        status: 'success',
        data: {
          provider: {
            provider: 'GOOGLE',
            clientId: '12345.apps.googleusercontent.com',
            scopes: ['openid', 'email', 'profile'],
            enabled: true,
          },
        },
      });

      const updateMethodsSpy = vi.spyOn(appService, 'updateAuthenticationMethods').mockResolvedValue({
        status: 'success',
        data: {
          applicationId: appId,
          methods: {
            ...mockMethodsInitial,
            google: { enabled: true, configured: true, available: true },
          },
        },
      });

      render(
        <MemoryRouter>
          <AuthenticationMethodsManager applicationId={appId} />
        </MemoryRouter>,
      );

      await screen.findByRole('heading', { name: /Google OAuth 2\.0/i });

      // Click "Configure Provider"
      const configureBtn = screen.getByRole('button', { name: /configure provider/i });
      fireEvent.click(configureBtn);

      // Verify modal is visible with title and callback redirect URI
      expect(screen.getByRole('heading', { name: /Configure Google OAuth 2\.0/i })).toBeInTheDocument();
      expect(screen.getByText(/Authorized Callback \/ Redirect URI/i)).toBeInTheDocument();
      expect(screen.getByText(new RegExp(`/api/v1/auth/google/callback`))).toBeInTheDocument();

      // Enter Client ID and Client Secret
      const clientIdInput = screen.getByLabelText(/Client ID/i);
      const clientSecretInput = screen.getByLabelText(/Client Secret/i);

      fireEvent.change(clientIdInput, { target: { value: 'my-google-client-id.apps.googleusercontent.com' } });
      fireEvent.change(clientSecretInput, { target: { value: 'GOCSPX-mySuperSecret' } });

      // Click "Save Configuration"
      const saveBtn = screen.getByRole('button', { name: /Save Configuration/i });
      fireEvent.click(saveBtn);

      await waitFor(() => {
        expect(saveSpy).toHaveBeenCalledWith(appId, 'google', {
          clientId: 'my-google-client-id.apps.googleusercontent.com',
          clientSecret: 'GOCSPX-mySuperSecret',
          scopes: ['openid', 'email', 'profile'],
          enabled: true,
        });
      });

      expect(updateMethodsSpy).toHaveBeenCalledWith(appId, { google: true });
      expect(await screen.findByText(/google oauth 2\.0 configuration saved successfully/i)).toBeInTheDocument();
    });
  });

  describe('AuthenticationPage Component', () => {
    it('should render standalone page with breadcrumbs and manager', async () => {
      vi.spyOn(appService, 'getApplication').mockResolvedValue({
        status: 'success',
        data: { application: mockApp },
      });

      vi.spyOn(appService, 'getAuthenticationMethods').mockResolvedValue({
        status: 'success',
        data: {
          applicationId: appId,
          methods: mockMethodsInitial,
        },
      });

      render(
        <MemoryRouter initialEntries={[`/organizations/acme/applications/${appId}/authentication`]}>
          <Routes>
            <Route
              path="/organizations/:idOrSlug/applications/:applicationId/authentication"
              element={<AuthenticationPage />}
            />
          </Routes>
        </MemoryRouter>,
      );

      expect(await screen.findByText(/Acme Web Client · Authentication Methods/i)).toBeInTheDocument();
      expect(screen.getByText('/acme-web-client')).toBeInTheDocument();
      expect(screen.getByRole('heading', { name: /Password \(Argon2id\)/i })).toBeInTheDocument();
    });
  });
});
