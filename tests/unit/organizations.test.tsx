import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { BrowserRouter, MemoryRouter, Routes, Route } from 'react-router-dom';
import { OrganizationListPage } from '../../src/features/organizations/pages/OrganizationListPage';
import { CreateOrganizationPage } from '../../src/features/organizations/pages/CreateOrganizationPage';
import { OrganizationDashboardPage } from '../../src/features/organizations/pages/OrganizationDashboardPage';
import * as orgService from '../../src/features/organizations/services/organizationService';
import { AuthProvider } from '../../src/features/authentication/context/AuthContext';
import { ApiClientError } from '../../src/services/apiClient';

describe('Epic 4: Frontend Organization Management (ALE-FE-003, ALE-FE-004, ALE-FE-005)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  describe('ALE-FE-003: Organization List (/organizations)', () => {
    it('should render loading state initially', () => {
      vi.spyOn(orgService, 'getOrganizations').mockReturnValue(new Promise(() => {}));

      render(
        <BrowserRouter>
          <AuthProvider>
            <OrganizationListPage />
          </AuthProvider>
        </BrowserRouter>,
      );

      expect(screen.getByText(/Loading organizations/i)).toBeInTheDocument();
    });

    it('should render empty state when user has no organizations', async () => {
      vi.spyOn(orgService, 'getOrganizations').mockResolvedValue({
        status: 'success',
        data: { organizations: [] },
      });

      render(
        <BrowserRouter>
          <AuthProvider>
            <OrganizationListPage />
          </AuthProvider>
        </BrowserRouter>,
      );

      await waitFor(() => {
        expect(screen.getByText(/No organizations found/i)).toBeInTheDocument();
        expect(screen.getByText(/You don't belong to any organizations yet/i)).toBeInTheDocument();
        expect(screen.getAllByRole('link', { name: /create organization/i })).toHaveLength(2);
      });
    });

    it('should render organizations list with role badges and owner distinction', async () => {
      vi.spyOn(orgService, 'getOrganizations').mockResolvedValue({
        status: 'success',
        data: {
          organizations: [
            {
              organization: {
                id: 'org_1',
                name: 'Acme Technologies',
                slug: 'acme-technologies',
                description: 'Primary tech tenant',
                ownerId: 'usr_1',
                status: 'ACTIVE',
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
              },
              role: 'OWNER',
            },
            {
              organization: {
                id: 'org_2',
                name: 'Beta Labs',
                slug: 'beta-labs',
                description: 'Research workspace',
                ownerId: 'usr_2',
                status: 'ACTIVE',
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
              },
              role: 'DEVELOPER',
            },
          ],
        },
      });

      render(
        <BrowserRouter>
          <AuthProvider>
            <OrganizationListPage />
          </AuthProvider>
        </BrowserRouter>,
      );

      await waitFor(() => {
        expect(screen.getByText('Acme Technologies')).toBeInTheDocument();
        expect(screen.getByText('Beta Labs')).toBeInTheDocument();
        expect(screen.getByText('Owner')).toBeInTheDocument();
        expect(screen.getByText('Developer')).toBeInTheDocument();
      });
    });

    it('should display error message on API failure', async () => {
      vi.spyOn(orgService, 'getOrganizations').mockRejectedValue(
        new ApiClientError('Failed to fetch tenant list', 'REQUEST_FAILED', 500),
      );

      render(
        <BrowserRouter>
          <AuthProvider>
            <OrganizationListPage />
          </AuthProvider>
        </BrowserRouter>,
      );

      await waitFor(() => {
        expect(screen.getByText(/Failed to fetch tenant list/i)).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /try again/i })).toBeInTheDocument();
      });
    });
  });

  describe('ALE-FE-004: Create Organization (/organizations/new)', () => {
    it('should validate required organization name before submission', async () => {
      render(
        <BrowserRouter>
          <CreateOrganizationPage />
        </BrowserRouter>,
      );

      const submitBtn = screen.getByRole('button', { name: /create workspace/i });
      fireEvent.click(submitBtn);

      expect(await screen.findByText('Organization name is required')).toBeInTheDocument();
    });

    it('should auto-derive slug from name and allow custom slug input', async () => {
      render(
        <BrowserRouter>
          <CreateOrganizationPage />
        </BrowserRouter>,
      );

      const nameInput = screen.getByPlaceholderText('Acme Technologies');
      const slugInput = screen.getByPlaceholderText('acme-technologies');

      fireEvent.change(nameInput, { target: { value: 'Globex Corporation' } });
      expect(slugInput).toHaveValue('globex-corporation');

      fireEvent.change(slugInput, { target: { value: 'globex-custom' } });
      expect(slugInput).toHaveValue('globex-custom');
    });

    it('should submit valid organization data without sending ownerId', async () => {
      const createSpy = vi.spyOn(orgService, 'createOrganization').mockResolvedValue({
        status: 'success',
        data: {
          organization: {
            id: 'org_new',
            name: 'New Workspace',
            slug: 'new-workspace',
            ownerId: 'usr_me',
            status: 'ACTIVE',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
          role: 'OWNER',
        },
      });

      render(
        <BrowserRouter>
          <CreateOrganizationPage />
        </BrowserRouter>,
      );

      const nameInput = screen.getByPlaceholderText('Acme Technologies');
      const descInput = screen.getByPlaceholderText(/Workspace for production applications/i);
      const submitBtn = screen.getByRole('button', { name: /create workspace/i });

      fireEvent.change(nameInput, { target: { value: 'New Workspace' } });
      fireEvent.change(descInput, { target: { value: 'A custom description' } });
      fireEvent.click(submitBtn);

      await waitFor(() => {
        expect(createSpy).toHaveBeenCalledWith({
          name: 'New Workspace',
          slug: 'new-workspace',
          description: 'A custom description',
        });
        // Strict verification: ownerId must NEVER be sent
        expect(createSpy).not.toHaveBeenCalledWith(
          expect.objectContaining({ ownerId: expect.anything() }),
        );
      });
    });

    it('should handle duplicate slug conflict gracefully', async () => {
      vi.spyOn(orgService, 'createOrganization').mockRejectedValue(
        new ApiClientError(
          'An organization with this slug already exists',
          'ORGANIZATION_SLUG_CONFLICT',
          409,
        ),
      );

      render(
        <BrowserRouter>
          <CreateOrganizationPage />
        </BrowserRouter>,
      );

      const nameInput = screen.getByPlaceholderText('Acme Technologies');
      const submitBtn = screen.getByRole('button', { name: /create workspace/i });

      fireEvent.change(nameInput, { target: { value: 'Duplicate Org' } });
      fireEvent.click(submitBtn);

      await waitFor(() => {
        expect(
          screen.getByText(/This organization slug is already taken. Please choose another./i),
        ).toBeInTheDocument();
      });
    });
  });

  describe('ALE-FE-005: Organization Dashboard (/organizations/:idOrSlug)', () => {
    it('should render organization details and user role when authorized', async () => {
      vi.spyOn(orgService, 'getOrganization').mockResolvedValue({
        status: 'success',
        data: {
          organization: {
            id: '672b1234567890abcdef9999',
            name: 'Acme Global Workspace',
            slug: 'acme-global',
            description: 'Core production tenant',
            ownerId: 'usr_1',
            status: 'ACTIVE',
            createdAt: new Date('2026-01-01').toISOString(),
            updatedAt: new Date('2026-01-01').toISOString(),
          },
          role: 'OWNER',
        },
      });

      render(
        <MemoryRouter initialEntries={['/organizations/acme-global']}>
          <Routes>
            <Route path="/organizations/:idOrSlug" element={<OrganizationDashboardPage />} />
          </Routes>
        </MemoryRouter>,
      );

      await waitFor(() => {
        expect(screen.getAllByText('Acme Global Workspace').length).toBeGreaterThanOrEqual(1);
        expect(screen.getByText('/acme-global')).toBeInTheDocument();
        expect(screen.getAllByText('Owner').length).toBeGreaterThanOrEqual(1);
        expect(screen.getByText('672b1234567890abcdef9999')).toBeInTheDocument();
        expect(screen.getByText('Core production tenant')).toBeInTheDocument();
        expect(screen.getByText('Overview')).toBeInTheDocument();
        expect(screen.getByText('Members')).toBeInTheDocument();
        expect(screen.queryByText('Applications')).not.toBeInTheDocument();
      });
    });

    it('TENANT ISOLATION: should display Access Denied banner when user is not a member (403)', async () => {
      vi.spyOn(orgService, 'getOrganization').mockRejectedValue(
        new ApiClientError('You do not have access to this organization', 'AUTHORIZATION_ERROR', 403),
      );

      render(
        <MemoryRouter initialEntries={['/organizations/restricted-tenant']}>
          <Routes>
            <Route path="/organizations/:idOrSlug" element={<OrganizationDashboardPage />} />
          </Routes>
        </MemoryRouter>,
      );

      await waitFor(() => {
        expect(screen.getByText(/Tenant Access Denied/i)).toBeInTheDocument();
        expect(
          screen.getByText(/Access Denied: You are not a member of this organization workspace./i),
        ).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /Return to Your Organizations/i })).toBeInTheDocument();
      });
    });
  });
});

