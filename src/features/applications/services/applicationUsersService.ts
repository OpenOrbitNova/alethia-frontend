import { request, ApiResponse } from '../../../services/apiClient';

export interface ApplicationUser {
  id?: string;
  userId: string;
  email: string;
  displayName: string;
  status: string;
  roles?: string[];
  firstLoginAt?: string;
  lastLoginAt?: string;
  activeSessionCount?: number;
}

export interface ApplicationUsersPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ApplicationUsersResponse {
  data: ApplicationUser[];
  pagination: ApplicationUsersPagination;
}

export async function getApplicationUsers(
  applicationId: string,
  page = 1,
  limit = 20,
): Promise<ApplicationUsersResponse> {
  const res = await request<ApiResponse<ApplicationUser[]> & { pagination: ApplicationUsersPagination }>(
    `/api/v1/applications/${applicationId}/users?page=${page}&limit=${limit}`,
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

