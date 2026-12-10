import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { BrowserRouter, MemoryRouter, Route, Routes } from 'react-router-dom';
import { ApplicationUsersPage } from '../../src/features/applications/pages/ApplicationUsersPage';
import { ApplicationUsersManager } from '../../src/features/applications/components/ApplicationUsersManager';
import { ApplicationDetailPage } from '../../src/features/applications/pages/ApplicationDetailPage';
import * as applicationUsersService from '../../src/features/applications/services/applicationUsersService';
import * as applicationService from '../../src/features/applications/services/applicationService';
import * as authService from '../../src/features/authentication/services/authService';
import { AuthProvider } from '../../src/features/authentication/context/AuthContext';
import { ApiClientError } from '../../src/services/apiClient';

describe('Epic 23: Application Users UI (ALE-FE-025)', () => {
  const mockApplicationId = 'app_analytics_001';
  const mockOrgSlug = 'acme-corp';

  const mockApp: applicationService.ApplicationDto = {
    id: mockApplicationId,
    name: 'Analytics Dashboard',
    slug: 'analytics-dashboard',
    clientId: 'alethia_client_xyz',
    status: 'ACTIVE',
    organizationId: 'org_123',
    authMethods: ['PASSWORD', 'GOOGLE'],
    createdAt: '2026-10-01T00:00:00Z',
    updatedAt: '2026-10-01T00:00:00Z',
  };

  const mockUsersList: applicationUsersService.ApplicationUser[] = [
    {
      userId: 'usr_u1',
      displayName: 'Alice Johnson',
      email: 'alice@acme.com',
      status: 'ACTIVE',
      firstLoginAt: '2026-10-05T08:00:00Z',
      lastLoginAt: '2026-11-06T15:30:00Z',
      activeSessionCount: 2,
    },
    {
      userId: 'usr_u2',
      displayName: 'Bob Smith',
      email: 'bob@acme.com',
      status: 'ACTIVE',
      firstLoginAt: '2026-10-10T11:00:00Z',
      lastLoginAt: '2026-11-05T12:00:00Z',
      activeSessionCount: 0,
    },
  ];

  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(authService, 'getMe').mockResolvedValue({
      status: 'success',
      data: {
        user: { id: 'usr_admin', email: 'admin@acme.com', status: 'ACTIVE', displayName: 'Admin' },
        session: { sessionId: 'ses_1', expiresAt: '2026-11-07T10:00:00Z' },
      },
    });
    vi.spyOn(applicationService, 'getApplication').mockResolvedValue({
      status: 'success',
      data: { application: mockApp },
    });
    vi.spyOn(applicationUsersService, 'getApplicationUsers').mockResolvedValue({
      data: mockUsersList,
      pagination: {
        page: 1,
        limit: 10,
        total: 2,
        totalPages: 1,
      },
    });
  });

  it('renders application users table with safe user identity fields, status, and active session count', async () => {
    render(
      <BrowserRouter>
        <AuthProvider>
          <ApplicationUsersManager applicationId={mockApplicationId} />
        </AuthProvider>
      </BrowserRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText('Application Users')).toBeInTheDocument();
      expect(screen.getByText('Alice Johnson')).toBeInTheDocument();
      expect(screen.getByText('alice@acme.com')).toBeInTheDocument();
      expect(screen.getByText('Bob Smith')).toBeInTheDocument();
      expect(screen.getByText('bob@acme.com')).toBeInTheDocument();

      // Active sessions count
      expect(screen.getAllByText('2').length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText('sessions').length).toBe(2);
      expect(screen.getByText('0')).toBeInTheDocument();
      expect(screen.getByText('Total Users:')).toBeInTheDocument();
    });

    // Verify safe fields: no password hashes or tokens exposed
    const textContent = document.body.textContent || '';
    expect(textContent).not.toContain('passwordHash');
    expect(textContent).not.toContain('refreshToken');
    expect(textContent).not.toContain('clientSecret');
  });

  it('filters users using the client-side search input', async () => {
    render(
      <BrowserRouter>
        <AuthProvider>
          <ApplicationUsersManager applicationId={mockApplicationId} />
        </AuthProvider>
      </BrowserRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText('Alice Johnson')).toBeInTheDocument();
      expect(screen.getByText('Bob Smith')).toBeInTheDocument();
    });

    const searchInput = screen.getByPlaceholderText(/Search by name, email, or status.../i);
    fireEvent.change(searchInput, { target: { value: 'alice' } });

    expect(screen.getByText('Alice Johnson')).toBeInTheDocument();
    expect(screen.queryByText('Bob Smith')).not.toBeInTheDocument();
  });

  it('renders empty state when application has no registered or authenticated users', async () => {
    vi.spyOn(applicationUsersService, 'getApplicationUsers').mockResolvedValue({
      data: [],
      pagination: {
        page: 1,
        limit: 10,
        total: 0,
        totalPages: 1,
      },
    });

    render(
      <BrowserRouter>
        <AuthProvider>
          <ApplicationUsersManager applicationId={mockApplicationId} />
        </AuthProvider>
      </BrowserRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText('No users have authenticated yet')).toBeInTheDocument();
    });
  });

  it('renders error state and permits retry when application user lookup fails', async () => {
    vi.spyOn(applicationUsersService, 'getApplicationUsers').mockRejectedValueOnce(
      new ApiClientError('Forbidden access to application users', 'FORBIDDEN', 403),
    );

    render(
      <BrowserRouter>
        <AuthProvider>
          <ApplicationUsersManager applicationId={mockApplicationId} />
        </AuthProvider>
      </BrowserRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText('Forbidden access to application users')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Retry/i })).toBeInTheDocument();
    });

    // Mock successful retry
    vi.spyOn(applicationUsersService, 'getApplicationUsers').mockResolvedValueOnce({
      data: mockUsersList,
      pagination: { page: 1, limit: 10, total: 2, totalPages: 1 },
    });

    fireEvent.click(screen.getByRole('button', { name: /Retry/i }));

    await waitFor(() => {
      expect(screen.getByText('Alice Johnson')).toBeInTheDocument();
    });
  });

  it('renders within ApplicationUsersPage route wrapper', async () => {
    render(
      <MemoryRouter
        initialEntries={[`/organizations/${mockOrgSlug}/applications/${mockApplicationId}/users`]}
      >
        <AuthProvider>
          <Routes>
            <Route
              path="/organizations/:idOrSlug/applications/:applicationId/users"
              element={<ApplicationUsersPage />}
            />
          </Routes>
        </AuthProvider>
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText(/Analytics Dashboard · Users/i)).toBeInTheDocument();
      expect(screen.getByText('/analytics-dashboard')).toBeInTheDocument();
      expect(screen.getByText('Alice Johnson')).toBeInTheDocument();
    });
  });

  it('allows switching to Users tab from ApplicationDetailPage', async () => {
    render(
      <MemoryRouter
        initialEntries={[`/organizations/${mockOrgSlug}/applications/${mockApplicationId}`]}
      >
        <AuthProvider>
          <Routes>
            <Route
              path="/organizations/:idOrSlug/applications/:applicationId"
              element={<ApplicationDetailPage />}
            />
          </Routes>
        </AuthProvider>
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText('Analytics Dashboard')).toBeInTheDocument();
    });

    const usersTab = screen.getByRole('button', { name: /Users/i });
    expect(usersTab).toBeEnabled();
    fireEvent.click(usersTab);

    await waitFor(() => {
      expect(screen.getByText('Alice Johnson')).toBeInTheDocument();
    });
  });
});
