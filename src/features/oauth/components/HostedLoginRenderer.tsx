import React from 'react';
import { HostedLoginConfig } from '../services/hostedLoginService';
import { resolveThemeStyles } from '../types/branding';
import { HostedAuthorizationLayout } from './HostedAuthorizationLayout';
import { AuthFormView } from './AuthFormView';

export interface HostedLoginRendererProps {
  config: HostedLoginConfig;
  authMode: 'signin' | 'signup';
  setAuthMode: (mode: 'signin' | 'signup') => void;
  email: string;
  setEmail: (val: string) => void;
  password: string;
  setPassword: (val: string) => void;
  name?: string;
  setName?: (val: string) => void;
  firstName?: string;
  setFirstName?: (val: string) => void;
  lastName?: string;
  setLastName?: (val: string) => void;
  confirmPassword?: string;
  setConfirmPassword?: (val: string) => void;
  invitationToken: string;
  setInvitationToken: (val: string) => void;
  isAuthorizing: boolean;
  errorMessage: string | null;
  errorType: 'GENERIC' | 'INVITATION_REQUIRED' | 'DOMAIN_NOT_ALLOWED' | 'USER_SUSPENDED' | 'EXPIRED';
  handlePasswordSubmit: (e: React.FormEvent) => void;
  handleSocialLogin: (provider: 'google' | 'github') => void;
  themeParam?: string;
  previewBrandingOverride?: HostedLoginConfig['application']['branding'];
  onCancel?: () => void;
  submitButtonText?: string;
  forceMobileLayout?: boolean;
}

export const HostedLoginRenderer: React.FC<HostedLoginRendererProps> = (props) => {
  const { config, previewBrandingOverride, themeParam, onCancel, submitButtonText, forceMobileLayout } = props;

  const branding = previewBrandingOverride || config.application.branding;
  const themeStyles = resolveThemeStyles(branding, themeParam);

  return (
    <HostedAuthorizationLayout
      appName={config.application.name}
      orgName={config.organization.name}
      description={config.application.description}
      branding={branding}
      themeParam={themeParam}
      accessPolicyType={config.accessPolicy?.type}
      authMode={props.authMode}
      isConsentStep={false}
      forceMobileLayout={forceMobileLayout}
    >
      <AuthFormView
        {...props}
        layout={branding?.layout || config.application.branding?.layout || 'CARD_CENTERED'}
        appName={config.application.name}
        accessPolicyType={config.accessPolicy?.type}
        onCancel={onCancel}
        submitButtonText={submitButtonText}
        themeStyles={themeStyles}
      />
    </HostedAuthorizationLayout>
  );
};
