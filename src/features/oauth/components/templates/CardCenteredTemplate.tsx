import React from 'react';
import { BrandLogo } from '../BrandLogo';
import { AuthFormView, AuthFormViewProps } from '../AuthFormView';

export interface LayoutTemplateProps extends AuthFormViewProps {
  appName: string;
  orgName: string;
  description?: string;
  logoUrl?: string;
  accessPolicyType?: string;
}

export const CardCenteredTemplate: React.FC<LayoutTemplateProps> = (props) => {
  const {
    appName,
    orgName,
    description,
    logoUrl,
    accessPolicyType,
    themeStyles,
  } = props;

  const isDark = themeStyles.isDark;

  return (
    <div
      data-testid="layout-card-centered"
      className="min-h-screen flex flex-col items-center justify-center p-4 transition-colors duration-300"
      style={{
        backgroundColor: themeStyles.backgroundColor,
        color: themeStyles.textColor,
        ...themeStyles.styleObject,
      }}
    >
      <div
        className={`max-w-md w-full shadow-2xl overflow-hidden border transition-all ${
          isDark ? 'border-slate-800' : 'border-slate-200'
        }`}
        style={{
          backgroundColor: themeStyles.cardBackgroundColor,
          borderRadius: themeStyles.borderRadius,
        }}
      >
        {/* Header with App & Organization Branding */}
        <div
          className={`p-8 pb-6 border-b ${
            isDark
              ? 'border-slate-800 bg-gradient-to-b from-white/[0.04] to-transparent'
              : 'border-slate-100 bg-gradient-to-b from-slate-50 to-transparent'
          }`}
        >
          <div className="flex items-center space-x-3 mb-4">
            <BrandLogo logoUrl={logoUrl} name={appName} size="md" />
            <div>
              <h1 className="text-xl font-bold tracking-tight">{appName}</h1>
              <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                Provided by <span className="font-medium opacity-90">{orgName}</span>
              </p>
            </div>
          </div>

          {description && (
            <p className={`text-sm leading-relaxed ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
              {description}
            </p>
          )}

          {/* Access Policy Badge */}
          {accessPolicyType && (
            <div className="mt-4 flex items-center space-x-2 text-xs">
              <span className={isDark ? 'text-slate-500' : 'text-slate-400'}>Access Policy:</span>
              {accessPolicyType === 'PUBLIC' && (
                <span className="px-2 py-0.5 rounded-full bg-emerald-950/60 text-emerald-400 border border-emerald-500/30 font-medium">
                  Public Access
                </span>
              )}
              {accessPolicyType === 'INVITE_ONLY' && (
                <span className="px-2 py-0.5 rounded-full bg-amber-950/60 text-amber-400 border border-amber-500/30 font-medium">
                  Invite Only
                </span>
              )}
              {accessPolicyType === 'DOMAIN_RESTRICTED' && (
                <span className="px-2 py-0.5 rounded-full bg-blue-950/60 text-blue-400 border border-blue-500/30 font-medium">
                  Domain Restricted
                </span>
              )}
            </div>
          )}
        </div>

        {/* Content Body */}
        <div className="p-8">
          <AuthFormView {...props} layout="CARD_CENTERED" />
        </div>
      </div>
    </div>
  );
};

