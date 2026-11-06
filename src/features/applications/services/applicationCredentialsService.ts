import { request, ApiResponse } from '../../../services/apiClient';

export interface RotateClientSecretResponse {
  applicationId: string;
  clientId: string;
  clientSecret: string;
  clientSecretRotatedAt: string;
  warning: string;
}

export async function rotateClientSecret(
  applicationId: string,
): Promise<RotateClientSecretResponse> {
  const res = await request<ApiResponse<RotateClientSecretResponse>>(
    `/api/v1/applications/${applicationId}/credentials/rotate`,
    {
      method: 'POST',
    },
  );
  if (!res.data) {
    throw new Error('Failed to rotate client secret');
  }
  return res.data;
}
