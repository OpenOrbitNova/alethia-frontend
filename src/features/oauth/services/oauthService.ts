import { request, ApiResponse } from '../../../services/apiClient';
import { ApplicationBranding } from '../types/branding';

export interface ApplicationMetadata {
  id: string;
  name: string;
  slug: string;
  clientId: string;
  branding?: ApplicationBranding;
}

export interface ProviderState {
  enabled: boolean;
  configured: boolean;
  available: boolean;
  missingSettings?: string[];
}

export interface ApplicationAuthMethodsState {
  password: ProviderState;
  google: ProviderState;
  github: ProviderState;
}

export interface HostedTransactionDetails {
  transactionId: string;
  application: ApplicationMetadata;
  organization?: {
    id: string;
    name: string;
  };
  scopes: string[];
  authMethods: ApplicationAuthMethodsState;
  redirectUri: string;
  accessPolicy?: {
    type: 'PUBLIC' | 'INVITE_ONLY' | 'DOMAIN_RESTRICTED';
    allowedDomains?: string[];
  };
  status:
    | 'PENDING'
    | 'AUTHENTICATING'
    | 'AUTHENTICATED'
    | 'AUTHORIZED'
    | 'COMPLETED'
    | 'EXPIRED'
    | 'CANCELLED';
  expiresAt: string;
  authenticatedUser?: {
    id: string;
    email?: string;
    displayName?: string;
  };
  consentRequired?: boolean;
  sso?: {
    available: boolean;
    user?: {
      id: string;
      email: string;
      displayName?: string;
    };
    error?: string;
  };
}

export interface AuthorizeParams {
  client_id?: string;
  redirect_uri?: string;
  response_type?: string;
  scope?: string;
  state?: string;
  code_challenge?: string;
  code_challenge_method?: string;
  nonce?: string;
}

export interface AuthorizeResultData {
  transactionId: string;
  hostedAuthUrl: string;
  authenticated: boolean;
  redirectUri?: string;
  user?: {
    id: string;
    email: string;
    displayName?: string;
  };
}

export interface AuthenticateTransactionPayload {
  email: string;
  password: string;
  mode?: 'login' | 'signup';
  isSignUp?: boolean;
  name?: string;
  firstName?: string;
  lastName?: string;
  invitationToken?: string;
}

export interface AuthenticateTransactionResponse {
  consentRequired?: boolean;
  session?: {
    sessionId: string;
    expiresAt: string;
  };
  user?: {
    id: string;
    email: string;
    displayName?: string;
  };
  code?: string;
  state?: string;
  redirectUri?: string;
  scopes?: string[];
}

export interface GrantConsentResponse {
  code: string;
  state?: string;
  redirectUri: string;
  transactionId?: string;
}

export interface CancelTransactionResponse {
  transactionId: string;
  status: string;
  redirectUri: string;
}

export interface ContinueTransactionResponse {
  code: string;
  state?: string;
  redirectUri: string;
  user: {
    id: string;
    email: string;
    displayName?: string;
  };
}

/**
 * Initiates the OAuth authorization flow by validating parameters and acquiring a transaction.
 */
export async function initiateOAuthAuthorization(
  params: AuthorizeParams,
): Promise<ApiResponse<AuthorizeResultData>> {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null) {
      query.set(key, value);
    }
  });

  return request<ApiResponse<AuthorizeResultData>>(`/oauth/authorize?${query.toString()}`, {
    method: 'GET',
    headers: {
      Accept: 'application/json',
    },
  });
}

export interface PublicClientInfo {
  application: {
    id: string;
    name: string;
    slug: string;
    clientId: string;
    description?: string;
    branding?: ApplicationBranding;
  };
  organization: {
    id: string;
    name: string;
  };
}

/**
 * Retrieves public application metadata and branding by clientId.
 */
export async function getPublicClientInfo(clientId: string): Promise<ApiResponse<PublicClientInfo>> {
  return request<ApiResponse<PublicClientInfo>>(`/oauth/client-info?client_id=${encodeURIComponent(clientId)}`, {
    method: 'GET',
  });
}

/**
 * Fetches safe transaction metadata for the hosted authorization screen.
 */
export async function getHostedTransactionDetails(
  transactionId: string,
): Promise<ApiResponse<HostedTransactionDetails>> {
  return request<ApiResponse<HostedTransactionDetails>>(
    `/api/v1/oauth/transactions/${encodeURIComponent(transactionId)}`,
    {
      method: 'GET',
    },
  );
}

/**
 * Submits user credentials to authenticate against a pending hosted OAuth transaction.
 */
export async function authenticateHostedTransaction(
  transactionId: string,
  payload: AuthenticateTransactionPayload,
): Promise<ApiResponse<AuthenticateTransactionResponse>> {
  return request<ApiResponse<AuthenticateTransactionResponse>>(
    `/api/v1/oauth/transactions/${encodeURIComponent(transactionId)}/authenticate`,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
  );
}

/**
 * Cancels a hosted authorization transaction.
 */
export async function cancelHostedTransaction(
  transactionId: string,
): Promise<ApiResponse<CancelTransactionResponse>> {
  return request<ApiResponse<CancelTransactionResponse>>(
    `/api/v1/oauth/transactions/${encodeURIComponent(transactionId)}/cancel`,
    {
      method: 'POST',
    },
  );
}

/**
 * Grants user consent for requested scopes and completes authorization.
 */
export async function grantOAuthConsent(
  transactionId: string,
): Promise<ApiResponse<GrantConsentResponse>> {
  return request<ApiResponse<GrantConsentResponse>>(
    `/api/v1/oauth/transactions/${encodeURIComponent(transactionId)}/consent`,
    {
      method: 'POST',
    },
  );
}

/**
 * Continues a hosted authorization transaction using an existing authenticated Alethia SSO session.
 */
export async function continueHostedTransaction(
  transactionId: string,
): Promise<ApiResponse<ContinueTransactionResponse>> {
  return request<ApiResponse<ContinueTransactionResponse>>(
    `/api/v1/oauth/transactions/${encodeURIComponent(transactionId)}/continue`,
    {
      method: 'POST',
    },
  );
}

