import { request, ApiResponse } from '../../../services/apiClient';

export type OrganizationMemberRole = 'OWNER' | 'ADMIN' | 'DEVELOPER' | 'VIEWER';

export interface OrganizationDto {
  id: string;
  name: string;
  slug: string;
  description?: string;
  ownerId: string;
  status: 'ACTIVE' | 'SUSPENDED' | 'ARCHIVED' | 'DEACTIVATED';
  createdAt: string;
  updatedAt: string;
}

export interface OrganizationListItem {
  organization: OrganizationDto;
  role: OrganizationMemberRole;
}

export interface OrganizationResponseData {
  organization: OrganizationDto;
  role: OrganizationMemberRole;
}

export interface CreateOrganizationRequest {
  name: string;
  slug?: string;
  description?: string;
}

export interface UpdateOrganizationRequest {
  name?: string;
  description?: string;
}

export async function getOrganizations(): Promise<
  ApiResponse<{ organizations: OrganizationListItem[] }>
> {
  return request<ApiResponse<{ organizations: OrganizationListItem[] }>>(
    '/api/v1/organizations',
    {
      method: 'GET',
    },
  );
}

export async function getOrganization(
  idOrSlug: string,
): Promise<ApiResponse<OrganizationResponseData>> {
  return request<ApiResponse<OrganizationResponseData>>(`/api/v1/organizations/${idOrSlug}`, {
    method: 'GET',
  });
}

export async function createOrganization(
  payload: CreateOrganizationRequest,
): Promise<ApiResponse<OrganizationResponseData>> {
  return request<ApiResponse<OrganizationResponseData>>('/api/v1/organizations', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateOrganization(
  idOrSlug: string,
  payload: UpdateOrganizationRequest,
): Promise<ApiResponse<OrganizationResponseData>> {
  return request<ApiResponse<OrganizationResponseData>>(`/api/v1/organizations/${idOrSlug}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function deleteOrganization(
  idOrSlug: string,
): Promise<ApiResponse<{ message: string }>> {
  return request<ApiResponse<{ message: string }>>(`/api/v1/organizations/${idOrSlug}`, {
    method: 'DELETE',
  });
}
