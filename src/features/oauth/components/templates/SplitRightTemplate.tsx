import React from 'react';
import { ShieldCheck, CheckCircle2 } from 'lucide-react';
import { BrandLogo } from '../BrandLogo';
import { AuthFormView } from '../AuthFormView';
import { LayoutTemplateProps } from './CardCenteredTemplate';

export const SplitRightTemplate: React.FC<LayoutTemplateProps> = (props) => {
  const {
    appName,
    orgName,
    description,
    logoUrl,
    accessPolicyType,
    themeStyles,
  } = props;

  const isDark = themeStyles.isDark;
  const tagline = props.config?.application?.branding?.tagline || description || 'Secure, isolated authentication experience';

  return (
    <div
      data-testid="layout-split-right"
      className="min-h-screen w-full flex flex-col-reverse lg:flex-row transition-colors duration-300 overflow-x-hidden"
      style={{
        backgroundColor: themeStyles.backgroundColor,
        color: themeStyles.textColor,
        ...themeStyles.styleObject,
      }}
    >
      {/* Form Area (Left on desktop, Bottom on mobile) */}
      <div className="w-full lg:w-1/2 p-4 sm:p-8 lg:p-12 flex flex-col justify-center items-center flex-1">
        <div className="max-w-md w-full">
          <div className="mb-4 sm:mb-6">
            <h2 className="text-lg sm:text-xl font-bold tracking-tight">
              {props.authMode === 'signup' ? 'Create your account' : 'Welcome back'}
            </h2>
            <p className={`text-xs mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              {props.authMode === 'signup'
                ? 'Fill in your details to get started'
                : 'Sign in to continue to ' + appName}
            </p>
          </div>

          <AuthFormView {...props} layout="SPLIT_RIGHT" />
        </div>
      </div>

      {/* Brand Showcase (Right on desktop, Top on mobile) */}
      <div
        className={`w-full lg:w-1/2 p-5 sm:p-8 lg:p-14 xl:p-16 flex flex-col justify-between relative overflow-hidden border-b lg:border-b-0 lg:border-l shrink-0 ${
          isDark ? 'border-slate-800/80 bg-slate-950/60' : 'border-slate-200 bg-slate-50/80'
        }`}
        style={{
          backgroundColor: themeStyles.cardBackgroundColor,
        }}
      >
        {/* Ambient Gradient Glow */}
        <div
          className="absolute -top-32 -right-32 w-72 sm:w-96 h-72 sm:h-96 rounded-full blur-3xl opacity-20 pointer-events-none"
          style={{ backgroundColor: themeStyles.primaryColor }}
        />
        <div
          className="absolute -bottom-32 -left-32 w-72 sm:w-96 h-72 sm:h-96 rounded-full blur-3xl opacity-15 pointer-events-none"
          style={{ backgroundColor: themeStyles.accentColor }}
        />

        <div className="relative z-10">
          <div className="flex items-center space-x-3 mb-4 sm:mb-6 lg:mb-8">
            <BrandLogo logoUrl={logoUrl} name={appName} size="lg" />
            <div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight">{appName}</h1>
              <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                by <span className="font-medium opacity-90">{orgName}</span>
              </p>
            </div>
          </div>

          <div className="mt-4 sm:mt-6 lg:mt-16 space-y-4 max-w-lg">
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight leading-tight">
              {tagline}
            </h2>
            {description && (
              <p className={`text-xs sm:text-sm leading-relaxed ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                {description}
              </p>
            )}

            <div className="pt-4 sm:pt-6 space-y-2.5 sm:space-y-3">
              <div className="flex items-center space-x-2.5 text-xs sm:text-sm">
                <CheckCircle2 className="w-4 h-4 shrink-0" style={{ color: themeStyles.primaryColor }} />
                <span className={isDark ? 'text-slate-300' : 'text-slate-600'}>
                  Protected with end-to-end cryptographic integrity
                </span>
              </div>
              <div className="flex items-center space-x-2.5 text-xs sm:text-sm">
                <CheckCircle2 className="w-4 h-4 shrink-0" style={{ color: themeStyles.primaryColor }} />
                <span className={isDark ? 'text-slate-300' : 'text-slate-600'}>
                  Seamless social & single sign-on federation
                </span>
              </div>
              <div className="flex items-center space-x-2.5 text-xs sm:text-sm">
                <CheckCircle2 className="w-4 h-4 shrink-0" style={{ color: themeStyles.primaryColor }} />
                <span className={isDark ? 'text-slate-300' : 'text-slate-600'}>
                  Dynamic organizational policy verification
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Footer in showcase pane */}
        <div className="relative z-10 pt-4 sm:pt-6 mt-4 sm:mt-6 lg:mt-auto flex items-center justify-between text-xs opacity-75">
          <div className="flex items-center space-x-1.5">
            <ShieldCheck className="w-4 h-4" style={{ color: themeStyles.primaryColor }} />
            <span>Alethia Identity Platform</span>
          </div>
          {accessPolicyType && (
            <span className="capitalize font-medium">
              Policy: {accessPolicyType.replace('_', ' ').toLowerCase()}
            </span>
          )}
        </div>
      </div>
    </div>
  );
};

