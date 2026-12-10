import { request, ApiResponse } from '../../../services/apiClient';
import { ApplicationBranding } from '../../oauth/types/branding';

export type ApplicationStatus = 'ACTIVE' | 'SUSPENDED' | 'DEACTIVATED' | 'REVOKED';
export type AuthMethod = 'PASSWORD' | 'GOOGLE' | 'GITHUB';

export interface ApplicationDto {
  id: string;
  organizationId: string;
  name: string;
  slug: string;
  description?: string;
  clientId: string;
  status: ApplicationStatus;
  authMethods: AuthMethod[];
  branding?: ApplicationBranding;
  clientSecretRotatedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ApplicationCredentials {
  clientId: string;
  clientSecret: string;
}

export interface CreateApplicationRequest {
  name: string;
  description?: string;
  authMethods?: AuthMethod[];
  branding?: Partial<ApplicationBranding>;
}

export interface CreateApplicationResponseData {
  application: ApplicationDto;
  credentials: ApplicationCredentials;
}

export interface UpdateApplicationRequest {
  name?: string;
  description?: string;
  authMethods?: AuthMethod[];
  branding?: Partial<ApplicationBranding>;
}

export interface RedirectUriDto {
  id: string;
  applicationId: string;
  uri: string;
  createdAt: string;
}

export interface AllowedOriginDto {
  id: string;
  applicationId: string;
  origin: string;
  createdAt: string;
}

export interface AddRedirectUriRequest {
  uri: string;
}

export interface AddAllowedOriginRequest {
  origin: string;
}

export async function getApplications(
  organizationId: string,
): Promise<ApiResponse<{ applications: ApplicationDto[] }>> {
  return request<ApiResponse<{ applications: ApplicationDto[] }>>(
    `/api/v1/organizations/${organizationId}/applications`,
    {
      method: 'GET',
    },
  );
}

export async function getApplication(
  applicationId: string,
): Promise<ApiResponse<{ application: ApplicationDto }>> {
  return request<ApiResponse<{ application: ApplicationDto }>>(
    `/api/v1/applications/${applicationId}`,
    {
      method: 'GET',
    },
  );
}

export async function createApplication(
  organizationId: string,
  payload: CreateApplicationRequest,
): Promise<ApiResponse<CreateApplicationResponseData>> {
  return request<ApiResponse<CreateApplicationResponseData>>(
    `/api/v1/organizations/${organizationId}/applications`,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
  );
}

export async function updateApplication(
  applicationId: string,
  payload: UpdateApplicationRequest,
): Promise<ApiResponse<{ application: ApplicationDto }>> {
  return request<ApiResponse<{ application: ApplicationDto }>>(
    `/api/v1/applications/${applicationId}`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    },
  );
}

export async function deleteApplication(
  applicationId: string,
): Promise<ApiResponse<{ message: string }>> {
  return request<ApiResponse<{ message: string }>>(
    `/api/v1/applications/${applicationId}`,
    {
      method: 'DELETE',
    },
  );
}

export async function getRedirectUris(
  applicationId: string,
): Promise<ApiResponse<{ redirectUris: RedirectUriDto[] }>> {
  return request<ApiResponse<{ redirectUris: RedirectUriDto[] }>>(
    `/api/v1/applications/${applicationId}/redirect-uris`,
    {
      method: 'GET',
    },
  );
}

export async function addRedirectUri(
  applicationId: string,
  payload: AddRedirectUriRequest,
): Promise<ApiResponse<{ redirectUri: RedirectUriDto }>> {
  return request<ApiResponse<{ redirectUri: RedirectUriDto }>>(
    `/api/v1/applications/${applicationId}/redirect-uris`,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
  );
}

export async function deleteRedirectUri(
  applicationId: string,
  redirectUriId: string,
): Promise<ApiResponse<{ message: string }>> {
  return request<ApiResponse<{ message: string }>>(
    `/api/v1/applications/${applicationId}/redirect-uris/${redirectUriId}`,
    {
      method: 'DELETE',
    },
  );
}

export async function getAllowedOrigins(
  applicationId: string,
): Promise<ApiResponse<{ allowedOrigins: AllowedOriginDto[] }>> {
  return request<ApiResponse<{ allowedOrigins: AllowedOriginDto[] }>>(
    `/api/v1/applications/${applicationId}/allowed-origins`,
    {
      method: 'GET',
    },
  );
}

export async function addAllowedOrigin(
  applicationId: string,
  payload: AddAllowedOriginRequest,
): Promise<ApiResponse<{ allowedOrigin: AllowedOriginDto }>> {
  return request<ApiResponse<{ allowedOrigin: AllowedOriginDto }>>(
    `/api/v1/applications/${applicationId}/allowed-origins`,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
  );
}

export async function deleteAllowedOrigin(
  applicationId: string,
  originId: string,
): Promise<ApiResponse<{ message: string }>> {
  return request<ApiResponse<{ message: string }>>(
    `/api/v1/applications/${applicationId}/allowed-origins/${originId}`,
    {
      method: 'DELETE',
    },
  );
}

export interface AuthMethodStatus {
  enabled: boolean;
  configured: boolean;
  available: boolean;
}

export interface ApplicationAuthMethods {
  password: AuthMethodStatus;
  google: AuthMethodStatus;
  github: AuthMethodStatus;
}

export interface AuthenticationMethodsData {
  applicationId: string;
  methods: ApplicationAuthMethods;
}

export interface UpdateAuthenticationMethodsPayload {
  password?: boolean;
  google?: boolean;
  github?: boolean;
}

export async function getAuthenticationMethods(
  applicationId: string,
): Promise<ApiResponse<AuthenticationMethodsData>> {
  return request<ApiResponse<AuthenticationMethodsData>>(
    `/api/v1/applications/${applicationId}/authentication`,
    {
      method: 'GET',
    },
  );
}

export async function updateAuthenticationMethods(
  applicationId: string,
  payload: UpdateAuthenticationMethodsPayload,
): Promise<ApiResponse<AuthenticationMethodsData>> {
  return request<ApiResponse<AuthenticationMethodsData>>(
    `/api/v1/applications/${applicationId}/authentication`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    },
  );
}

export interface ProviderConfigDto {
  provider: string;
  clientId: string;
  scopes: string[];
  enabled: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface SaveProviderConfigRequest {
  clientId?: string;
  clientSecret?: string;
  scopes?: string[];
  enabled?: boolean;
}

export async function getProviderConfig(
  applicationId: string,
  provider: string,
): Promise<ApiResponse<{ provider: ProviderConfigDto }>> {
  return request<ApiResponse<{ provider: ProviderConfigDto }>>(
    `/api/v1/applications/${applicationId}/providers/${provider.toUpperCase()}`,
    {
      method: 'GET',
    },
  );
}

export async function saveProviderConfig(
  applicationId: string,
  provider: string,
  payload: SaveProviderConfigRequest,
): Promise<ApiResponse<{ provider: ProviderConfigDto }>> {
  return request<ApiResponse<{ provider: ProviderConfigDto }>>(
    `/api/v1/applications/${applicationId}/providers/${provider.toUpperCase()}`,
    {
      method: 'PUT',
      body: JSON.stringify(payload),
    },
  );
}

export async function deleteProviderConfig(
  applicationId: string,
  provider: string,
): Promise<ApiResponse<{ message: string }>> {
  return request<ApiResponse<{ message: string }>>(
    `/api/v1/applications/${applicationId}/providers/${provider.toUpperCase()}`,
    {
      method: 'DELETE',
    },
  );
}



