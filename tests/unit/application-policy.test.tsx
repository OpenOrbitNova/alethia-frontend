import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ApplicationAccessPolicyManager } from '../../src/features/applications/components/ApplicationAccessPolicyManager';
import * as policyService from '../../src/features/applications/services/applicationPolicyService';

describe('Epic 28 Frontend: Application Access Policy Management (ALE-FE-031)', () => {
  const mockApplicationId = 'app_1234567890abcdef';

  const mockPolicy: policyService.AccessPolicyDto = {
    type: 'DOMAIN_RESTRICTED',
    allowedDomains: ['acme.com', 'internal.io'],
  };

  const mockInvitations: policyService.ApplicationInvitationDto[] = [
    {
      _id: 'inv_1',
      applicationId: mockApplicationId,
      email: 'guest@external.com',
      status: 'PENDING',
      token: 'inv_token_1234567890',
      invitedByUserId: 'user_1',
      expiresAt: new Date(Date.now() + 86400000).toISOString(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ];

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('loads and displays current access policy and domain chips', async () => {
    vi.spyOn(policyService, 'getAccessPolicy').mockResolvedValue({
      status: 'success',
      data: mockPolicy,
    });
    vi.spyOn(policyService, 'listInvitations').mockResolvedValue({
      status: 'success',
      data: [],
    });

    render(<ApplicationAccessPolicyManager applicationId={mockApplicationId} />);

    expect(await screen.findByText('Application Access Policy')).toBeInTheDocument();
    expect(screen.getByText('@acme.com')).toBeInTheDocument();
    expect(screen.getByText('@internal.io')).toBeInTheDocument();
  });

  it('allows adding a new domain with automatic normalization and removing domains', async () => {
    vi.spyOn(policyService, 'getAccessPolicy').mockResolvedValue({
      status: 'success',
      data: mockPolicy,
    });
    vi.spyOn(policyService, 'listInvitations').mockResolvedValue({
      status: 'success',
      data: [],
    });

    render(<ApplicationAccessPolicyManager applicationId={mockApplicationId} />);

    await screen.findByText('@acme.com');

    // Add unnormalized domain
    const input = screen.getByPlaceholderText(/e\.g\. acme\.com/i);
    fireEvent.change(input, { target: { value: 'https://NEW-DOMAIN.COM:8080/path' } });
    fireEvent.click(screen.getByRole('button', { name: /Add Domain/i }));

    expect(await screen.findByText('@new-domain.com')).toBeInTheDocument();

    // Remove domain
    const removeButtons = screen.getAllByRole('button');
    // Click delete on @acme.com
    const deleteButton = removeButtons.find(
      (btn) => btn.closest('span')?.textContent?.includes('@acme.com'),
    );
    if (deleteButton) {
      fireEvent.click(deleteButton);
      expect(screen.queryByText('@acme.com')).not.toBeInTheDocument();
    }
  });

  it('updates access policy when clicking Save Access Policy', async () => {
    vi.spyOn(policyService, 'getAccessPolicy').mockResolvedValue({
      status: 'success',
      data: { type: 'PUBLIC', allowedDomains: [] },
    });
    vi.spyOn(policyService, 'listInvitations').mockResolvedValue({
      status: 'success',
      data: [],
    });
    const updateSpy = vi.spyOn(policyService, 'updateAccessPolicy').mockResolvedValue({
      status: 'success',
      data: { type: 'PUBLIC', allowedDomains: [] },
    });

    render(<ApplicationAccessPolicyManager applicationId={mockApplicationId} />);

    await screen.findByText('Application Access Policy');

    fireEvent.click(screen.getByRole('button', { name: /Save Access Policy/i }));

    await waitFor(() => {
      expect(updateSpy).toHaveBeenCalledWith(mockApplicationId, {
        type: 'PUBLIC',
        allowedDomains: undefined,
      });
    });

    expect(
      await screen.findByText('Application access policy updated successfully.'),
    ).toBeInTheDocument();
  });

  it('displays invitations and supports creating and revoking invitations in INVITE_ONLY mode', async () => {
    vi.spyOn(policyService, 'getAccessPolicy').mockResolvedValue({
      status: 'success',
      data: { type: 'INVITE_ONLY', allowedDomains: [] },
    });
    vi.spyOn(policyService, 'listInvitations').mockResolvedValue({
      status: 'success',
      data: mockInvitations,
    });
    const createSpy = vi.spyOn(policyService, 'createInvitation').mockResolvedValue({
      status: 'success',
      data: {
        _id: 'inv_2',
        applicationId: mockApplicationId,
        email: 'newuser@external.com',
        status: 'PENDING',
        token: 'inv_token_9999',
        invitedByUserId: 'user_1',
        expiresAt: new Date(Date.now() + 86400000 * 7).toISOString(),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    });
    const revokeSpy = vi.spyOn(policyService, 'revokeInvitation').mockResolvedValue({
      status: 'success',
      data: { message: 'Invitation revoked' },
    });

    render(<ApplicationAccessPolicyManager applicationId={mockApplicationId} />);

    expect(await screen.findByText('Application Invitations')).toBeInTheDocument();
    expect(screen.getByText('guest@external.com')).toBeInTheDocument();

    // Create invitation
    const emailInput = screen.getByPlaceholderText('collaborator@example.com');
    fireEvent.change(emailInput, { target: { value: 'newuser@external.com' } });
    fireEvent.click(screen.getByRole('button', { name: /^Invite$/i }));

    await waitFor(() => {
      expect(createSpy).toHaveBeenCalledWith(mockApplicationId, {
        email: 'newuser@external.com',
        expiresDays: 7,
      });
    });

    // Revoke invitation
    const revokeBtns = screen.getAllByRole('button', { name: 'Revoke' });
    fireEvent.click(revokeBtns[0]);

    await waitFor(() => {
      expect(revokeSpy).toHaveBeenCalledWith(mockApplicationId, 'inv_2');
    });
  });

  it('generates a full invitation URL containing client_id, redirect_uri, invitation_token, and copies to clipboard', async () => {
    vi.spyOn(policyService, 'getAccessPolicy').mockResolvedValue({
      status: 'success',
      data: { type: 'INVITE_ONLY', allowedDomains: [] },
    });
    vi.spyOn(policyService, 'listInvitations').mockResolvedValue({
      status: 'success',
      data: [],
    });
    vi.spyOn(policyService, 'createInvitation').mockResolvedValue({
      status: 'success',
      data: {
        _id: 'inv_abc',
        applicationId: mockApplicationId,
        email: 'alice@example.com',
        status: 'PENDING',
        token: 'inv_secret_token_123',
        invitedByUserId: 'user_1',
        expiresAt: new Date(Date.now() + 86400000 * 7).toISOString(),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    });

    const writeTextMock = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, {
      clipboard: {
        writeText: writeTextMock,
      },
    });

    render(
      <ApplicationAccessPolicyManager
        applicationId={mockApplicationId}
        clientId="alethia_app_client_id_999"
        appName="Test Storefront"
      />,
    );

    await screen.findByText('Application Invitations');

    // Enter email and custom redirect URI
    const emailInput = screen.getByPlaceholderText('collaborator@example.com');
    fireEvent.change(emailInput, { target: { value: 'alice@example.com' } });

    // Select custom redirect URI
    const selects = screen.getAllByRole('combobox');
    const redirectSelect = selects[selects.length - 1];
    fireEvent.change(redirectSelect, { target: { value: '__custom__' } });

    const customUriInput = screen.getByPlaceholderText('https://app.example.com/oauth/callback');
    fireEvent.change(customUriInput, { target: { value: 'http://localhost:4000/auth/callback' } });

    // Submit invite
    fireEvent.click(screen.getByRole('button', { name: /^Invite$/i }));

    // Should display generated invitation card
    expect(await screen.findByText(/Invitation Generated for alice@example.com/i)).toBeInTheDocument();
    expect(screen.getByText(/Return target:/i)).toBeInTheDocument();

    // The full URL should be rendered
    const expectedUrl = `${window.location.origin}/oauth/authorize?client_id=alethia_app_client_id_999&redirect_uri=http%3A%2F%2Flocalhost%3A4000%2Fauth%2Fcallback&response_type=code&scope=openid+profile+email&invitation_token=inv_secret_token_123&email=alice%40example.com&mode=signup`;
    expect(screen.getByText(expectedUrl)).toBeInTheDocument();

    // Click Copy Link button
    const copyBtns = screen.getAllByRole('button', { name: /Copy Link/i });
    fireEvent.click(copyBtns[0]);

    expect(writeTextMock).toHaveBeenCalledWith(expectedUrl);
    expect(await screen.findByText('Copied!')).toBeInTheDocument();
  });
});
