import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ApplicationIntegrationGuide } from '../../src/features/applications/components/ApplicationIntegrationGuide';
import * as integrationService from '../../src/features/applications/services/applicationIntegrationService';
import { ApiClientError } from '../../src/services/apiClient';

describe('Epic 27: Application Integration Guide UI (ALE-FE-028)', () => {
  const mockApplicationId = 'app_672b1234567890abcdefcccc';

  const mockMetadata: integrationService.ApplicationIntegrationMetadata = {
    applicationId: mockApplicationId,
    name: 'Production Portal',
    slug: 'production-portal',
    clientId: 'alethia_app_1234567890abcdef',
    issuer: 'http://localhost:5001',
    authorizationEndpoint: 'http://localhost:5001/oauth/authorize',
    tokenEndpoint: 'http://localhost:5001/oauth/token',
    userinfoEndpoint: 'http://localhost:5001/oauth/userinfo',
    revocationEndpoint: 'http://localhost:5001/oauth/revoke',
    jwksEndpoint: 'http://localhost:5001/.well-known/jwks.json',
    discoveryEndpoint: 'http://localhost:5001/.well-known/openid-configuration',
    redirectUris: ['https://portal.example.com/callback'],
    allowedOrigins: ['https://portal.example.com'],
    authMethods: ['PASSWORD', 'GOOGLE'],
    supportedScopes: ['openid', 'profile', 'email'],
    responseTypesSupported: ['code'],
    grantTypesSupported: ['authorization_code', 'refresh_token'],
  };

  beforeEach(() => {
    vi.restoreAllMocks();
    Object.assign(navigator, {
      clipboard: {
        writeText: vi.fn().mockResolvedValue(undefined),
      },
    });
  });

  it('renders loading indicator while metadata is fetching', () => {
    vi.spyOn(integrationService, 'getIntegrationMetadata').mockReturnValue(
      new Promise(() => {}),
    );

    render(<ApplicationIntegrationGuide applicationId={mockApplicationId} />);

    expect(screen.getByText('Loading integration endpoints...')).toBeInTheDocument();
  });

  it('renders endpoints discovery with correct URLs and copy buttons', async () => {
    vi.spyOn(integrationService, 'getIntegrationMetadata').mockResolvedValue(mockMetadata);

    render(<ApplicationIntegrationGuide applicationId={mockApplicationId} />);

    await waitFor(() => {
      expect(screen.getByText('Developer Integration Guide')).toBeInTheDocument();
    });

    expect(screen.getByTestId('endpoint-auth')).toHaveTextContent(
      'http://localhost:5001/oauth/authorize',
    );
    expect(screen.getByTestId('endpoint-token')).toHaveTextContent(
      'http://localhost:5001/oauth/token',
    );
    expect(screen.getByTestId('endpoint-userinfo')).toHaveTextContent(
      'http://localhost:5001/oauth/userinfo',
    );
    expect(screen.getByTestId('endpoint-jwks')).toHaveTextContent(
      'http://localhost:5001/.well-known/jwks.json',
    );
    expect(screen.getByTestId('endpoint-discovery')).toHaveTextContent(
      'http://localhost:5001/.well-known/openid-configuration',
    );

    // Copy endpoint
    fireEvent.click(screen.getByTestId('copy-auth-button'));
    expect(navigator.clipboard.writeText).toHaveBeenCalledWith(
      'http://localhost:5001/oauth/authorize',
    );
  });

  it('displays the 4-step PKCE flow diagram', async () => {
    vi.spyOn(integrationService, 'getIntegrationMetadata').mockResolvedValue(mockMetadata);

    render(<ApplicationIntegrationGuide applicationId={mockApplicationId} />);

    await waitFor(() => {
      expect(screen.getByText('OAuth 2.0 + PKCE Authentication Flow')).toBeInTheDocument();
    });

    expect(screen.getByText('Generate PKCE')).toBeInTheDocument();
    expect(screen.getByText('Login & Consent')).toBeInTheDocument();
    expect(screen.getByText('Exchange Code')).toBeInTheDocument();
    expect(screen.getByText('Verify Locally')).toBeInTheDocument();
  });

  it('switches between React, Node.js, and cURL tabs and copies code snippet', async () => {
    vi.spyOn(integrationService, 'getIntegrationMetadata').mockResolvedValue(mockMetadata);

    render(<ApplicationIntegrationGuide applicationId={mockApplicationId} />);

    await waitFor(() => {
      expect(screen.getByTestId('tab-react')).toBeInTheDocument();
    });

    // Default is React
    const snippetDisplay = screen.getByTestId('code-snippet-display');
    expect(snippetDisplay.textContent).toContain('Redirect user to Alethia OAuth with PKCE');
    expect(snippetDisplay.textContent).toContain('code_challenge');

    // Switch to Node.js
    fireEvent.click(screen.getByTestId('tab-node'));
    expect(snippetDisplay.textContent).toContain('Node.js Backend Token Exchange');
    expect(snippetDisplay.textContent).toContain(mockMetadata.tokenEndpoint);

    // Switch to cURL
    fireEvent.click(screen.getByTestId('tab-curl'));
    expect(snippetDisplay.textContent).toContain('curl -X GET');
    expect(snippetDisplay.textContent).toContain(mockMetadata.discoveryEndpoint);

    // Copy code button
    fireEvent.click(screen.getByTestId('copy-code-button'));
    expect(navigator.clipboard.writeText).toHaveBeenCalled();
  });

  it('displays error state when metadata fails to load', async () => {
    vi.spyOn(integrationService, 'getIntegrationMetadata').mockRejectedValue(
      new ApiClientError('Application not found', 'NOT_FOUND', 404),
    );

    render(<ApplicationIntegrationGuide applicationId={mockApplicationId} />);

    await waitFor(() => {
      expect(screen.getByText('Application not found')).toBeInTheDocument();
    });
  });
});

