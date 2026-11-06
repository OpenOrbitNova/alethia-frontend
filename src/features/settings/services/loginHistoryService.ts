import { request, ApiResponse } from '../../../services/apiClient';

export interface LoginHistoryDevice {
  browser?: string;
  os?: string;
  type?: string;
}

export interface LoginHistoryItem {
  id: string;
  timestamp?: string;
  createdAt?: string;
  status: 'SUCCESS' | 'FAILURE';
  authenticationMethod?: string;
  type?: string;
  ipAddress?: string;
  userAgent?: string;
  device?: string | LoginHistoryDevice;
  application?: {
    id: string;
    name: string;
  };
}

export interface LoginHistoryPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface LoginHistoryResponse {
  data: LoginHistoryItem[];
  pagination: LoginHistoryPagination;
}

export async function getLoginHistory(page = 1, limit = 25): Promise<LoginHistoryResponse> {
  const res = await request<ApiResponse<LoginHistoryItem[]> & { pagination: LoginHistoryPagination }>(
    `/api/v1/users/me/login-history?page=${page}&limit=${limit}`,
  );

  return {
    data: res.data || [],
    pagination: res.pagination || {
      page,
      limit,
      total: res.data?.length || 0,
      totalPages: 1,
    },
  };
}
