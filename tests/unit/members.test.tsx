import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { MembersPage } from '../../src/features/organizations/pages/MembersPage';
import * as orgService from '../../src/features/organizations/services/organizationService';
import { ApiClientError } from '../../src/services/apiClient';

describe('ALE-FE-006: Organization Members UI (/organizations/:idOrSlug/members)', () => {
  const mockOrg: orgService.OrganizationDto = {
    id: 'org_123',
    name: 'Acme Technologies',
    slug: 'acme-technologies',
    ownerId: 'usr_owner',
    status: 'ACTIVE',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  const mockMembers: orgService.OrganizationMemberItem[] = [
    {
      id: 'mem_1',
      organizationId: 'org_123',
      user: {
        id: 'usr_owner',
        email: 'faizan@example.com',
        displayName: 'Faizan Khan',
        status: 'ACTIVE',
      },
      role: 'OWNER',
      createdAt: new Date('2026-01-01').toISOString(),
      updatedAt: new Date('2026-01-01').toISOString(),
    },
    {
      id: 'mem_2',
      organizationId: 'org_123',
      user: {
        id: 'usr_dev',
        email: 'sarah@example.com',
        displayName: 'Sarah Developer',
        status: 'ACTIVE',
      },
      role: 'DEVELOPER',
      createdAt: new Date('2026-01-02').toISOString(),
      updatedAt: new Date('2026-01-02').toISOString(),
    },
  ];

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  const renderComponent = () =>
    render(
      <MemoryRouter initialEntries={['/organizations/acme-technologies/members']}>
        <Routes>
          <Route path="/organizations/:idOrSlug/members" element={<MembersPage />} />
        </Routes>
      </MemoryRouter>,
    );

  it('should render member list with safe user info, roles, and joined dates', async () => {
    vi.spyOn(orgService, 'getOrganization').mockResolvedValue({
      status: 'success',
      data: { organization: mockOrg, role: 'OWNER' },
    });
    vi.spyOn(orgService, 'getOrganizationMembers').mockResolvedValue({
      status: 'success',
      data: { members: mockMembers },
    });

    renderComponent();

    await waitFor(() => {
      expect(screen.getByText('Faizan Khan')).toBeInTheDocument();
      expect(screen.getByText('faizan@example.com')).toBeInTheDocument();
      expect(screen.getByText('Sarah Developer')).toBeInTheDocument();
      expect(screen.getByText('sarah@example.com')).toBeInTheDocument();
      expect(screen.getByText('Owner')).toBeInTheDocument();
      expect(screen.getByText('Add Member')).toBeInTheDocument();
    });
  });

  it('should filter member list by search query', async () => {
    vi.spyOn(orgService, 'getOrganization').mockResolvedValue({
      status: 'success',
      data: { organization: mockOrg, role: 'OWNER' },
    });
    vi.spyOn(orgService, 'getOrganizationMembers').mockResolvedValue({
      status: 'success',
      data: { members: mockMembers },
    });

    renderComponent();

    await waitFor(() => {
      expect(screen.getByText('Faizan Khan')).toBeInTheDocument();
    });

    const searchInput = screen.getByPlaceholderText('Search members...');
    fireEvent.change(searchInput, { target: { value: 'sarah' } });

    expect(screen.getByText('Sarah Developer')).toBeInTheDocument();
    expect(screen.queryByText('Faizan Khan')).not.toBeInTheDocument();
  });

  it('should open Add Member modal, validate input, and submit new member', async () => {
    vi.spyOn(orgService, 'getOrganization').mockResolvedValue({
      status: 'success',
      data: { organization: mockOrg, role: 'OWNER' },
    });
    vi.spyOn(orgService, 'getOrganizationMembers').mockResolvedValue({
      status: 'success',
      data: { members: mockMembers },
    });

    const addMemberSpy = vi.spyOn(orgService, 'addOrganizationMember').mockResolvedValue({
      status: 'success',
      data: {
        member: {
          id: 'mem_3',
          organizationId: 'org_123',
          user: {
            id: 'usr_new',
            email: 'john@example.com',
            displayName: 'John Doe',
            status: 'ACTIVE',
          },
          role: 'ADMIN',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      },
    });

    renderComponent();

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /add member/i })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /add member/i }));

    expect(screen.getByRole('heading', { name: /add organization member/i })).toBeInTheDocument();

    const emailInput = screen.getByPlaceholderText('developer@example.com');
    fireEvent.change(emailInput, { target: { value: 'john@example.com' } });

    // Submit form
    const submitBtn = screen.getAllByRole('button', { name: /add member/i })[1];
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(addMemberSpy).toHaveBeenCalledWith('acme-technologies', {
        email: 'john@example.com',
        role: 'DEVELOPER',
      });
      expect(screen.getByText('john@example.com')).toBeInTheDocument();
    });
  });

  it('should update member role via select dropdown', async () => {
    vi.spyOn(orgService, 'getOrganization').mockResolvedValue({
      status: 'success',
      data: { organization: mockOrg, role: 'OWNER' },
    });
    vi.spyOn(orgService, 'getOrganizationMembers').mockResolvedValue({
      status: 'success',
      data: { members: mockMembers },
    });

    const updateSpy = vi.spyOn(orgService, 'updateOrganizationMemberRole').mockResolvedValue({
      status: 'success',
      data: {
        member: {
          ...mockMembers[1],
          role: 'ADMIN',
        },
      },
    });

    renderComponent();

    await waitFor(() => {
      expect(screen.getByText('Sarah Developer')).toBeInTheDocument();
    });

    // Change Sarah's role from DEVELOPER to ADMIN
    const select = screen.getByDisplayValue('Developer');
    fireEvent.change(select, { target: { value: 'ADMIN' } });

    await waitFor(() => {
      expect(updateSpy).toHaveBeenCalledWith('acme-technologies', 'mem_2', { role: 'ADMIN' });
    });
  });

  it('should show confirmation dialog and remove member on confirm', async () => {
    vi.spyOn(orgService, 'getOrganization').mockResolvedValue({
      status: 'success',
      data: { organization: mockOrg, role: 'OWNER' },
    });
    vi.spyOn(orgService, 'getOrganizationMembers').mockResolvedValue({
      status: 'success',
      data: { members: mockMembers },
    });

    const removeSpy = vi.spyOn(orgService, 'removeOrganizationMember').mockResolvedValue({
      status: 'success',
      data: { message: 'Member removed successfully' },
    });

    renderComponent();

    await waitFor(() => {
      expect(screen.getByText('Sarah Developer')).toBeInTheDocument();
    });

    const removeBtn = screen.getByTitle('Remove Member');
    fireEvent.click(removeBtn);

    expect(screen.getByRole('heading', { name: /remove member/i })).toBeInTheDocument();
    expect(screen.getByText(/Are you sure you want to remove/i)).toBeInTheDocument();

    const confirmButtons = screen.getAllByRole('button', { name: /remove member/i });
    const confirmBtn = confirmButtons[confirmButtons.length - 1];
    fireEvent.click(confirmBtn);

    await waitFor(() => {
      expect(removeSpy).toHaveBeenCalledWith('acme-technologies', 'mem_2');
      expect(screen.queryByText('Sarah Developer')).not.toBeInTheDocument();
    });
  });

  it('should hide member management actions when user has VIEWER role', async () => {
    vi.spyOn(orgService, 'getOrganization').mockResolvedValue({
      status: 'success',
      data: { organization: mockOrg, role: 'VIEWER' },
    });
    vi.spyOn(orgService, 'getOrganizationMembers').mockResolvedValue({
      status: 'success',
      data: { members: mockMembers },
    });

    renderComponent();

    await waitFor(() => {
      expect(screen.getByText('Faizan Khan')).toBeInTheDocument();
      // Add member button should be hidden for viewers
      expect(screen.queryByText('Add Member')).not.toBeInTheDocument();
      // Role dropdowns should be replaced with static badges
      expect(screen.queryByDisplayValue('Developer')).not.toBeInTheDocument();
      // Remove button should be hidden
      expect(screen.queryByTitle('Remove Member')).not.toBeInTheDocument();
    });
  });

  it('should handle API errors with error message banner', async () => {
    vi.spyOn(orgService, 'getOrganization').mockResolvedValue({
      status: 'success',
      data: { organization: mockOrg, role: 'OWNER' },
    });
    vi.spyOn(orgService, 'getOrganizationMembers').mockRejectedValue(
      new ApiClientError('Failed to load membership records', 'REQUEST_FAILED', 500),
    );

    renderComponent();

    await waitFor(() => {
      expect(screen.getByText('Failed to load membership records')).toBeInTheDocument();
    });
  });
});
