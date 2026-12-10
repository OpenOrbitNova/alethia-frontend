import React, { useState } from 'react';
import {
  Mail,
  Lock,
  User as UserIcon,
  Ticket,
  ArrowRight,
  Loader2,
  AlertTriangle,
  AlertCircle,
  Github,
  KeyRound,
  Eye,
  EyeOff,
  Check,
  X,
} from 'lucide-react';
import { GoogleIcon } from '../../../components/icons/GoogleIcon';
import { HostedLoginConfig } from '../services/hostedLoginService';
import { HostedLoginLayout, ResolvedThemeStyles } from '../types/branding';

export interface AuthFormViewProps {
  layout?: HostedLoginLayout;
  authMode: 'signin' | 'signup';
  setAuthMode: (mode: 'signin' | 'signup') => void;
  email: string;
  setEmail: (val: string) => void;
  password: string;
  setPassword: (val: string) => void;
  // 5 Fields for Sign Up
  firstName?: string;
  setFirstName?: (val: string) => void;
  lastName?: string;
  setLastName?: (val: string) => void;
  confirmPassword?: string;
  setConfirmPassword?: (val: string) => void;
  // Backward compatibility
  name?: string;
  setName?: (val: string) => void;
  // Invitation token
  invitationToken?: string;
  setInvitationToken?: (val: string) => void;
  // Validation errors
  validationErrors?: Record<string, string>;
  isAuthorizing: boolean;
  isCancelling?: boolean;
  errorMessage: string | null;
  errorType?: 'GENERIC' | 'INVITATION_REQUIRED' | 'DOMAIN_NOT_ALLOWED' | 'USER_SUSPENDED' | 'EXPIRED' | null;
  ssoError?: string | null;
  config?: HostedLoginConfig | null;
  hasPassword?: boolean;
  hasGoogle?: boolean;
  hasGithub?: boolean;
  isSubmittingProvider?: 'google' | 'github' | null;
  handlePasswordSubmit: (e: React.FormEvent) => void;
  handleSocialLogin?: (provider: 'google' | 'github') => void;
  onCancel?: () => void;
  appName?: string;
  submitButtonText?: string;
  passwordPlaceholder?: string;
  themeStyles: ResolvedThemeStyles;
  hideFooter?: boolean;
  accessPolicyType?: string;
}

