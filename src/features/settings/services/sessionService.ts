import { request, ApiResponse } from '../../../services/apiClient';

export interface DeviceInfo {
  type: 'desktop' | 'mobile' | 'tablet' | 'bot' | 'other';
  browser: string;
  os: string;
}

export interface SessionItem {
  sessionId: string;
  application?: {
    id: string;
    name: string;
    slug?: string;
  };
  device: DeviceInfo;
  ipAddress?: string;
  createdAt: string;
  lastActiveAt: string;
  expiresAt: string;
  status: string;
  current: boolean;
}

export interface GetSessionsResponse {
  sessions: SessionItem[];
}

export interface RevokeSessionResponse {
  message: string;
  sessionId: string;
  isCurrentSession: boolean;
}

export interface RevokeAllSessionsResponse {
  message: string;
  revokedCount: number;
  currentSessionRevoked: boolean;
}

export async function getSessions(): Promise<SessionItem[]> {
  const res = await request<ApiResponse<GetSessionsResponse>>('/api/v1/users/me/sessions', {
    method: 'GET',
  });
  return res.data?.sessions || [];
}

export async function revokeSession(sessionId: string): Promise<RevokeSessionResponse> {
  const res = await request<ApiResponse<RevokeSessionResponse>>(
    `/api/v1/users/me/sessions/${encodeURIComponent(sessionId)}`,
    {
      method: 'DELETE',
    },
  );
  return res.data || { message: 'Session revoked', sessionId, isCurrentSession: false };
}

export async function revokeAllSessions(
  excludeCurrentSession = false,
): Promise<RevokeAllSessionsResponse> {
  const res = await request<ApiResponse<RevokeAllSessionsResponse>>(
    '/api/v1/users/me/sessions/revoke-all',
    {
      method: 'POST',
      body: JSON.stringify({ excludeCurrentSession }),
    },
  );
  return (
    res.data || {
      message: 'All sessions revoked',
      revokedCount: 0,
      currentSessionRevoked: !excludeCurrentSession,
    }
  );
}

