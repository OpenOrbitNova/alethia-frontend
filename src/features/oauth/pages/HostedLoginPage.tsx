import React, { useEffect, useState, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ShieldCheck,
  AlertCircle,
  Loader2,
  Lock,
  Mail,
  ArrowRight,
  KeyRound,
  CheckCircle2,
  AlertTriangle,
  Github,
  Globe,
  Ticket,
} from 'lucide-react';
import {
  getHostedLoginConfig,
  authorizeHostedLogin,
  HostedLoginConfig,
} from '../services/hostedLoginService';
import { ApiClientError } from '../../../services/apiClient';

export const HostedLoginPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const tokenParam = searchParams.get('token');

  // Keep bootstrap token strictly in memory, never exposed in URL
  const [bootstrapToken, setBootstrapToken] = useState<string | null>(tokenParam);
  const [config, setConfig] = useState<HostedLoginConfig | null>(null);

  // Loading & Flow states
  const [isLoadingConfig, setIsLoadingConfig] = useState<boolean>(true);
  const [isAuthorizing, setIsAuthorizing] = useState<boolean>(false);
  const [isSsoChecking, setIsSsoChecking] = useState<boolean>(false);
  const [redirectingUrl, setRedirectingUrl] = useState<string | null>(null);

  // Form states
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [invitationToken, setInvitationToken] = useState('');

  // Policy / Error states (ALE-FE-032)
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [errorType, setErrorType] = useState<
    'GENERIC' | 'INVITATION_REQUIRED' | 'DOMAIN_NOT_ALLOWED' | 'USER_SUSPENDED' | 'EXPIRED'
  >('GENERIC');

  const initializedRef = useRef(false);

  const safeNavigate = (url: string) => {
    try {
      window.location.href = url;
    } catch {
      // jsdom environment fallback
    }
  };

  // ALE-FE-029: Clean the URL immediately on mount
  useEffect(() => {
    if (tokenParam) {
      setBootstrapToken(tokenParam);
      // Remove bootstrap token from the URL bar and history
      try {
        window.history.replaceState({}, '', window.location.pathname);
      } catch {
        // Safe fallback in non-browser or test environments
      }
    }
  }, [tokenParam]);

  // Load configuration & attempt seamless SSO
  useEffect(() => {
    const activeToken = bootstrapToken || tokenParam;
    if (!activeToken) {
      setIsLoadingConfig(false);
      setErrorMessage('Missing hosted login bootstrap token. Please launch the login flow from your application.');
      setErrorType('EXPIRED');
      return;
    }

    if (initializedRef.current) return;
    initializedRef.current = true;

    const fetchConfigAndCheckSso = async () => {
      setIsLoadingConfig(true);
      setErrorMessage(null);

      try {
        const response = await getHostedLoginConfig(activeToken);
        if (!response.data) {
          throw new Error('Invalid configuration received');
        }

        const appConfig = response.data;
        setConfig(appConfig);
        setIsLoadingConfig(false);

        // Attempt seamless SSO authorization (ALE-FE-030)
        // If user already has an active Alethia session cookie, this completes immediately
        setIsSsoChecking(true);
        try {
          const authRes = await authorizeHostedLogin({ token: activeToken });
          if (authRes.data?.redirect_url) {
            setRedirectingUrl(authRes.data.redirect_url);
            safeNavigate(authRes.data.redirect_url);
            return;
          }
        } catch (ssoErr) {
          // If 401, user is simply not logged in yet — show authentication form
          // If 403, policy restriction was hit
          if (ssoErr instanceof ApiClientError && ssoErr.statusCode === 403) {
            handlePolicyError(ssoErr.message);
          }
        } finally {
          setIsSsoChecking(false);
        }
      } catch (err) {
        setIsLoadingConfig(false);
        if (err instanceof ApiClientError) {
          if (err.statusCode === 403 || err.statusCode === 404) {
            setErrorType('EXPIRED');
          }
          setErrorMessage(err.message);
        } else {
          setErrorMessage('Failed to load application login configuration.');
        }
      }
    };

    fetchConfigAndCheckSso();
  }, [bootstrapToken, tokenParam]);

  const handlePolicyError = (message: string) => {
    const lower = message.toLowerCase();
    if (lower.includes('invite') || lower.includes('invitation')) {
      setErrorType('INVITATION_REQUIRED');
      setErrorMessage(
        'This application requires an invitation to sign in. If you received an invitation token, enter it below.',
      );
    } else if (lower.includes('domain')) {
      setErrorType('DOMAIN_NOT_ALLOWED');
      setErrorMessage(
        'Your email domain is not authorized to access this application according to the organization domain policy.',
      );
    } else if (lower.includes('suspended') || lower.includes('revoked')) {
      setErrorType('USER_SUSPENDED');
      setErrorMessage(
        'Your access to this application has been suspended or revoked. Please contact the organization administrator.',
      );
    } else {
      setErrorType('GENERIC');
      setErrorMessage(message);
    }
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const activeToken = bootstrapToken || tokenParam;
    if (!activeToken) return;

    if (!email.trim() || !password) {
      setErrorMessage('Please provide both email and password.');
      return;
    }

    setIsAuthorizing(true);
    setErrorMessage(null);

    try {
      const res = await authorizeHostedLogin({
        token: activeToken,
        email: email.trim(),
        password,
        invitationToken: invitationToken.trim() || undefined,
      });

      if (res.data?.redirect_url) {
        setRedirectingUrl(res.data.redirect_url);
        safeNavigate(res.data.redirect_url);
      }
    } catch (err) {
      if (err instanceof ApiClientError) {
        if (err.statusCode === 403) {
          handlePolicyError(err.message);
        } else {
          setErrorMessage(err.message);
        }
      } else {
        setErrorMessage('Authentication failed. Please check your credentials and try again.');
      }
    } finally {
      setIsAuthorizing(false);
    }
  };

  const handleSocialLogin = (provider: 'google' | 'github') => {
    // For social providers in hosted login, redirect to provider auth with bootstrap token preservation
    const activeToken = bootstrapToken || tokenParam;
    const returnTo = `/hosted-login?token=${encodeURIComponent(activeToken || '')}`;
    safeNavigate(`/api/v1/auth/${provider}?returnTo=${encodeURIComponent(returnTo)}`);
  };

  // If redirecting, render redirect transition
  if (redirectingUrl) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4">
        <div className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-2xl p-8 shadow-2xl text-center space-y-4">
          <div className="w-12 h-12 bg-emerald-950/60 border border-emerald-500/40 rounded-full flex items-center justify-center mx-auto text-emerald-400">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-semibold text-white">Authentication Successful</h2>
          <p className="text-slate-400 text-sm">
            Redirecting you back to <span className="font-medium text-slate-200">{config?.application.name || 'the application'}</span>...
          </p>
          <div className="pt-2 flex justify-center">
            <Loader2 className="w-5 h-5 text-indigo-400 animate-spin" />
          </div>
        </div>
      </div>
    );
  }

  // Loading state
  if (isLoadingConfig || isSsoChecking) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4">
        <div className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-2xl p-8 shadow-2xl text-center space-y-4">
          <div className="w-12 h-12 bg-indigo-950/60 border border-indigo-500/30 rounded-xl flex items-center justify-center mx-auto text-indigo-400">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-semibold text-white">Connecting to Alethia</h2>
          <p className="text-slate-400 text-sm">
            {isSsoChecking ? 'Verifying single sign-on session...' : 'Loading application configuration...'}
          </p>
          <div className="pt-2 flex justify-center">
            <Loader2 className="w-5 h-5 text-indigo-400 animate-spin" />
          </div>
        </div>
      </div>
    );
  }

  // Fatal Error state (missing or expired bootstrap token)
  if (!config && errorMessage) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4">
        <div className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-2xl p-8 shadow-2xl space-y-6 text-center">
          <div className="w-12 h-12 bg-red-950/60 border border-red-500/30 rounded-xl flex items-center justify-center mx-auto text-red-400">
            <AlertCircle className="w-6 h-6" />
          </div>
          <div className="space-y-2">
            <h2 className="text-xl font-bold text-white">Login Session Expired or Invalid</h2>
            <p className="text-slate-400 text-sm leading-relaxed">{errorMessage}</p>
          </div>
          <p className="text-xs text-slate-500">
            Hosted login tokens are single-use and expire within 30 minutes for security. Please return to the application and initiate sign-in again.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4">
      <div className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden">
        {/* Header with App & Organization Branding */}
        <div className="p-8 pb-6 border-b border-slate-800 bg-gradient-to-b from-slate-800/40 to-transparent">
          <div className="flex items-center space-x-3 mb-4">
            <div className="w-10 h-10 rounded-xl bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400 font-bold text-lg">
              {config?.application.name.charAt(0).toUpperCase()}
            </div>
            <div>
              <h1 className="text-xl font-bold text-white">{config?.application.name}</h1>
              <p className="text-xs text-slate-400">
                Provided by <span className="text-slate-300 font-medium">{config?.organization.name}</span>
              </p>
            </div>
          </div>
          {config?.application.description && (
            <p className="text-sm text-slate-400 leading-relaxed">{config.application.description}</p>
          )}

          {/* Access Policy Badge */}
          <div className="mt-4 flex items-center space-x-2 text-xs">
            <span className="text-slate-500">Access Policy:</span>
            {config?.accessPolicy.type === 'PUBLIC' && (
              <span className="px-2 py-0.5 rounded-full bg-emerald-950/60 text-emerald-400 border border-emerald-500/30 font-medium">
                Public Access
              </span>
            )}
            {config?.accessPolicy.type === 'INVITE_ONLY' && (
              <span className="px-2 py-0.5 rounded-full bg-amber-950/60 text-amber-400 border border-amber-500/30 font-medium">
                Invite Only
              </span>
            )}
            {config?.accessPolicy.type === 'DOMAIN_RESTRICTED' && (
              <span className="px-2 py-0.5 rounded-full bg-blue-950/60 text-blue-400 border border-blue-500/30 font-medium">
                Domain Restricted
              </span>
            )}
          </div>
        </div>

        {/* Content Body */}
        <div className="p-8 space-y-6">
          {/* Policy / Error Banner */}
          {errorMessage && (
            <div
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

          {/* Social Logins */}
          {(config?.authentication.google || config?.authentication.github) && (
            <div className="space-y-3">
              {config?.authentication.google && (
                <button
                  type="button"
                  onClick={() => handleSocialLogin('google')}
                  disabled={isAuthorizing}
                  className="w-full flex items-center justify-center space-x-3 px-4 py-2.5 rounded-xl border border-slate-700 bg-slate-800/80 hover:bg-slate-800 text-white font-medium text-sm transition-colors duration-150 shadow-sm"
                >
                  <Globe className="w-4 h-4 text-rose-400" />
                  <span>Continue with Google</span>
                </button>
              )}
              {config?.authentication.github && (
                <button
                  type="button"
                  onClick={() => handleSocialLogin('github')}
                  disabled={isAuthorizing}
                  className="w-full flex items-center justify-center space-x-3 px-4 py-2.5 rounded-xl border border-slate-700 bg-slate-800/80 hover:bg-slate-800 text-white font-medium text-sm transition-colors duration-150 shadow-sm"
                >
                  <Github className="w-4 h-4 text-slate-200" />
                  <span>Continue with GitHub</span>
                </button>
              )}

              {config?.authentication.password && (
                <div className="relative my-4">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-slate-800" />
                  </div>
                  <div className="relative flex justify-center text-xs uppercase">
                    <span className="bg-slate-900 px-3 text-slate-500 font-medium">Or with email</span>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Password Form */}
          {config?.authentication.password && (
            <form onSubmit={handlePasswordSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="user@example.com"
                    disabled={isAuthorizing}
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-sm placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••••"
                    disabled={isAuthorizing}
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-sm placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all"
                  />
                </div>
              </div>

              {/* Invitation Token Input (Visible if policy is invite-only or if error occurred) */}
              {(config?.accessPolicy.type === 'INVITE_ONLY' || errorType === 'INVITATION_REQUIRED') && (
                <div className="pt-1">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-amber-400/90 mb-1.5 flex items-center space-x-1.5">
                    <Ticket className="w-3.5 h-3.5" />
                    <span>Invitation Token (Optional)</span>
                  </label>
                  <input
                    type="text"
                    value={invitationToken}
                    onChange={(e) => setInvitationToken(e.target.value)}
                    placeholder="inv_..."
                    disabled={isAuthorizing}
                    className="w-full px-4 py-2 rounded-xl bg-slate-950 border border-amber-500/30 text-amber-200 text-sm placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-amber-500/40 focus:border-amber-500 transition-all font-mono"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={isAuthorizing}
                className="w-full mt-2 flex items-center justify-center space-x-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm transition-all duration-150 shadow-lg shadow-indigo-600/20 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isAuthorizing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Authenticating...</span>
                  </>
                ) : (
                  <>
                    <span>Sign In & Continue</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          )}

          {/* Security & Isolation Notice */}
          <div className="pt-4 border-t border-slate-800/80 text-center">
            <p className="text-xs text-slate-500 flex items-center justify-center space-x-1.5">
              <KeyRound className="w-3.5 h-3.5 text-indigo-400" />
              <span>Secured by Alethia Central Identity Platform</span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
export default HostedLoginPage;