export const AuthFormView: React.FC<AuthFormViewProps> = ({
  authMode,
  setAuthMode,
  email,
  setEmail,
  password,
  setPassword,
  firstName = '',
  setFirstName,
  lastName = '',
  setLastName,
  confirmPassword = '',
  setConfirmPassword,
  name = '',
  setName,
  invitationToken = '',
  setInvitationToken,
  validationErrors = {},
  isAuthorizing,
  isCancelling = false,
  errorMessage,
  errorType = 'GENERIC',
  ssoError,
  config,
  hasPassword = true,
  hasGoogle = false,
  hasGithub = false,
  isSubmittingProvider = null,
  handlePasswordSubmit,
  handleSocialLogin,
  onCancel,
  appName,
  submitButtonText,
  passwordPlaceholder,
  themeStyles,
  layout,
  hideFooter = false,
  accessPolicyType,
}) => {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [focusedField, setFocusedField] = useState<string | null>(null);

  const resolvedPasswordPlaceholder =
    passwordPlaceholder || (config ? '••••••••••••' : '••••••••');

  const isDark = themeStyles.isDark;
  const primaryColor = themeStyles.primaryColor;

  const resolvedLayout = layout || config?.application?.branding?.layout || 'CARD_CENTERED';
  const isSplitLayout = resolvedLayout === 'SPLIT_LEFT' || resolvedLayout === 'SPLIT_RIGHT';
  const dividerBgColor = isSplitLayout ? themeStyles.backgroundColor : themeStyles.cardBackgroundColor;

  // Determine enabled methods
  const allowPassword = config ? config.authentication.password : hasPassword;
  const allowGoogle = config ? config.authentication.google : hasGoogle;
  const allowGithub = config ? config.authentication.github : hasGithub;
  const hasSocial = allowGoogle || allowGithub;

  // Resolved values for name/firstName
  const resolvedFirstName = firstName || (name ? name.split(' ')[0] : '');
  const resolvedLastName = lastName || (name && name.split(' ').length > 1 ? name.split(' ').slice(1).join(' ') : '');

  // Password criteria calculations
  const passwordCriteria = {
    length: password.length >= 8,
    upper: /[A-Z]/.test(password),
    lower: /[a-z]/.test(password),
    number: /[0-9]/.test(password),
    special: /[!@#$%^&*(),.?":{}|<>]/.test(password),
  };

  const doPasswordsMatch = password === confirmPassword;

  // Textbox colors based on active theme
  const inputBg = isDark ? 'rgba(0, 0, 0, 0.45)' : '#ffffff';
  const inputBorder = isDark ? 'rgba(255, 255, 255, 0.14)' : 'rgba(0, 0, 0, 0.15)';
  const inputTextColor = isDark ? '#f8fafc' : '#0f172a';

  const getInputStyle = (fieldName: string, hasError = false): React.CSSProperties => {
    const isFocused = focusedField === fieldName;
    return {
      backgroundColor: inputBg,
      borderColor: hasError
        ? '#ef4444'
        : isFocused
          ? primaryColor
          : inputBorder,
      boxShadow: isFocused ? `0 0 0 3px ${primaryColor}33` : 'none',
      color: inputTextColor,
      borderRadius: themeStyles.borderRadius,
    };
  };

  return (
    <div className="space-y-6">
      {/* Policy / Error Banner */}
      {errorMessage && (
        <div
          data-testid="error-banner"
          className={`p-4 rounded-xl text-sm flex items-start space-x-3 border ${
            errorType === 'INVITATION_REQUIRED'
              ? 'bg-amber-950/40 border-amber-500/30 text-amber-200'
              : errorType === 'DOMAIN_NOT_ALLOWED' || errorType === 'USER_SUSPENDED'
                ? 'bg-rose-950/40 border-rose-500/30 text-rose-200'
                : 'bg-red-950/40 border-red-500/30 text-red-200'
          }`}
        >
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-medium">
              {errorType === 'INVITATION_REQUIRED'
                ? 'Invitation Required'
                : errorType === 'DOMAIN_NOT_ALLOWED'
                  ? 'Unauthorized Email Domain'
                  : errorType === 'USER_SUSPENDED'
                    ? 'Access Suspended'
                    : 'Authentication Error'}
            </p>
            <p className="text-xs opacity-90 leading-relaxed">{errorMessage}</p>
          </div>
        </div>
      )}

      {/* SSO Access Restricted Error */}
      {ssoError && (
        <div className="p-3.5 bg-amber-950/40 border border-amber-500/30 rounded-xl text-xs text-amber-200 flex items-start space-x-2">
          <AlertTriangle className="w-4 h-4 flex-shrink-0 text-amber-400 mt-0.5" />
          <div>
            <p className="font-semibold text-amber-300">Access Restricted</p>
            <p className="mt-0.5">{ssoError}</p>
            <p className="mt-1 opacity-75">Please sign in with an account that has access to this organization.</p>
          </div>
        </div>
      )}

      {/* Social Logins */}
      {hasSocial && (
        <div className="space-y-3">
          {allowGoogle && (
            <button
              type="button"
              onClick={() => handleSocialLogin?.('google')}
              disabled={isAuthorizing || isSubmittingProvider !== null}
              className={`w-full flex items-center justify-center space-x-3 px-4 py-2.5 border text-sm font-medium transition-all duration-150 shadow-sm cursor-pointer disabled:opacity-50 ${
                isDark
                  ? 'border-slate-700 bg-slate-800/80 hover:bg-slate-800 text-white'
                  : 'border-slate-300 bg-white hover:bg-slate-50 text-slate-800'
              }`}
              style={{ borderRadius: themeStyles.borderRadius }}
            >
              {isSubmittingProvider === 'google' ? (
                <Loader2 className="w-4 h-4 animate-spin text-slate-400" />
              ) : (
                <GoogleIcon className="w-4 h-4" />
              )}
              <span>Continue with Google</span>
            </button>
          )}

          {allowGithub && (
            <button
              type="button"
              onClick={() => handleSocialLogin?.('github')}
              disabled={isAuthorizing || isSubmittingProvider !== null}
              className={`w-full flex items-center justify-center space-x-3 px-4 py-2.5 border text-sm font-medium transition-all duration-150 shadow-sm cursor-pointer disabled:opacity-50 ${
                isDark
                  ? 'border-slate-700 bg-slate-800/80 hover:bg-slate-800 text-white'
                  : 'border-[#24292F] bg-[#24292F] hover:bg-[#1B1F23] text-white'
              }`}
              style={{ borderRadius: themeStyles.borderRadius }}
            >
              {isSubmittingProvider === 'github' ? (
                <Loader2 className="w-4 h-4 animate-spin text-white" />
              ) : (
                <Github className="w-4 h-4 text-white" />
              )}
              <span>Continue with GitHub</span>
            </button>
          )}

          {allowPassword && (
            <div className="relative my-4">
              <div className="absolute inset-0 flex items-center">
                <div className={`w-full border-t ${isDark ? 'border-slate-800' : 'border-slate-200'}`} />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span
                  className="px-3 font-medium text-xs tracking-wider"
                  style={{
                    backgroundColor: dividerBgColor,
                    color: isDark ? '#94a3b8' : '#64748b',
                  }}
                >
                  or {authMode === 'signup' ? 'sign up with password' : 'sign in with password'}
                </span>
              </div>
            </div>
          )}
        </div>
      )}

      {/* No Authentication Methods Enabled */}
      {!allowPassword && !hasSocial && (
        <div
          className="p-4 border rounded-xl text-center space-y-2"
          style={{
            backgroundColor: isDark ? 'rgba(0,0,0,0.3)' : 'rgba(0,0,0,0.03)',
            borderColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)',
          }}
        >
          <AlertCircle className="w-6 h-6 text-slate-400 mx-auto" />
          <p className="text-xs font-semibold" style={{ color: themeStyles.textColor }}>
            No Authentication Methods Enabled
          </p>
          <p className="text-xs text-slate-400">
            This application currently has no available sign-in options. Please contact the
            administrator.
          </p>
        </div>
      )}

      {/* Password Form */}
      {allowPassword && (
        <form noValidate onSubmit={handlePasswordSubmit} className="space-y-4">
          {/* Sign Up 5 Fields */}
          {authMode === 'signup' && (
            <>
              {/* Field 1 & 2: First Name and Last Name */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    className="block text-xs font-semibold uppercase tracking-wider mb-1.5"
                    style={{ color: themeStyles.textColor, opacity: 0.85 }}
                  >
                    First Name
                  </label>
                  <div className="relative">
                    <UserIcon
                      className={`w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 ${
                        isDark ? 'text-slate-400' : 'text-slate-400'
                      }`}
                    />
                    <input
                      type="text"
                      value={resolvedFirstName}
                      onChange={(e) => {
                        setFirstName?.(e.target.value);
                        setName?.(`${e.target.value} ${resolvedLastName}`.trim());
                      }}
                      onFocus={() => setFocusedField('firstName')}
                      onBlur={() => setFocusedField(null)}
                      placeholder="Jane"
                      disabled={isAuthorizing}
                      className="w-full pl-10 pr-3.5 py-2.5 text-sm border transition-all focus:outline-none"
                      style={getInputStyle('firstName', Boolean(validationErrors.firstName))}
                    />
                  </div>
                  {validationErrors.firstName && (
                    <p className="text-xs text-rose-500 mt-1">{validationErrors.firstName}</p>
                  )}
                </div>

                <div>
                  <label
                    className="block text-xs font-semibold uppercase tracking-wider mb-1.5"
                    style={{ color: themeStyles.textColor, opacity: 0.85 }}
                  >
                    Last Name
                  </label>
                  <input
                    type="text"
                    value={resolvedLastName}
                    onChange={(e) => {
                      setLastName?.(e.target.value);
                      setName?.(`${resolvedFirstName} ${e.target.value}`.trim());
                    }}
                    onFocus={() => setFocusedField('lastName')}
                    onBlur={() => setFocusedField(null)}
                    placeholder="Doe"
                    disabled={isAuthorizing}
                    className="w-full px-3.5 py-2.5 text-sm border transition-all focus:outline-none"
                    style={getInputStyle('lastName', Boolean(validationErrors.lastName))}
                  />
                  {validationErrors.lastName && (
                    <p className="text-xs text-rose-500 mt-1">{validationErrors.lastName}</p>
                  )}
                </div>
              </div>
            </>
          )}

          {/* Field 3: Email Address */}
          <div>
            <label
              className="block text-xs font-semibold uppercase tracking-wider mb-1.5"
              style={{ color: themeStyles.textColor, opacity: 0.85 }}
            >
              Email Address
            </label>
            <div className="relative">
              <Mail
                className={`w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 ${
                  isDark ? 'text-slate-400' : 'text-slate-400'
                }`}
              />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onFocus={() => setFocusedField('email')}
                onBlur={() => setFocusedField(null)}
                placeholder="user@example.com"
                disabled={isAuthorizing}
                className="w-full pl-10 pr-4 py-2.5 text-sm border transition-all focus:outline-none"
                style={getInputStyle('email', Boolean(validationErrors.email))}
              />
            </div>
            {validationErrors.email && (
              <p className="text-xs text-rose-500 mt-1">{validationErrors.email}</p>
            )}
          </div>

          {/* Field 4: Password */}
          <div>
            <label
              className="block text-xs font-semibold uppercase tracking-wider mb-1.5"
              style={{ color: themeStyles.textColor, opacity: 0.85 }}
            >
              Password
            </label>
            <div className="relative">
              <Lock
                className={`w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 ${
                  isDark ? 'text-slate-400' : 'text-slate-400'
                }`}
              />
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onFocus={() => setFocusedField('password')}
                onBlur={() => setFocusedField(null)}
                placeholder={resolvedPasswordPlaceholder}
                disabled={isAuthorizing}
                className="w-full pl-10 pr-10 py-2.5 text-sm border transition-all focus:outline-none"
                style={getInputStyle('password', Boolean(validationErrors.password))}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                tabIndex={-1}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-300 cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {validationErrors.password && (
              <p className="text-xs text-rose-500 mt-1">{validationErrors.password}</p>
            )}

            {/* Password Requirements helper (when in signup and typing password) */}
            {authMode === 'signup' && password.length > 0 && (
              <div
                className="rounded-lg p-3 text-xs space-y-1.5 mt-2 border"
                style={{
                  backgroundColor: isDark ? 'rgba(0,0,0,0.3)' : 'rgba(0,0,0,0.03)',
                  borderColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)',
                }}
              >
                <p className="font-semibold mb-1" style={{ color: themeStyles.textColor, opacity: 0.9 }}>
                  Password Requirements:
                </p>
                <div className={`flex items-center space-x-1.5 ${passwordCriteria.length ? 'text-emerald-500 font-medium' : 'text-slate-500'}`}>
                  {passwordCriteria.length ? <Check className="w-3.5 h-3.5" /> : <X className="w-3.5 h-3.5" />}
                  <span>At least 8 characters long</span>
                </div>
                <div className={`flex items-center space-x-1.5 ${passwordCriteria.upper ? 'text-emerald-500 font-medium' : 'text-slate-500'}`}>
                  {passwordCriteria.upper ? <Check className="w-3.5 h-3.5" /> : <X className="w-3.5 h-3.5" />}
                  <span>At least one uppercase letter (A-Z)</span>
                </div>
                <div className={`flex items-center space-x-1.5 ${passwordCriteria.lower ? 'text-emerald-500 font-medium' : 'text-slate-500'}`}>
                  {passwordCriteria.lower ? <Check className="w-3.5 h-3.5" /> : <X className="w-3.5 h-3.5" />}
                  <span>At least one lowercase letter (a-z)</span>
                </div>
                <div className={`flex items-center space-x-1.5 ${passwordCriteria.number ? 'text-emerald-500 font-medium' : 'text-slate-500'}`}>
                  {passwordCriteria.number ? <Check className="w-3.5 h-3.5" /> : <X className="w-3.5 h-3.5" />}
                  <span>At least one number (0-9)</span>
                </div>
                <div className={`flex items-center space-x-1.5 ${passwordCriteria.special ? 'text-emerald-500 font-medium' : 'text-slate-500'}`}>
                  {passwordCriteria.special ? <Check className="w-3.5 h-3.5" /> : <X className="w-3.5 h-3.5" />}
                  <span>At least one special character (!@#$%^&*)</span>
                </div>
              </div>
            )}
          </div>

          {/* Field 5: Confirm Password (in signup mode) */}
          {authMode === 'signup' && (
            <div>
              <label
                className="block text-xs font-semibold uppercase tracking-wider mb-1.5"
                style={{ color: themeStyles.textColor, opacity: 0.85 }}
              >
                Confirm Password
              </label>
              <div className="relative">
                <Lock
                  className={`w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 ${
                    isDark ? 'text-slate-400' : 'text-slate-400'
                  }`}
                />
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword?.(e.target.value)}
                  onFocus={() => setFocusedField('confirmPassword')}
                  onBlur={() => setFocusedField(null)}
                  placeholder={resolvedPasswordPlaceholder}
                  disabled={isAuthorizing}
                  className="w-full pl-10 pr-10 py-2.5 text-sm border transition-all focus:outline-none"
                  style={getInputStyle(
                    'confirmPassword',
                    Boolean(validationErrors.confirmPassword || (confirmPassword && !doPasswordsMatch))
                  )}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  tabIndex={-1}
                  aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-300 cursor-pointer"
                >
                  {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {validationErrors.confirmPassword && (
                <p className="text-xs text-rose-500 mt-1">{validationErrors.confirmPassword}</p>
              )}
              {confirmPassword && !doPasswordsMatch && (
                <p className="text-xs text-rose-500 mt-1">Passwords do not match</p>
              )}
            </div>
          )}

          {/* Invitation Token Input */}
          {(accessPolicyType === 'INVITE_ONLY' ||
            config?.accessPolicy.type === 'INVITE_ONLY' ||
            errorType === 'INVITATION_REQUIRED' ||
            invitationToken) && (
            <div className="pt-1">
              <label className="block text-xs font-semibold uppercase tracking-wider text-amber-400 mb-1.5 flex items-center space-x-1.5">
                <Ticket className="w-3.5 h-3.5" />
                <span>Invitation Token {accessPolicyType === 'INVITE_ONLY' ? '' : '(Optional)'}</span>
              </label>
              <input
                type="text"
                value={invitationToken}
                onChange={(e) => setInvitationToken?.(e.target.value)}
                onFocus={() => setFocusedField('invitationToken')}
                onBlur={() => setFocusedField(null)}
                placeholder="inv_..."
                disabled={isAuthorizing}
                className="w-full px-4 py-2.5 border text-sm font-mono transition-all focus:outline-none"
                style={getInputStyle('invitationToken', false)}
              />
            </div>
          )}

          {/* Primary Action Button (Themed Background & Text) */}
          <button
            type="submit"
            disabled={
              isAuthorizing ||
              (authMode === 'signup' && Boolean(confirmPassword && !doPasswordsMatch))
            }
            className="w-full mt-2 flex items-center justify-center space-x-2 px-4 py-3 text-white font-semibold text-sm transition-all duration-150 shadow-lg disabled:opacity-50 disabled:cursor-not-allowed hover:opacity-95 cursor-pointer"
            style={{
              backgroundColor: primaryColor,
              borderRadius: themeStyles.borderRadius,
              boxShadow: `0 8px 20px -4px ${primaryColor}55`,
            }}
          >
            {isAuthorizing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{authMode === 'signup' ? 'Creating Account...' : 'Authenticating...'}</span>
              </>
            ) : (
              <>
                <Lock className="w-4 h-4" />
                <span>
                  {submitButtonText ||
                    (config
                      ? authMode === 'signup'
                        ? 'Create Account & Continue'
                        : 'Sign In & Continue'
                      : authMode === 'signup'
                        ? 'Create Account & Authorize'
                        : 'Sign in & Authorize')}
                </span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>
      )}

      {/* Mode Switcher Toggle */}
      <div className="pt-2 text-center text-xs">
        {authMode === 'signin' ? (
          <p style={{ color: themeStyles.textColor, opacity: 0.75 }}>
            Don't have an account?{' '}
            <button
              type="button"
              onClick={() => setAuthMode('signup')}
              className="font-semibold hover:underline cursor-pointer transition-colors"
              style={{ color: primaryColor }}
            >
              Sign up
            </button>
          </p>
        ) : (
          <p style={{ color: themeStyles.textColor, opacity: 0.75 }}>
            Already have an account?{' '}
            <button
              type="button"
              onClick={() => setAuthMode('signin')}
              className="font-semibold hover:underline cursor-pointer transition-colors"
              style={{ color: primaryColor }}
            >
              Sign in
            </button>
          </p>
        )}
      </div>

      {/* Return to App Button */}
      <div className="pt-1">
        <button
          type="button"
          onClick={onCancel}
          disabled={isAuthorizing || isCancelling}
          className={`w-full py-2.5 px-4 text-xs font-medium border transition cursor-pointer flex items-center justify-center space-x-1.5 ${
            isDark ? 'hover:bg-white/5' : 'hover:bg-slate-100'
          }`}
          style={{
            backgroundColor: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.02)',
            borderColor: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.12)',
            color: isDark ? '#94a3b8' : '#64748b',
            borderRadius: themeStyles.borderRadius,
          }}
        >
          <span>
            {isCancelling ? 'Cancelling...' : `Cancel and return to ${appName || 'application'}`}
          </span>
        </button>
      </div>

      {/* Security Notice */}
      {!hideFooter && (
        <div
          className="pt-4 border-t text-center"
          style={{ borderColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)' }}
        >
          <p
            className="text-xs flex items-center justify-center space-x-1.5"
            style={{ color: isDark ? '#64748b' : '#94a3b8' }}
          >
            <KeyRound className="w-3.5 h-3.5" style={{ color: primaryColor }} />
            <span>Secured by Alethia Central Identity Platform</span>
          </p>
        </div>
      )}
    </div>
  );
};
