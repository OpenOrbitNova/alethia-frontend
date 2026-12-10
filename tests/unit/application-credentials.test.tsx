import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ApplicationCredentialsManager } from '../../src/features/applications/components/ApplicationCredentialsManager';
import * as credentialsService from '../../src/features/applications/services/applicationCredentialsService';
import { ApplicationDto } from '../../src/features/applications/services/applicationService';
import { ApiClientError } from '../../src/services/apiClient';

describe('Epic 26: Application Credentials UI (ALE-FE-027)', () => {
  const mockApp: ApplicationDto = {
    id: 'app_672b1234567890abcdefcccc',
    organizationId: 'org_672b1234567890abcdef5678',
    name: 'Production Portal',
    slug: 'production-portal',
    clientId: 'alethia_app_1234567890abcdef',
    status: 'ACTIVE',
    authMethods: ['PASSWORD', 'GOOGLE'],
    createdAt: '2026-05-15T12:00:00.000Z',
    updatedAt: '2026-05-15T12:00:00.000Z',
  };

  beforeEach(() => {
    vi.restoreAllMocks();
    Object.assign(navigator, {
      clipboard: {
        writeText: vi.fn().mockResolvedValue(undefined),
      },
    });
  });

  it('renders Client ID, created date, and Argon2id security notice', () => {
    render(<ApplicationCredentialsManager application={mockApp} />);

    expect(screen.getByText('OAuth / API Credentials')).toBeInTheDocument();
    expect(screen.getByTestId('client-id-display')).toHaveTextContent(
      'alethia_app_1234567890abcdef',
    );
    expect(screen.getByTestId('last-rotated-date')).toHaveTextContent('Never rotated');
    expect(screen.getByText('Cryptographic Hash')).toBeInTheDocument();
    expect(screen.getByText('Client Secret is Confidential')).toBeInTheDocument();
  });

  it('displays rotated date if clientSecretRotatedAt is present', () => {
    const rotatedApp: ApplicationDto = {
      ...mockApp,
      clientSecretRotatedAt: '2026-11-01T10:00:00.000Z',
    };
    render(<ApplicationCredentialsManager application={rotatedApp} />);

    expect(screen.getByTestId('last-rotated-date')).not.toHaveTextContent('Never rotated');
  });

  it('copies Client ID to clipboard on button click', async () => {
    render(<ApplicationCredentialsManager application={mockApp} />);

    const copyBtn = screen.getByTitle('Copy Client ID');
    fireEvent.click(copyBtn);

    expect(navigator.clipboard.writeText).toHaveBeenCalledWith('alethia_app_1234567890abcdef');
    expect(await screen.findByText('Copied')).toBeInTheDocument();
  });

  it('opens confirmation modal when Rotate Client Secret is clicked and cancels safely', () => {
    render(<ApplicationCredentialsManager application={mockApp} />);

    fireEvent.click(screen.getByTestId('rotate-secret-button'));

    expect(screen.getByText('Rotate Client Secret?')).toBeInTheDocument();
    expect(
      screen.getByText(/Rotating the client secret will immediately invalidate/i),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByText('Cancel'));
    expect(screen.queryByText('Rotate Client Secret?')).not.toBeInTheDocument();
  });

  it('rotates client secret, displays one-time reveal modal, and enforces acknowledgment before dismissal', async () => {
    const rotateSpy = vi.spyOn(credentialsService, 'rotateClientSecret').mockResolvedValue({
      applicationId: mockApp.id,
      clientId: mockApp.clientId,
      clientSecret: 'sec_newly_rotated_secret_xyz123',
      clientSecretRotatedAt: '2026-11-06T18:00:00.000Z',
      warning: 'Store this secret securely. It will not be shown again.',
    });

    const onUpdated = vi.fn();
    render(
      <ApplicationCredentialsManager
        application={mockApp}
        onApplicationUpdated={onUpdated}
      />,
    );

    // Open confirmation
    fireEvent.click(screen.getByTestId('rotate-secret-button'));
    // Confirm rotation
    fireEvent.click(screen.getByTestId('confirm-rotate-button'));

    await waitFor(() => {
      expect(rotateSpy).toHaveBeenCalledWith(mockApp.id);
    });

    expect(onUpdated).toHaveBeenCalledWith({
      clientSecretRotatedAt: '2026-11-06T18:00:00.000Z',
    });

    // One-time reveal modal appears
    expect(screen.getByText('New Client Secret Generated')).toBeInTheDocument();
    expect(screen.getByTestId('new-secret-display')).toHaveTextContent(
      'sec_newly_rotated_secret_xyz123',
    );

    // Copy secret
    fireEvent.click(screen.getByTestId('copy-new-secret-button'));
    expect(navigator.clipboard.writeText).toHaveBeenCalledWith(
      'sec_newly_rotated_secret_xyz123',
    );

    // Done button is disabled without acknowledgement checkbox
    const doneBtn = screen.getByTestId('done-secret-button');
    expect(doneBtn).toBeDisabled();

    // Check acknowledgement
    fireEvent.click(screen.getByTestId('acknowledge-checkbox'));
    expect(doneBtn).not.toBeDisabled();

    // Dismiss modal: secret is discarded from state
    fireEvent.click(doneBtn);
    expect(screen.queryByText('New Client Secret Generated')).not.toBeInTheDocument();
    expect(screen.queryByTestId('new-secret-display')).not.toBeInTheDocument();
  });

  it('displays error message when rotation fails', async () => {
    vi.spyOn(credentialsService, 'rotateClientSecret').mockRejectedValue(
      new ApiClientError('Only organization owners and administrators can rotate client secrets', 'FORBIDDEN', 403),
    );

    render(<ApplicationCredentialsManager application={mockApp} />);

    fireEvent.click(screen.getByTestId('rotate-secret-button'));
    fireEvent.click(screen.getByTestId('confirm-rotate-button'));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(
        'Only organization owners and administrators can rotate client secrets',
      );
    });
  });
});
