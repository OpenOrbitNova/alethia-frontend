import { request, ApiResponse } from '../../../services/apiClient';

export interface UserDto {
  id: string;
  email: string;
  username?: string;
  firstName?: string;
  lastName?: string;
  displayName?: string;
  status: string;
  emailVerified?: boolean;
  createdAt?: string;
}

export interface SessionDto {
  sessionId: string;
  expiresAt: string;
  lastActiveAt?: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
  firstName?: string;
  lastName?: string;
  username?: string;
  displayName?: string;
}

export interface RegisterResponseData {
  user: UserDto;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponseData {
  session: SessionDto;
  user: UserDto;
}

export interface MeResponseData {
  user: UserDto;
  session: SessionDto;
}

export async function registerUser(
  payload: RegisterRequest,
): Promise<ApiResponse<RegisterResponseData>> {
  return request<ApiResponse<RegisterResponseData>>('/api/v1/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function loginUser(payload: LoginRequest): Promise<ApiResponse<LoginResponseData>> {
  return request<ApiResponse<LoginResponseData>>('/api/v1/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function getMe(): Promise<ApiResponse<MeResponseData>> {
  return request<ApiResponse<MeResponseData>>('/api/v1/auth/me', {
    method: 'GET',
  });
}

export async function logoutUser(): Promise<ApiResponse<{ message: string }>> {
  return request<ApiResponse<{ message: string }>>('/api/v1/auth/logout', {
    method: 'POST',
  });
}

export interface OAuthAuthorizeResponseData {
  authorizationUrl: string;
  state: string;
}

export async function initiateOAuthLogin(
  provider: 'google' | 'github',
  params: { applicationId: string; oauthTransactionId?: string; redirectUri?: string },
): Promise<ApiResponse<OAuthAuthorizeResponseData>> {
  const query = new URLSearchParams({ applicationId: params.applicationId });
  if (params.oauthTransactionId) {
    query.set('oauthTransactionId', params.oauthTransactionId);
  }
  if (params.redirectUri) {
    query.set('redirectUri', params.redirectUri);
  }
  return request<ApiResponse<OAuthAuthorizeResponseData>>(
    `/api/v1/auth/${provider}/authorize?${query.toString()}`,
    {
      method: 'GET',
    },
  );
}

