import { request, ApiResponse } from '../../../services/apiClient';

export interface UserDto {
  id: string;
  email: string;
  username?: string;
  displayName?: string;
  status: string;
  emailVerified?: boolean;
  createdAt?: string;
}

export interface SessionDto {
  sessionId: string;
  expiresAt: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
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
