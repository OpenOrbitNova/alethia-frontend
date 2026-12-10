import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { AppLayout } from '../../src/layouts/AppLayout';
import { DashboardPage } from '../../src/features/dashboard/pages/DashboardPage';
import { ApplicationsListPage } from '../../src/features/applications/pages/ApplicationsListPage';
import { AuthContext, AuthContextType } from '../../src/features/authentication/context/AuthContext';
import { WorkspaceContext, WorkspaceContextType } from '../../src/features/organizations/context/WorkspaceContext';
import * as orgService from '../../src/features/organizations/services/organizationService';
import * as appService from '../../src/features/applications/services/applicationService';

describe('Portal Layout, Workspace Switcher, Sidebar & Navigation', () => {
  const mockUser = {
    id: 'user_123',
    email: 'admin@alethia.dev',
    displayName: 'Faizan Khan',
    username: 'faizan',
    status: 'ACTIVE',
  };

  const mockOrgs: orgService.OrganizationListItem[] = [
    {
      organization: {
        id: 'org_1',
        name: 'Acme Corporation',
        slug: 'acme-corp',
        ownerId: 'user_123',
        status: 'ACTIVE',
        createdAt: '2026-01-01',
        updatedAt: '2026-01-01',
      },
      role: 'OWNER',
    },
    {
      organization: {
        id: 'org_2',
        name: 'Beta Global',
        slug: 'beta-global',
        ownerId: 'user_123',
        status: 'ACTIVE',
        createdAt: '2026-01-01',
        updatedAt: '2026-01-01',
      },
      role: 'ADMIN',
    },
  ];

  const mockApps: appService.ApplicationDto[] = [
    {
      id: 'app_1',
      organizationId: 'org_1',
      name: 'Acme Web Client',
      slug: 'acme-web-client',
      description: 'Production frontend web client',
      clientId: 'alethia_app_11112222',
      status: 'ACTIVE',
      authMethods: ['PASSWORD', 'GOOGLE'],
      createdAt: '2026-01-01',
      updatedAt: '2026-01-01',
    },
    {
      id: 'app_2',
      organizationId: 'org_1',
      name: 'Mobile Gateway',
      slug: 'mobile-gateway',
      description: 'iOS & Android native client',
      clientId: 'alethia_app_33334444',
      status: 'ACTIVE',
      authMethods: ['PASSWORD'],
      createdAt: '2026-01-02',
      updatedAt: '2026-01-02',
    },
  ];

  const mockLogout = vi.fn().mockResolvedValue(undefined);
  const mockSwitchOrganization = vi.fn();
  const mockCreateOrganization = vi.fn();

  const mockAuthContext: AuthContextType = {
    user: mockUser,
    session: { sessionId: 'ses_123', expiresAt: '2026-12-31' },
    isAuthenticated: true,
    isLoading: false,
    login: vi.fn(),
    logout: mockLogout,
    refreshUser: vi.fn(),
    setSessionData: vi.fn(),
  };

  const mockWorkspaceContext: WorkspaceContextType = {
    organizations: mockOrgs,
    currentOrganization: mockOrgs[0].organization,
    currentRole: 'OWNER',
    isLoading: false,
    switchOrganization: mockSwitchOrganization,
    createOrganization: mockCreateOrganization,
    refreshOrganizations: vi.fn(),
  };

  const renderWithContext = (ui: React.ReactElement, initialRoute = '/dashboard', customWorkspace = mockWorkspaceContext) => {
    return render(
      <AuthContext.Provider value={mockAuthContext}>
        <WorkspaceContext.Provider value={customWorkspace}>
          <MemoryRouter initialEntries={[initialRoute]}>
            <Routes>
              <Route element={<AppLayout />}>
                <Route path="/dashboard" element={ui} />
                <Route path="/applications" element={<ApplicationsListPage />} />
                <Route path="/organizations/:idOrSlug/applications" element={<ApplicationsListPage />} />
                <Route path="/members" element={<div>Members Page Content</div>} />
                <Route path="/audit-logs" element={<div>Audit Logs Page Content</div>} />
                <Route path="/integration-guide" element={<div>Integration Guide Content</div>} />
                <Route path="/settings/security" element={<div>Security Settings Content</div>} />
              </Route>
              <Route path="/login" element={<div>Login Page</div>} />
            </Routes>
          </MemoryRouter>
        </WorkspaceContext.Provider>
      </AuthContext.Provider>,
    );
  };

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  describe('Static Header & Sidebar Layout', () => {
    it('renders the static top header containing the Alethia brand name', () => {
      renderWithContext(<div>Child</div>, '/dashboard');

      // Static header branding & badge
      expect(screen.getAllByText('Alethia').length).toBeGreaterThanOrEqual(1);
      expect(screen.getByText(/identity & access management/i)).toBeInTheDocument();
    });

    it('renders sidebar with Dashboard, Applications, Members, Audit Logs, Integration Guide, Settings, and removes Organizations tab', () => {
      renderWithContext(<div>Child</div>, '/dashboard');

      // Sidebar navigation items
      expect(screen.getByRole('link', { name: /dashboard/i })).toBeInTheDocument();
      expect(screen.getByRole('link', { name: /applications/i })).toBeInTheDocument();
      expect(screen.getByRole('link', { name: /members/i })).toBeInTheDocument();
      expect(screen.getByRole('link', { name: /audit logs/i })).toBeInTheDocument();
      expect(screen.getByRole('link', { name: /integration guide/i })).toBeInTheDocument();
      expect(screen.getByRole('link', { name: /settings/i })).toBeInTheDocument();

      // Organization tab must NOT be in sidebar navigation links
      expect(screen.queryByRole('link', { name: /^organizations$/i })).not.toBeInTheDocument();

      // Bottom user info
      expect(screen.getByText('Faizan Khan')).toBeInTheDocument();
      expect(screen.getByText('admin@alethia.dev')).toBeInTheDocument();

      // Sign out button
      expect(screen.getByRole('button', { name: /sign out/i })).toBeInTheDocument();
    });

    it('renders the Alexandria-style workspace selector in the sidebar and switches workspace on click', async () => {
      renderWithContext(<div>Child</div>, '/dashboard');

      // Active Workspace label & button
      expect(screen.getByText(/active workspace/i)).toBeInTheDocument();
      const switcherBtn = screen.getByRole('button', { name: /switch active workspace/i });
      expect(switcherBtn).toBeInTheDocument();
      expect(screen.getAllByText('Acme Corporation').length).toBeGreaterThanOrEqual(1);

      // Open dropdown
      fireEvent.click(switcherBtn);

      // Check dropdown options
      expect(screen.getByText('Beta Global')).toBeInTheDocument();
      expect(screen.getByText('Create Organization')).toBeInTheDocument();

      // Click Beta Global
      fireEvent.click(screen.getByText('Beta Global'));
      expect(mockSwitchOrganization).toHaveBeenCalledWith('beta-global');
    });

    it('triggers logout and redirects to login when Sign Out is clicked', async () => {
      renderWithContext(<div>Child</div>, '/dashboard');

      const logoutBtn = screen.getByRole('button', { name: /sign out/i });
      fireEvent.click(logoutBtn);

      await waitFor(() => {
        expect(mockLogout).toHaveBeenCalledTimes(1);
        expect(screen.getByText('Login Page')).toBeInTheDocument();
      });
    });
  });

  describe('Dashboard Page Workspace Details', () => {
    it('displays the active organization details on the dashboard', async () => {
      renderWithContext(<DashboardPage />, '/dashboard');

      await waitFor(() => {
        expect(screen.getAllByText('Acme Corporation').length).toBeGreaterThanOrEqual(1);
        expect(screen.getAllByText('/acme-corp').length).toBeGreaterThanOrEqual(1);
        expect(screen.getAllByText('Owner').length).toBeGreaterThanOrEqual(1);
        expect(screen.getByText('org_1')).toBeInTheDocument();
        expect(screen.getByText('View Applications')).toBeInTheDocument();
        expect(screen.getByText('Manage Members')).toBeInTheDocument();
        expect(screen.getByText('View Audit Trail')).toBeInTheDocument();
      });
    });
  });

  describe('Alexandria-Style Applications Page Layout', () => {
    it('renders Alexandria bucket-style title, subtitle, search bar, +create button without duplicate org dropdown', async () => {
      vi.spyOn(appService, 'getApplications').mockResolvedValue({
        status: 'success',
        data: { applications: mockApps },
      });

      renderWithContext(<ApplicationsListPage />, '/applications');

      // Title & Subtitle
      expect(screen.getByRole('heading', { level: 1, name: 'Applications' })).toBeInTheDocument();
      expect(screen.getByText(/multi-tenant oauth2 and openid connect client applications/i)).toBeInTheDocument();

      // Search input & Create Application button
      expect(screen.getByPlaceholderText(/search applications/i)).toBeInTheDocument();
      expect(screen.getByRole('link', { name: /create application/i })).toBeInTheDocument();

      // Organization selector dropdown must NOT be on the page
      expect(screen.queryByLabelText(/select organization/i)).not.toBeInTheDocument();

      // Applications rendered in Alexandria bucket format
      await waitFor(() => {
        expect(screen.getByText('Acme Web Client')).toBeInTheDocument();
        expect(screen.getByText('alethia_app_11112222')).toBeInTheDocument();
        expect(screen.getByText('Mobile Gateway')).toBeInTheDocument();
        expect(screen.getByText('alethia_app_33334444')).toBeInTheDocument();
        expect(screen.getAllByText(/configure app/i).length).toBe(2);
      });
    });

    it('filters applications dynamically when searching by name', async () => {
      vi.spyOn(appService, 'getApplications').mockResolvedValue({
        status: 'success',
        data: { applications: mockApps },
      });

      renderWithContext(<ApplicationsListPage />, '/applications');

      const searchInput = await screen.findByPlaceholderText(/search applications/i);

      // Search for 'mobile'
      fireEvent.change(searchInput, { target: { value: 'mobile' } });

      await waitFor(() => {
        expect(screen.getByText('Mobile Gateway')).toBeInTheDocument();
        expect(screen.queryByText('Acme Web Client')).not.toBeInTheDocument();
      });

      // Clear search
      const clearBtn = screen.getByRole('button', { name: /clear search/i });
      fireEvent.click(clearBtn);

      await waitFor(() => {
        expect(screen.getByText('Acme Web Client')).toBeInTheDocument();
        expect(screen.getByText('Mobile Gateway')).toBeInTheDocument();
      });
    });
  });
});
