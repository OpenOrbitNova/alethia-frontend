import { request, ApiResponse } from '../../../services/apiClient';

export interface ConnectedProvider {
  id: string;
  provider: string;
  providerEmail?: string;
  linkedAt: string;
}

export interface ConnectedIdentitiesData {
  hasPassword: boolean;
  providers: ConnectedProvider[];
}

export async function getConnectedIdentities(): Promise<ConnectedIdentitiesData> {
  const res = await request<ApiResponse<ConnectedIdentitiesData>>('/api/v1/users/me/identities');
  return res.data || { hasPassword: true, providers: [] };
}

export async function unlinkProvider(provider: string): Promise<void> {
  await request<ApiResponse>(`/api/v1/users/me/identities/${provider}`, {
    method: 'DELETE',
  });
}
