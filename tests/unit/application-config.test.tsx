import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { RedirectUrisManager } from '../../src/features/applications/components/RedirectUrisManager';
import { AllowedOriginsManager } from '../../src/features/applications/components/AllowedOriginsManager';
import { RedirectUrisPage } from '../../src/features/applications/pages/RedirectUrisPage';
import { AllowedOriginsPage } from '../../src/features/applications/pages/AllowedOriginsPage';
import * as appService from '../../src/features/applications/services/applicationService';

describe('Epic 7: Application Configuration UI (ALE-FE-009 & ALE-FE-010)', () => {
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

  const mockRedirectUri: appService.RedirectUriDto = {
    id: 'uri_1',
    applicationId: appId,
    uri: 'https://custom-portal.example.org/oauth/callback',
    createdAt: '2026-02-01T12:00:00.000Z',
  };

  const mockAllowedOrigin: appService.AllowedOriginDto = {
    id: 'origin_1',
    applicationId: appId,
    origin: 'https://custom-portal.example.org',
    createdAt: '2026-02-01T12:00:00.000Z',
  };

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  describe('ALE-FE-009: Redirect URIs Management', () => {
    it('should display empty state when no redirect URIs are configured', async () => {
      vi.spyOn(appService, 'getRedirectUris').mockResolvedValue({
        status: 'success',
        data: { redirectUris: [] },
      });

      render(
        <MemoryRouter>
          <RedirectUrisManager applicationId={appId} />
        </MemoryRouter>,
      );

      expect(await screen.findByText(/no redirect uris configured/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /add redirect uri/i })).toBeInTheDocument();
    });

    it('should list configured redirect URIs', async () => {
      vi.spyOn(appService, 'getRedirectUris').mockResolvedValue({
        status: 'success',
        data: { redirectUris: [mockRedirectUri] },
      });

      render(
        <MemoryRouter>
          <RedirectUrisManager applicationId={appId} />
        </MemoryRouter>,
      );

      expect(await screen.findByText(mockRedirectUri.uri)).toBeInTheDocument();
    });

    it('should reject invalid client-side input with validation error', async () => {
      vi.spyOn(appService, 'getRedirectUris').mockResolvedValue({
        status: 'success',
        data: { redirectUris: [] },
      });

      render(
        <MemoryRouter>
          <RedirectUrisManager applicationId={appId} />
        </MemoryRouter>,
      );

      const addBtn = await screen.findByRole('button', { name: /add redirect uri/i });
      fireEvent.click(addBtn);

      const input = screen.getByLabelText(/redirect uri/i);
      // Fragment should be rejected
      fireEvent.change(input, { target: { value: 'https://app.example.com/callback#token' } });

      const submitBtn = screen.getByRole('button', { name: /add uri/i });
      fireEvent.click(submitBtn);

      expect(
        await screen.findByText(/redirect uris must not contain a fragment identifier/i),
      ).toBeInTheDocument();
    });

    it('should successfully add a valid redirect URI', async () => {
      vi.spyOn(appService, 'getRedirectUris').mockResolvedValue({
        status: 'success',
        data: { redirectUris: [] },
      });
      const addSpy = vi.spyOn(appService, 'addRedirectUri').mockResolvedValue({
        status: 'success',
        data: { redirectUri: mockRedirectUri },
      });

      render(
        <MemoryRouter>
          <RedirectUrisManager applicationId={appId} />
        </MemoryRouter>,
      );

      fireEvent.click(await screen.findByRole('button', { name: /add redirect uri/i }));

      const input = screen.getByLabelText(/redirect uri/i);
      fireEvent.change(input, { target: { value: 'https://app.example.com/oauth/callback' } });

      fireEvent.click(screen.getByRole('button', { name: /add uri/i }));

      await waitFor(() => {
        expect(addSpy).toHaveBeenCalledWith(appId, {
          uri: 'https://app.example.com/oauth/callback',
        });
      });

      expect(await screen.findByText('Redirect URI registered successfully.')).toBeInTheDocument();
      expect(screen.getByText(mockRedirectUri.uri)).toBeInTheDocument();
    });

    it('should delete redirect URI after confirmation modal', async () => {
      vi.spyOn(appService, 'getRedirectUris').mockResolvedValue({
        status: 'success',
        data: { redirectUris: [mockRedirectUri] },
      });
      const deleteSpy = vi.spyOn(appService, 'deleteRedirectUri').mockResolvedValue({
        status: 'success',
        data: { message: 'Deleted' },
      });

      render(
        <MemoryRouter>
          <RedirectUrisManager applicationId={appId} />
        </MemoryRouter>,
      );

      expect(await screen.findByText(mockRedirectUri.uri)).toBeInTheDocument();

      const deleteIconBtn = screen.getByTitle(/delete redirect uri/i);
      fireEvent.click(deleteIconBtn);

      // Confirmation modal
      expect(screen.getByText(/remove redirect uri\?/i)).toBeInTheDocument();
      const confirmRemoveBtn = screen.getByRole('button', { name: /^remove$/i });
      fireEvent.click(confirmRemoveBtn);

      await waitFor(() => {
        expect(deleteSpy).toHaveBeenCalledWith(appId, mockRedirectUri.id);
      });

      expect(await screen.findByText('Redirect URI removed successfully.')).toBeInTheDocument();
    });
  });

  describe('ALE-FE-010: Allowed Origins Management', () => {
    it('should display empty state when no origins are configured', async () => {
      vi.spyOn(appService, 'getAllowedOrigins').mockResolvedValue({
        status: 'success',
        data: { allowedOrigins: [] },
      });

      render(
        <MemoryRouter>
          <AllowedOriginsManager applicationId={appId} />
        </MemoryRouter>,
      );

      expect(await screen.findByText(/no allowed origins configured/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /add origin/i })).toBeInTheDocument();
    });

    it('should reject origin containing a path', async () => {
      vi.spyOn(appService, 'getAllowedOrigins').mockResolvedValue({
        status: 'success',
        data: { allowedOrigins: [] },
      });

      render(
        <MemoryRouter>
          <AllowedOriginsManager applicationId={appId} />
        </MemoryRouter>,
      );

      fireEvent.click(await screen.findByRole('button', { name: /add origin/i }));

      const input = screen.getByLabelText(/origin/i);
      fireEvent.change(input, { target: { value: 'https://app.example.com/oauth/callback' } });

      fireEvent.click(screen.getByRole('button', { name: /^add origin$/i }));

      expect(
        await screen.findByText(/allowed origin must not contain a path/i),
      ).toBeInTheDocument();
    });

    it('should successfully add a valid allowed origin', async () => {
      vi.spyOn(appService, 'getAllowedOrigins').mockResolvedValue({
        status: 'success',
        data: { allowedOrigins: [] },
      });
      const addSpy = vi.spyOn(appService, 'addAllowedOrigin').mockResolvedValue({
        status: 'success',
        data: { allowedOrigin: mockAllowedOrigin },
      });

      render(
        <MemoryRouter>
          <AllowedOriginsManager applicationId={appId} />
        </MemoryRouter>,
      );

      fireEvent.click(await screen.findByRole('button', { name: /add origin/i }));

      const input = screen.getByLabelText(/origin/i);
      fireEvent.change(input, { target: { value: 'https://app.example.com' } });

      fireEvent.click(screen.getByRole('button', { name: /^add origin$/i }));

      await waitFor(() => {
        expect(addSpy).toHaveBeenCalledWith(appId, { origin: 'https://app.example.com' });
      });

      expect(await screen.findByText('Allowed origin registered successfully.')).toBeInTheDocument();
      expect(screen.getByText(mockAllowedOrigin.origin)).toBeInTheDocument();
    });

    it('should delete allowed origin after confirmation modal', async () => {
      vi.spyOn(appService, 'getAllowedOrigins').mockResolvedValue({
        status: 'success',
        data: { allowedOrigins: [mockAllowedOrigin] },
      });
      const deleteSpy = vi.spyOn(appService, 'deleteAllowedOrigin').mockResolvedValue({
        status: 'success',
        data: { message: 'Deleted' },
      });

      render(
        <MemoryRouter>
          <AllowedOriginsManager applicationId={appId} />
        </MemoryRouter>,
      );

      expect(await screen.findByText(mockAllowedOrigin.origin)).toBeInTheDocument();

      const deleteIconBtn = screen.getByTitle(/delete allowed origin/i);
      fireEvent.click(deleteIconBtn);

      expect(screen.getByText(/remove allowed origin\?/i)).toBeInTheDocument();
      const confirmRemoveBtn = screen.getByRole('button', { name: /^remove$/i });
      fireEvent.click(confirmRemoveBtn);

      await waitFor(() => {
        expect(deleteSpy).toHaveBeenCalledWith(appId, mockAllowedOrigin.id);
      });

      expect(await screen.findByText('Allowed origin removed successfully.')).toBeInTheDocument();
    });
  });

  describe('Standalone Route Pages', () => {
    it('should render RedirectUrisPage with application context', async () => {
      vi.spyOn(appService, 'getApplication').mockResolvedValue({
        status: 'success',
        data: { application: mockApp },
      });
      vi.spyOn(appService, 'getRedirectUris').mockResolvedValue({
        status: 'success',
        data: { redirectUris: [mockRedirectUri] },
      });

      render(
        <MemoryRouter initialEntries={['/organizations/acme/applications/app_123/redirect-uris']}>
          <Routes>
            <Route
              path="/organizations/:idOrSlug/applications/:applicationId/redirect-uris"
              element={<RedirectUrisPage />}
            />
          </Routes>
        </MemoryRouter>,
      );

      expect(await screen.findByText(/acme web client · redirect uris/i)).toBeInTheDocument();
      expect(await screen.findByText(mockRedirectUri.uri)).toBeInTheDocument();
    });

    it('should render AllowedOriginsPage with application context', async () => {
      vi.spyOn(appService, 'getApplication').mockResolvedValue({
        status: 'success',
        data: { application: mockApp },
      });
      vi.spyOn(appService, 'getAllowedOrigins').mockResolvedValue({
        status: 'success',
        data: { allowedOrigins: [mockAllowedOrigin] },
      });

      render(
        <MemoryRouter initialEntries={['/organizations/acme/applications/app_123/allowed-origins']}>
          <Routes>
            <Route
              path="/organizations/:idOrSlug/applications/:applicationId/allowed-origins"
              element={<AllowedOriginsPage />}
            />
          </Routes>
        </MemoryRouter>,
      );

      expect(await screen.findByText(/acme web client · allowed origins/i)).toBeInTheDocument();
      expect(await screen.findByText(mockAllowedOrigin.origin)).toBeInTheDocument();
    });
  });
});
