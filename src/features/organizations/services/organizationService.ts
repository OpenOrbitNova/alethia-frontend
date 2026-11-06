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

export interface OrganizationMemberUser {
  id: string;
  email: string;
  displayName: string;
  username?: string;
  avatarUrl?: string;
  status: string;
}

export interface OrganizationMemberItem {
  id: string;
  organizationId: string;
  user: OrganizationMemberUser;
  role: OrganizationMemberRole;
  createdAt: string;
  updatedAt: string;
}

export interface AddMemberRequest {
  email: string;
  role: 'ADMIN' | 'DEVELOPER' | 'VIEWER';
}

export interface UpdateMemberRoleRequest {
  role: 'ADMIN' | 'DEVELOPER' | 'VIEWER';
}

export async function getOrganizationMembers(
  idOrSlug: string,
): Promise<ApiResponse<{ members: OrganizationMemberItem[] }>> {
  return request<ApiResponse<{ members: OrganizationMemberItem[] }>>(
    `/api/v1/organizations/${idOrSlug}/members`,
    { method: 'GET' },
  );
}

export async function addOrganizationMember(
  idOrSlug: string,
  payload: AddMemberRequest,
): Promise<ApiResponse<{ member: OrganizationMemberItem }>> {
  return request<ApiResponse<{ member: OrganizationMemberItem }>>(
    `/api/v1/organizations/${idOrSlug}/members`,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
  );
}

export async function updateOrganizationMemberRole(
  idOrSlug: string,
  memberId: string,
  payload: UpdateMemberRoleRequest,
): Promise<ApiResponse<{ member: OrganizationMemberItem }>> {
  return request<ApiResponse<{ member: OrganizationMemberItem }>>(
    `/api/v1/organizations/${idOrSlug}/members/${memberId}`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    },
  );
}

export async function removeOrganizationMember(
  idOrSlug: string,
  memberId: string,
): Promise<ApiResponse<{ message: string }>> {
  return request<ApiResponse<{ message: string }>>(
    `/api/v1/organizations/${idOrSlug}/members/${memberId}`,
    { method: 'DELETE' },
  );
}

