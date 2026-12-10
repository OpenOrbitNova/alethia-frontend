import { request, ApiResponse } from '../../../services/apiClient';
import { ApplicationBranding } from '../types/branding';

export interface HostedLoginConfig {
  session: {
    id: string;
    redirectUri: string;
    state: string;
  };
  application: {
    id: string;
    name: string;
    slug: string;
    description?: string;
    clientId: string;
    branding?: ApplicationBranding;
  };
  organization: {
    name: string;
    slug: string;
  };
  authentication: {
    password: boolean;
    google: boolean;
    github: boolean;
  };
  accessPolicy: {
    type: 'PUBLIC' | 'INVITE_ONLY' | 'DOMAIN_RESTRICTED';
    allowedDomains?: string[];
  };
}

export interface HostedLoginAuthorizeResponse {
  code: string;
  state: string;
  redirect_uri: string;
  redirect_url: string;
}

export interface HostedLoginAuthorizeInput {
  token: string;
  email?: string;
  password?: string;
  invitationToken?: string;
  mode?: 'login' | 'signup';
  isSignUp?: boolean;
  name?: string;
  firstName?: string;
  lastName?: string;
}

export async function getHostedLoginConfig(
  token: string,
): Promise<ApiResponse<HostedLoginConfig>> {
  return request<ApiResponse<HostedLoginConfig>>(
    `/api/v1/hosted-login/config?token=${encodeURIComponent(token)}`,
    {
      method: 'GET',
    },
  );
}

export async function authorizeHostedLogin(
  input: HostedLoginAuthorizeInput,
): Promise<ApiResponse<HostedLoginAuthorizeResponse>> {
  return request<ApiResponse<HostedLoginAuthorizeResponse>>(
    '/api/v1/hosted-login/authorize',
    {
      method: 'POST',
      body: JSON.stringify(input),
    },
  );
}

