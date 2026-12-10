import React, { useEffect, useState, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ShieldCheck,
  AlertCircle,
  Loader2,
  CheckCircle2,
} from 'lucide-react';
import {
  getHostedLoginConfig,
  authorizeHostedLogin,
  HostedLoginConfig,
} from '../services/hostedLoginService';
import { ApiClientError } from '../../../services/apiClient';
import { HostedLoginRenderer } from '../components/HostedLoginRenderer';

export const HostedLoginPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const tokenParam = searchParams.get('token');
  const modeParam = searchParams.get('mode') || searchParams.get('prompt');
  const themeParam =
    searchParams.get('theme') ||
    searchParams.get('theme_id') ||
    searchParams.get('theme_preset') ||
    '';

  // Keep bootstrap token strictly in memory, never exposed in URL
  const [bootstrapToken, setBootstrapToken] = useState<string | null>(tokenParam);
  const [config, setConfig] = useState<HostedLoginConfig | null>(null);

  // Loading & Flow states
  const [isLoadingConfig, setIsLoadingConfig] = useState<boolean>(true);
  const [isAuthorizing, setIsAuthorizing] = useState<boolean>(false);
  const [redirectingUrl, setRedirectingUrl] = useState<string | null>(null);

  // Form states
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>(
    modeParam === 'signup' || modeParam === 'create' ? 'signup' : 'signin'
  );
  const [name, setName] = useState('');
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
        mode: authMode === 'signup' ? 'signup' : 'login',
        isSignUp: authMode === 'signup',
        name: name.trim() || undefined,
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
  if (isLoadingConfig) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4">
        <div className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-2xl p-8 shadow-2xl text-center space-y-4">
          <div className="w-12 h-12 bg-indigo-950/60 border border-indigo-500/30 rounded-xl flex items-center justify-center mx-auto text-indigo-400">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-semibold text-white">Connecting to Alethia</h2>
          <p className="text-slate-400 text-sm">Loading application configuration...</p>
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

  if (!config) {
    return null;
  }

  return (
    <HostedLoginRenderer
      config={config}
      themeParam={themeParam}
      authMode={authMode}
      setAuthMode={setAuthMode}
      email={email}
      setEmail={setEmail}
      password={password}
      setPassword={setPassword}
      name={name}
      setName={setName}
      invitationToken={invitationToken}
      setInvitationToken={setInvitationToken}
      isAuthorizing={isAuthorizing}
      errorMessage={errorMessage}
      errorType={errorType}
      handlePasswordSubmit={handlePasswordSubmit}
      handleSocialLogin={handleSocialLogin}
    />
  );
};
export default HostedLoginPage;
