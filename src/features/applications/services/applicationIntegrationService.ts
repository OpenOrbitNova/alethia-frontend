import { request, ApiResponse } from '../../../services/apiClient';

export interface ApplicationIntegrationMetadata {
  applicationId: string;
  name: string;
  slug: string;
  clientId: string;
  issuer: string;
  authorizationEndpoint: string;
  tokenEndpoint: string;
  userinfoEndpoint: string;
  revocationEndpoint: string;
  jwksEndpoint: string;
  discoveryEndpoint: string;
  redirectUris: string[];
  allowedOrigins: string[];
  authMethods: string[];
  supportedScopes: string[];
  responseTypesSupported: string[];
  grantTypesSupported: string[];
}

export async function getIntegrationMetadata(
  applicationId: string,
): Promise<ApplicationIntegrationMetadata> {
  const res = await request<ApiResponse<ApplicationIntegrationMetadata>>(
    `/api/v1/applications/${applicationId}/integration`,
  );
  if (!res.data) {
    throw new Error('Failed to load integration metadata');
  }
  return res.data;
}
