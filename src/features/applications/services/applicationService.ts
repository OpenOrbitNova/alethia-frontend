import { request, ApiResponse } from '../../../services/apiClient';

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
}

export interface CreateApplicationResponseData {
  application: ApplicationDto;
  credentials: ApplicationCredentials;
}

export interface UpdateApplicationRequest {
  name?: string;
  description?: string;
  authMethods?: AuthMethod[];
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
