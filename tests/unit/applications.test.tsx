import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { ApplicationsListPage } from '../../src/features/applications/pages/ApplicationsListPage';
import { CreateApplicationPage } from '../../src/features/applications/pages/CreateApplicationPage';
import { ApplicationDetailPage } from '../../src/features/applications/pages/ApplicationDetailPage';
import * as appService from '../../src/features/applications/services/applicationService';
import { ApiClientError } from '../../src/services/apiClient';

describe('Epic 6: Frontend Applications UI (ALE-FE-007 & ALE-FE-008)', () => {
  const mockApplication: appService.ApplicationDto = {
    id: 'app_123',
    organizationId: 'org_123',
    name: 'Acme Web Client',
    slug: 'acme-web-client',
    description: 'Main production frontend',
    clientId: 'alethia_app_123456789012345678901234',
    status: 'ACTIVE',
    authMethods: ['PASSWORD', 'GOOGLE'],
    createdAt: '2026-02-01T12:00:00.000Z',
    updatedAt: '2026-02-01T12:00:00.000Z',
  };

  const createStorageMock = () => {
    let store: Record<string, string> = {};
    return {
      getItem: vi.fn((key: string) => store[key] ?? null),
      setItem: vi.fn((key: string, value: string) => {
        store[key] = value.toString();
      }),
      clear: vi.fn(() => {
        store = {};
      }),
      removeItem: vi.fn((key: string) => {
        delete store[key];
      }),
    };
  };

  beforeEach(() => {
    vi.restoreAllMocks();
    const localMock = createStorageMock();
    const sessionMock = createStorageMock();
    Object.defineProperty(window, 'localStorage', { value: localMock, writable: true, configurable: true });
    Object.defineProperty(window, 'sessionStorage', { value: sessionMock, writable: true, configurable: true });
    Object.assign(navigator, {
      clipboard: {
        writeText: vi.fn().mockResolvedValue(undefined),
      },
    });
  });

  describe('ALE-FE-007: Create Application UI (/organizations/:idOrSlug/applications/new)', () => {
    const renderCreatePage = () =>
      render(
        <MemoryRouter initialEntries={['/organizations/acme-org/applications/new']}>
          <Routes>
            <Route
              path="/organizations/:idOrSlug/applications/new"
              element={<CreateApplicationPage />}
            />
            <Route
              path="/organizations/:idOrSlug/applications"
              element={<div>Applications List Page</div>}
            />
          </Routes>
        </MemoryRouter>,
      );

    it('should render form fields and default Password authentication method', () => {
      renderCreatePage();

      expect(screen.getByRole('heading', { name: /create application/i })).toBeInTheDocument();
      expect(screen.getByLabelText(/application name/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/description/i)).toBeInTheDocument();

      const passwordCheckbox = screen.getByLabelText(/password authentication/i);
      expect(passwordCheckbox).toBeChecked();
    });

    it('should show validation error when submitting name shorter than 2 characters', async () => {
      renderCreatePage();

      const nameInput = screen.getByLabelText(/application name/i);
      fireEvent.change(nameInput, { target: { value: 'a' } });

      const submitBtn = screen.getByRole('button', { name: /create application/i });
      fireEvent.click(submitBtn);

      expect(
        await screen.findByText(/application name must be at least 2 characters/i),
      ).toBeInTheDocument();
    });

    it('should display one-time credentials modal upon successful creation with copy and acknowledgment flow', async () => {
      const mockSecret = 'alethia_sec_99998888777766665555444433332222';
      vi.spyOn(appService, 'createApplication').mockResolvedValue({
        status: 'success',
        data: {
          application: mockApplication,
          credentials: {
            clientId: mockApplication.clientId,
            clientSecret: mockSecret,
          },
        },
      });

      renderCreatePage();

      fireEvent.change(screen.getByLabelText(/application name/i), {
        target: { value: 'Acme Web Client' },
      });
      fireEvent.change(screen.getByLabelText(/description/i), {
        target: { value: 'Production client' },
      });

      const submitBtn = screen.getByRole('button', { name: /create application/i });
      fireEvent.click(submitBtn);

      // Verify modal appears
      expect(await screen.findByText(/application created!/i)).toBeInTheDocument();
      expect(screen.getByText(/save your client secret immediately!/i)).toBeInTheDocument();
      expect(screen.getByDisplayValue(mockApplication.clientId)).toBeInTheDocument();
      expect(screen.getByDisplayValue(mockSecret)).toBeInTheDocument();

      // Ensure secret is never saved to localStorage or sessionStorage
      expect(localStorage.getItem('clientSecret')).toBeNull();
      expect(sessionStorage.getItem('clientSecret')).toBeNull();

      // Continue button should be disabled before acknowledgment
      const continueBtn = screen.getByRole('button', { name: /continue to dashboard/i });
      expect(continueBtn).toBeDisabled();

      // Check acknowledgment
      const ackCheckbox = screen.getByRole('checkbox', {
        name: /i have securely copied and saved this client secret/i,
      });
      fireEvent.click(ackCheckbox);
      expect(continueBtn).not.toBeDisabled();

      // Click Continue to navigate
      fireEvent.click(continueBtn);

      expect(await screen.findByText('Applications List Page')).toBeInTheDocument();
    });
  });

  describe('ALE-FE-008: Applications Dashboard (/organizations/:idOrSlug/applications)', () => {
    const renderListPage = () =>
      render(
        <MemoryRouter initialEntries={['/organizations/acme-org/applications']}>
          <Routes>
            <Route
              path="/organizations/:idOrSlug/applications"
              element={<ApplicationsListPage />}
            />
          </Routes>
        </MemoryRouter>,
      );

    it('should display empty state when organization has no applications', async () => {
      vi.spyOn(appService, 'getApplications').mockResolvedValue({
        status: 'success',
        data: { applications: [] },
      });

      renderListPage();

      expect(await screen.findByText(/no applications yet/i)).toBeInTheDocument();
      expect(screen.getAllByRole('link', { name: /create application/i }).length).toBeGreaterThan(0);
    });

    it('should display list of applications with badges and client ID', async () => {
      vi.spyOn(appService, 'getApplications').mockResolvedValue({
        status: 'success',
        data: { applications: [mockApplication] },
      });

      renderListPage();

      expect(await screen.findByText('Acme Web Client')).toBeInTheDocument();
      expect(screen.getByText('ACTIVE')).toBeInTheDocument();
      expect(screen.getByText(mockApplication.clientId)).toBeInTheDocument();
      expect(screen.getByText(/2 methods/i)).toBeInTheDocument();
    });

    it('should display API error message when fetching fails', async () => {
      vi.spyOn(appService, 'getApplications').mockRejectedValue(
        new ApiClientError('Failed to fetch applications', 'FETCH_ERROR', 500),
      );

      renderListPage();

      expect(await screen.findByText(/failed to fetch applications/i)).toBeInTheDocument();
    });
  });

  describe('ALE-FE-008: Application Detail Page (/organizations/:idOrSlug/applications/:applicationId)', () => {
    const renderDetailPage = () =>
      render(
        <MemoryRouter initialEntries={['/organizations/acme-org/applications/app_123']}>
          <Routes>
            <Route
              path="/organizations/:idOrSlug/applications/:applicationId"
              element={<ApplicationDetailPage />}
            />
            <Route
              path="/organizations/:idOrSlug/applications"
              element={<div>Applications List Page</div>}
            />
          </Routes>
        </MemoryRouter>,
      );

    it('should render application details across overview and credentials tabs', async () => {
      vi.spyOn(appService, 'getApplication').mockResolvedValue({
        status: 'success',
        data: { application: mockApplication },
      });

      renderDetailPage();

      expect(await screen.findByRole('heading', { name: 'Acme Web Client' })).toBeInTheDocument();
      expect(screen.getByText('/acme-web-client')).toBeInTheDocument();
      expect(screen.getAllByText(mockApplication.clientId).length).toBeGreaterThan(0);

      // Switch to Credentials tab
      const credentialsTab = screen.getByRole('button', { name: /credentials/i });
      fireEvent.click(credentialsTab);

      expect(screen.getByText(/client secret is confidential/i)).toBeInTheDocument();
      expect(screen.getByText(/argon2id/i)).toBeInTheDocument();
    });

    it('should allow updating application settings', async () => {
      vi.spyOn(appService, 'getApplication').mockResolvedValue({
        status: 'success',
        data: { application: mockApplication },
      });

      const updatedApp = {
        ...mockApplication,
        name: 'Updated Acme App',
        description: 'Updated description',
      };
      const updateSpy = vi.spyOn(appService, 'updateApplication').mockResolvedValue({
        status: 'success',
        data: { application: updatedApp },
      });

      renderDetailPage();

      await screen.findByRole('heading', { name: 'Acme Web Client' });

      // Click Settings tab
      fireEvent.click(screen.getByRole('button', { name: /settings/i }));

      const nameInput = screen.getByDisplayValue('Acme Web Client');
      fireEvent.change(nameInput, { target: { value: 'Updated Acme App' } });

      const saveBtn = screen.getByRole('button', { name: /save changes/i });
      fireEvent.click(saveBtn);

      await waitFor(() => {
        expect(updateSpy).toHaveBeenCalledWith('app_123', expect.objectContaining({
          name: 'Updated Acme App',
        }));
      });

      expect(
        await screen.findByText(/application configuration updated successfully/i),
      ).toBeInTheDocument();
    });

    it('should allow deactivating application through confirmation modal', async () => {
      vi.spyOn(appService, 'getApplication').mockResolvedValue({
        status: 'success',
        data: { application: mockApplication },
      });
      const deleteSpy = vi.spyOn(appService, 'deleteApplication').mockResolvedValue({
        status: 'success',
        data: { message: 'Application deleted successfully' },
      });

      renderDetailPage();

      await screen.findByRole('heading', { name: 'Acme Web Client' });

      // Click Settings tab
      fireEvent.click(screen.getByRole('button', { name: /settings/i }));

      // Click Deactivate button in danger zone
      const deactivateBtn = screen.getByRole('button', { name: /deactivate application/i });
      fireEvent.click(deactivateBtn);

      // Modal appears
      expect(screen.getByText(/deactivate application\?/i)).toBeInTheDocument();

      const modalConfirmBtn = screen.getAllByRole('button', { name: /deactivate/i }).slice(-1)[0];
      fireEvent.click(modalConfirmBtn);

      await waitFor(() => {
        expect(deleteSpy).toHaveBeenCalledWith('app_123');
      });

      expect(await screen.findByText('Applications List Page')).toBeInTheDocument();
    });
  });
});
