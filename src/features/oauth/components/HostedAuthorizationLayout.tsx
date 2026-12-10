import React from 'react';
import { ShieldCheck } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { ApplicationBranding, resolveThemeStyles } from '../types/branding';
import { ShowcaseContent } from './ShowcaseContent';

export interface HostedAuthorizationLayoutProps {
  appName: string;
  orgName: string;
  description?: string;
  logoUrl?: string;
  tagline?: string;
  accessPolicyType?: string;
  branding?: ApplicationBranding | null;
  themeParam?: string;
  children: React.ReactNode;
  authMode?: 'signin' | 'signup';
  isConsentStep?: boolean;
  isStatusView?: boolean;
  forceMobileLayout?: boolean;
}

export const HostedAuthorizationLayout: React.FC<HostedAuthorizationLayoutProps> = ({
  appName,
  orgName,
  description,
  logoUrl,
  tagline,
  accessPolicyType,
  branding,
  themeParam,
  children,
  authMode = 'signin',
  isConsentStep = false,
  isStatusView = false,
  forceMobileLayout = false,
}) => {
  const layout = branding?.layout || 'CARD_CENTERED';
  const themeStyles = resolveThemeStyles(branding, themeParam);
  const isDark = themeStyles.isDark;
  const isGenericDefault = appName === 'Application';
  const resolvedLogoUrl = logoUrl || branding?.logoUrl;
  const resolvedTagline =
    tagline ||
    branding?.tagline ||
    description ||
    (isStatusView && isGenericDefault
      ? 'Central Single Sign-On and Access Management'
      : 'Seamless identity & access orchestration');

  // 1. SPLIT LEFT LAYOUT
  if (layout === 'SPLIT_LEFT') {
    return (
      <div
        data-testid="layout-split-left"
        className={`${
          forceMobileLayout ? 'min-h-full flex-col' : 'min-h-screen lg:flex-row flex-col'
        } w-full flex transition-colors duration-300 overflow-x-hidden`}
        style={{
          backgroundColor: themeStyles.backgroundColor,
          color: themeStyles.textColor,
          ...themeStyles.styleObject,
        }}
      >
        {/* Brand Showcase (Left on desktop, Top on mobile) */}
        <div
          className={`${
            forceMobileLayout
              ? 'w-full p-4 sm:p-6 border-b'
              : 'w-full lg:w-1/2 p-5 sm:p-8 lg:p-14 xl:p-16 border-b lg:border-b-0 lg:border-r'
          } flex flex-col justify-between relative overflow-hidden shrink-0 ${
            isDark ? 'border-slate-800/80 bg-slate-950/60' : 'border-slate-200 bg-slate-50/80'
          }`}
          style={{ backgroundColor: themeStyles.cardBackgroundColor }}
        >
          {/* Ambient Glow */}
          <div
            className="absolute -top-32 -left-32 w-72 sm:w-96 h-72 sm:h-96 rounded-full blur-3xl opacity-20 pointer-events-none"
            style={{ backgroundColor: themeStyles.primaryColor }}
          />
          <div
            className="absolute -bottom-32 -right-32 w-72 sm:w-96 h-72 sm:h-96 rounded-full blur-3xl opacity-15 pointer-events-none"
            style={{ backgroundColor: themeStyles.accentColor }}
          />

          <div className="relative z-10">
            <div className="flex items-center space-x-3 mb-4 sm:mb-6 lg:mb-8">
              <BrandLogo logoUrl={resolvedLogoUrl} name={appName} size="lg" />
              <div>
                <h1 className="text-xl sm:text-2xl font-bold tracking-tight">{appName}</h1>
                <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  by <span className="font-medium opacity-90">{orgName}</span>
                </p>
              </div>
            </div>

            <div className="mt-3 sm:mt-6 lg:mt-12">
              <ShowcaseContent
                tagline={resolvedTagline}
                subtext={branding?.subtext}
                bulletPoints={branding?.bulletPoints}
                showcaseMarkdown={branding?.showcaseMarkdown}
                fallbackDescription={description}
                primaryColor={themeStyles.primaryColor}
                textColor={themeStyles.textColor}
                isDark={isDark}
              />
            </div>
          </div>

          <div className="relative z-10 pt-4 sm:pt-6 mt-4 sm:mt-6 lg:mt-auto flex items-center justify-between text-xs opacity-75">
            <div className="flex items-center space-x-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-500" />
              <span>Secured by Alethia Identity</span>
            </div>
            {accessPolicyType && (
              <span className="capitalize font-medium">
                Policy: {accessPolicyType.replace('_', ' ').toLowerCase()}
              </span>
            )}
          </div>
        </div>

        {/* Content Pane (Right on desktop, Bottom on mobile) */}
        <div
          className={`${
            forceMobileLayout
              ? 'w-full p-4 sm:p-6'
              : 'w-full lg:w-1/2 p-4 sm:p-8 lg:p-12'
          } flex flex-col justify-center items-center flex-1`}
        >
          <div className="max-w-md w-full">
            <div className="mb-4 sm:mb-6">
              <h2 className="text-lg sm:text-xl font-bold tracking-tight">
                {isConsentStep
                  ? `Authorize ${appName}`
                  : `${authMode === 'signup' ? 'Create account for' : 'Sign in to'} ${appName}`}
              </h2>
              <p className={`text-xs mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                {isConsentStep
                  ? 'Review requested application permissions'
                  : authMode === 'signup'
                  ? 'Fill in your details to get started'
                  : 'Sign in to continue to ' + appName}
              </p>
            </div>

            {children}
          </div>
        </div>
      </div>
    );
  }

  // 2. SPLIT RIGHT LAYOUT
  if (layout === 'SPLIT_RIGHT') {
    return (
      <div
        data-testid="layout-split-right"
        className={`${
          forceMobileLayout
            ? 'min-h-full flex-col-reverse'
            : 'min-h-screen lg:flex-row flex-col-reverse'
        } w-full flex transition-colors duration-300 overflow-x-hidden`}
        style={{
          backgroundColor: themeStyles.backgroundColor,
          color: themeStyles.textColor,
          ...themeStyles.styleObject,
        }}
      >
        {/* Content Pane (Left on desktop, Bottom on mobile with flex-col-reverse) */}
        <div
          className={`${
            forceMobileLayout
              ? 'w-full p-4 sm:p-6'
              : 'w-full lg:w-1/2 p-4 sm:p-8 lg:p-12'
          } flex flex-col justify-center items-center flex-1`}
        >
          <div className="max-w-md w-full">
            <div className="mb-4 sm:mb-6">
              <h2 className="text-lg sm:text-xl font-bold tracking-tight">
                {isConsentStep
                  ? `Authorize ${appName}`
                  : `${authMode === 'signup' ? 'Create account for' : 'Sign in to'} ${appName}`}
              </h2>
              <p className={`text-xs mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                {isConsentStep
                  ? 'Review requested application permissions'
                  : authMode === 'signup'
                  ? 'Fill in your details to get started'
                  : 'Sign in to continue to ' + appName}
              </p>
            </div>

            {children}
          </div>
        </div>

        {/* Brand Showcase (Right on desktop, Top on mobile with flex-col-reverse) */}
        <div
          className={`${
            forceMobileLayout
              ? 'w-full p-4 sm:p-6 border-b'
              : 'w-full lg:w-1/2 p-5 sm:p-8 lg:p-14 xl:p-16 border-b lg:border-b-0 lg:border-l'
          } flex flex-col justify-between relative overflow-hidden shrink-0 ${
            isDark ? 'border-slate-800/80 bg-slate-950/60' : 'border-slate-200 bg-slate-50/80'
          }`}
          style={{ backgroundColor: themeStyles.cardBackgroundColor }}
        >
          {/* Ambient Glow */}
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
              <BrandLogo logoUrl={resolvedLogoUrl} name={appName} size="lg" />
              <div>
                <h1 className="text-xl sm:text-2xl font-bold tracking-tight">{appName}</h1>
                <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  by <span className="font-medium opacity-90">{orgName}</span>
                </p>
              </div>
            </div>

            <div className="mt-3 sm:mt-6 lg:mt-12">
              <ShowcaseContent
                tagline={resolvedTagline}
                subtext={branding?.subtext}
                bulletPoints={
                  branding?.bulletPoints && branding.bulletPoints.length > 0
                    ? branding.bulletPoints
                    : [
                        'Protected with end-to-end cryptographic integrity',
                        'Seamless social & single sign-on federation',
                        'Dynamic organizational policy verification',
                      ]
                }
                showcaseMarkdown={branding?.showcaseMarkdown}
                fallbackDescription={description}
                primaryColor={themeStyles.primaryColor}
                textColor={themeStyles.textColor}
                isDark={isDark}
              />
            </div>
          </div>

          <div className="relative z-10 pt-4 sm:pt-6 mt-4 sm:mt-6 lg:mt-auto flex items-center justify-between text-xs opacity-75">
            <div className="flex items-center space-x-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-500" />
              <span>Secured by Alethia Identity</span>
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
  }

  // 3. MINIMAL LAYOUT
  if (layout === 'MINIMAL') {
    return (
      <div
        data-testid="layout-minimal"
        className={`${
          forceMobileLayout ? 'min-h-full' : 'min-h-screen'
        } flex flex-col items-center justify-center p-6 transition-colors duration-300`}
        style={{
          backgroundColor: themeStyles.backgroundColor,
          color: themeStyles.textColor,
          ...themeStyles.styleObject,
        }}
      >
        <div className="max-w-sm w-full space-y-8">
          <div className="text-center space-y-3">
            <div className="inline-flex items-center space-x-1.5 text-xs text-emerald-600 font-semibold mb-2">
              <ShieldCheck className="w-4 h-4" />
              <span>Secured by Alethia Identity</span>
            </div>
            <BrandLogo logoUrl={resolvedLogoUrl} name={appName} size="lg" className="mx-auto" />
            <h1 className="text-2xl font-bold tracking-tight">{appName}</h1>
            <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              Sign in via <span className="font-medium opacity-90">{orgName}</span>
            </p>
          </div>

          <div
            className="p-6 rounded-2xl border"
            style={{
              backgroundColor: themeStyles.cardBackgroundColor,
              borderColor: themeStyles.borderColor,
              borderRadius: themeStyles.borderRadius,
            }}
          >
            <div className="mb-4">
              <h2 className="text-lg font-bold tracking-tight">
                {isConsentStep
                  ? `Authorize ${appName}`
                  : `${authMode === 'signup' ? 'Create account for' : 'Sign in to'} ${appName}`}
              </h2>
            </div>
            {children}
          </div>
        </div>
      </div>
    );
  }

  // 4. CARD CENTERED LAYOUT (Default)
  return (
    <div
      data-testid="layout-card-centered"
      className={`${
        forceMobileLayout ? 'min-h-full' : 'min-h-screen'
      } flex flex-col items-center justify-center p-4 transition-colors duration-300`}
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
          <div className="inline-flex items-center space-x-1.5 text-xs text-emerald-600 font-semibold mb-3">
            <ShieldCheck className="w-4 h-4" />
            <span>Secured by Alethia Identity</span>
          </div>

          <div className="flex items-center space-x-3 mb-4">
            <BrandLogo logoUrl={resolvedLogoUrl} name={appName} size="md" />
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
          <div className="mb-4">
            <h2 className="text-lg font-bold tracking-tight">
              {isConsentStep
                ? `Authorize ${appName}`
                : `${authMode === 'signup' ? 'Create account for' : 'Sign in to'} ${appName}`}
            </h2>
          </div>
          {children}
        </div>
      </div>
    </div>
  );
};
