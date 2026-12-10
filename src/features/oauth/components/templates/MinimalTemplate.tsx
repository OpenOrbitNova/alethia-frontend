import React from 'react';
import { BrandLogo } from '../BrandLogo';
import { AuthFormView } from '../AuthFormView';
import { LayoutTemplateProps } from './CardCenteredTemplate';

export const MinimalTemplate: React.FC<LayoutTemplateProps> = (props) => {
  const {
    appName,
    orgName,
    logoUrl,
    themeStyles,
  } = props;

  const isDark = themeStyles.isDark;

  return (
    <div
      data-testid="layout-minimal"
      className="min-h-screen flex flex-col items-center justify-center p-6 transition-colors duration-300"
      style={{
        backgroundColor: themeStyles.backgroundColor,
        color: themeStyles.textColor,
        ...themeStyles.styleObject,
      }}
    >
      <div className="max-w-sm w-full space-y-8">
        {/* Sleek Minimal Header */}
        <div className="text-center space-y-3">
          <BrandLogo logoUrl={logoUrl} name={appName} size="lg" className="mx-auto" />
          <h1 className="text-2xl font-bold tracking-tight">{appName}</h1>
          <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            Sign in via <span className="font-medium opacity-90">{orgName}</span>
          </p>
        </div>

        {/* Form Body */}
        <div
          className="p-6 rounded-2xl border"
          style={{
            backgroundColor: themeStyles.cardBackgroundColor,
            borderColor: themeStyles.borderColor,
            borderRadius: themeStyles.borderRadius,
          }}
        >
          <AuthFormView {...props} layout="MINIMAL" />
        </div>
      </div>
    </div>
  );
};

