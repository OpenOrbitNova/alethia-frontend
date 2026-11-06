import { request, ApiResponse } from '../../../services/apiClient';

export interface AccessPolicyDto {
  type: 'PUBLIC' | 'INVITE_ONLY' | 'DOMAIN_RESTRICTED';
  allowedDomains: string[];
}

export interface ApplicationInvitationDto {
  _id: string;
  applicationId: string;
  email: string;
  status: 'PENDING' | 'ACCEPTED' | 'REVOKED' | 'EXPIRED';
  token: string;
  invitedByUserId: string;
  expiresAt: string;
  createdAt: string;
  updatedAt: string;
}

export async function getAccessPolicy(
  applicationId: string,
): Promise<ApiResponse<AccessPolicyDto>> {
  return request<ApiResponse<AccessPolicyDto>>(
    `/api/v1/applications/${applicationId}/access-policy`,
    {
      method: 'GET',
    },
  );
}

export async function updateAccessPolicy(
  applicationId: string,
  policy: {
    type: 'PUBLIC' | 'INVITE_ONLY' | 'DOMAIN_RESTRICTED';
    allowedDomains?: string[];
  },
): Promise<ApiResponse<AccessPolicyDto>> {
  return request<ApiResponse<AccessPolicyDto>>(
    `/api/v1/applications/${applicationId}/access-policy`,
    {
      method: 'PUT',
      body: JSON.stringify(policy),
    },
  );
}

export async function listInvitations(
  applicationId: string,
): Promise<ApiResponse<ApplicationInvitationDto[]>> {
  return request<ApiResponse<ApplicationInvitationDto[]>>(
    `/api/v1/applications/${applicationId}/invitations`,
    {
      method: 'GET',
    },
  );
}

export async function createInvitation(
  applicationId: string,
  input: { email: string; expiresDays?: number },
): Promise<ApiResponse<ApplicationInvitationDto>> {
  return request<ApiResponse<ApplicationInvitationDto>>(
    `/api/v1/applications/${applicationId}/invitations`,
    {
      method: 'POST',
      body: JSON.stringify(input),
    },
  );
}

export async function revokeInvitation(
  applicationId: string,
  invitationId: string,
): Promise<ApiResponse<{ message: string }>> {
  return request<ApiResponse<{ message: string }>>(
    `/api/v1/applications/${applicationId}/invitations/${invitationId}`,
    {
      method: 'DELETE',
    },
  );
}

