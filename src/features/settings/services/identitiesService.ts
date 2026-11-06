import { request, ApiResponse } from '../../../services/apiClient';

export interface ConnectedProvider {
  id: string;
  provider: string;
  providerEmail?: string;
  email?: string;
  linkedAt?: string;
  connectedAt?: string;
  lastUsedAt?: string;
}

export interface ConnectedIdentitiesData {
  hasPassword: boolean;
  providers: ConnectedProvider[];
}

export async function getConnectedIdentities(): Promise<ConnectedIdentitiesData> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const res = await request<ApiResponse<any>>('/api/v1/users/me/identities');
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const hasPassword = (res as any).hasPassword ?? (res.data as any)?.hasPassword ?? true;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const rawList = Array.isArray(res.data) ? res.data : (res.data as any)?.providers || [];

  return {
    hasPassword,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    providers: rawList.map((item: any) => ({
      id: item.id || item._id,
      provider: item.provider,
      providerEmail: item.email || item.providerEmail,
      email: item.email || item.providerEmail,
      connectedAt: item.connectedAt || item.linkedAt,
      linkedAt: item.linkedAt || item.connectedAt,
      lastUsedAt: item.lastUsedAt || item.updatedAt || item.connectedAt || item.linkedAt,
    })),
  };
}

export async function unlinkProvider(identityIdOrProvider: string): Promise<void> {
  await request<ApiResponse>(`/api/v1/users/me/identities/${identityIdOrProvider}`, {
    method: 'DELETE',
  });
}
