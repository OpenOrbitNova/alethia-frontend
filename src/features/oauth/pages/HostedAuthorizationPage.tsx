import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ShieldCheck,
  AlertCircle,
  Loader2,
  Lock,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertTriangle,
  Github,
  Globe,
  XCircle,
  Check,
  ArrowRight,
  ArrowLeft,
} from 'lucide-react';
import {
  getHostedTransactionDetails,
  initiateOAuthAuthorization,
  authenticateHostedTransaction,
  continueHostedTransaction,
  cancelHostedTransaction,
  HostedTransactionDetails,
} from '../services/oauthService';
import { initiateOAuthLogin } from '../../authentication/services/authService';
import { ApiClientError } from '../../../services/apiClient';
import { useOptionalAuth } from '../../authentication/context/AuthContext';

export const HostedAuthorizationPage: React.FC = () => {
  const auth = useOptionalAuth();
  const [searchParams] = useSearchParams();

  // Query parameter extraction
  const transactionIdParam = searchParams.get('transaction_id') || searchParams.get('transactionId');
  const clientIdParam = searchParams.get('client_id');
  const redirectUriParam = searchParams.get('redirect_uri');
  const responseTypeParam = searchParams.get('response_type');
  const scopeParam = searchParams.get('scope');
  const stateParam = searchParams.get('state');
  const codeChallengeParam = searchParams.get('code_challenge');
  const codeChallengeMethodParam = searchParams.get('code_challenge_method');
  const nonceParam = searchParams.get('nonce');

  // Component state
  const [transactionId, setTransactionId] = useState<string | null>(transactionIdParam);
  const [transaction, setTransaction] = useState<HostedTransactionDetails | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isAuthorizing, setIsAuthorizing] = useState<boolean>(false);
  const [isCancelling, setIsCancelling] = useState<boolean>(false);
  const [isSubmittingProvider, setIsSubmittingProvider] = useState<'google' | 'github' | null>(null);

  // Form state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});

  // Error & Status states
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isLocked, setIsLocked] = useState(false);
  const [lockoutMessage, setLockoutMessage] = useState<string | null>(null);
  const [successRedirectUri, setSuccessRedirectUri] = useState<string | null>(null);
  const [showAlternativeAccount, setShowAlternativeAccount] = useState<boolean>(false);

  // Step 1: Initialize transaction or fetch existing transaction details
  useEffect(() => {
    let isMounted = true;
    setIsLoading(true);
    setErrorMessage(null);

    const initialize = async () => {
      try {
        let activeTxId = transactionId;

        // If no transaction_id provided, but standard OAuth parameters exist, initiate it via backend
        if (!activeTxId && clientIdParam && redirectUriParam) {
          const initRes = await initiateOAuthAuthorization({
            client_id: clientIdParam,
            redirect_uri: redirectUriParam,
            response_type: responseTypeParam || 'code',
            scope: scopeParam || undefined,
            state: stateParam || undefined,
            code_challenge: codeChallengeParam || undefined,
            code_challenge_method: codeChallengeMethodParam || undefined,
            nonce: nonceParam || undefined,
          });

          if (initRes.data?.authenticated && initRes.data.redirectUri) {
            // User was already authenticated with valid SSO session
            if (isMounted) {
              setSuccessRedirectUri(initRes.data.redirectUri);
              window.location.href = initRes.data.redirectUri;
            }
            return;
          }

          if (initRes.data?.transactionId) {
            activeTxId = initRes.data.transactionId;
            if (isMounted) {
              setTransactionId(activeTxId);
            }
          }
        }

        if (!activeTxId) {
          throw new ApiClientError(
            'Invalid authorization request: missing transaction_id or required OAuth client_id and redirect_uri.',
            'INVALID_REQUEST',
            400,
          );
        }

        // Fetch safe details
        const detailsRes = await getHostedTransactionDetails(activeTxId);
        if (isMounted && detailsRes.data) {
          setTransaction(detailsRes.data);
        }
      } catch (err) {
        if (isMounted) {
          if (err instanceof ApiClientError) {
            setErrorMessage(err.message);
          } else {
            setErrorMessage('Unable to load authorization request details.');
          }
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    initialize();

    return () => {
      isMounted = false;
    };
  }, [
    transactionId,
    clientIdParam,
    redirectUriParam,
    responseTypeParam,
    scopeParam,
    stateParam,
    codeChallengeParam,
    codeChallengeMethodParam,
    nonceParam,
  ]);

  const validate = (): boolean => {
    const errors: Record<string, string> = {};
    if (!email.trim()) {
      errors.email = 'Email address is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errors.email = 'Please enter a valid email address';
    }

    if (!password) {
      errors.password = 'Password is required';
    }

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!transactionId || isAuthorizing) return;

    setErrorMessage(null);
    setIsLocked(false);
    setLockoutMessage(null);

    if (!validate()) {
      return;
    }

    setIsAuthorizing(true);
    try {
      const response = await authenticateHostedTransaction(transactionId, {
        email: email.trim().toLowerCase(),
        password,
      });

      if (response.data) {
        // Update local session context if applicable
        if (auth?.setSessionData) {
          auth.setSessionData({
            user: {
              id: response.data.user.id,
              email: response.data.user.email,
              displayName: response.data.user.displayName,
              status: 'ACTIVE',
            },
            session: {
              sessionId: response.data.session.sessionId,
              expiresAt: response.data.session.expiresAt,
            },
          });
        }

        const finalUrl = new URL(response.data.redirectUri, window.location.origin);
        if (!finalUrl.searchParams.has('session_id') && response.data.session?.sessionId) {
          finalUrl.searchParams.set('session_id', response.data.session.sessionId);
        }
        if (!finalUrl.searchParams.has('user_id') && response.data.user?.id) {
          finalUrl.searchParams.set('user_id', response.data.user.id);
        }
        if (!finalUrl.searchParams.has('email') && response.data.user?.email) {
          finalUrl.searchParams.set('email', response.data.user.email);
        }
        const redirectTarget = finalUrl.toString();
        setSuccessRedirectUri(redirectTarget);
        // Redirect browser to application callback
        window.location.href = redirectTarget;
      }
    } catch (err) {
      if (err instanceof ApiClientError) {
        if (err.statusCode === 401 && err.message.toLowerCase().includes('locked')) {
          setIsLocked(true);
          setLockoutMessage(err.message);
        } else {
          setErrorMessage(err.message);
        }
      } else {
        setErrorMessage('An unexpected error occurred during authorization. Please try again.');
      }
    } finally {
      setIsAuthorizing(false);
    }
  };

  const handleProviderLogin = async (provider: 'google' | 'github') => {
    if (!transaction) return;
    try {
      setIsSubmittingProvider(provider);
      setErrorMessage(null);

      const res = await initiateOAuthLogin(provider, {
        applicationId: transaction.application.id,
        redirectUri: transaction.redirectUri,
      });

      if (res.data?.authorizationUrl) {
        window.location.href = res.data.authorizationUrl;
      } else {
        setErrorMessage(`Unable to initialize ${provider} login.`);
      }
    } catch (err) {
      if (err instanceof ApiClientError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage(`Failed to initiate ${provider} authentication.`);
      }
    } finally {
      setIsSubmittingProvider(null);
    }
  };

  const handleCancel = async () => {
    if (!transactionId || !transaction) return;
    try {
      setIsCancelling(true);
      const res = await cancelHostedTransaction(transactionId);
      const targetUri = res.data?.redirectUri || transaction.redirectUri;
      const delimiter = targetUri.includes('?') ? '&' : '?';
      window.location.href = `${targetUri}${delimiter}error=access_denied&error_description=User%20cancelled%20authorization`;
    } catch {
      // Fallback redirect directly
      const delimiter = transaction.redirectUri.includes('?') ? '&' : '?';
      window.location.href = `${transaction.redirectUri}${delimiter}error=access_denied&error_description=User%20cancelled%20authorization`;
    } finally {
      setIsCancelling(false);
    }
  };

  const handleContinueSSO = async () => {
    if (!transactionId || isAuthorizing) return;
    setIsAuthorizing(true);
    setErrorMessage(null);

    try {
      const response = await continueHostedTransaction(transactionId);
      if (response.data?.redirectUri) {
        setSuccessRedirectUri(response.data.redirectUri);
        window.location.href = response.data.redirectUri;
      }
    } catch (err) {
      if (err instanceof ApiClientError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Failed to complete SSO authorization. Please try signing in again.');
      }
    } finally {
      setIsAuthorizing(false);
    }
  };

  const ssoUser = transaction?.sso?.user;
  const isSsoActive = Boolean(transaction?.sso?.available && ssoUser && !showAlternativeAccount);

  // Determine available auth methods
  const hasPassword = transaction?.authMethods?.password?.available ?? false;
  const hasGoogle = transaction?.authMethods?.google?.available ?? false;
  const hasGithub = transaction?.authMethods?.github?.available ?? false;
  const hasAnySocial = hasGoogle || hasGithub;
  const hasAnyMethod = hasPassword || hasAnySocial;

  // Check expiration status
  const isExpired =
    transaction?.status === 'EXPIRED' ||
    (transaction?.expiresAt ? new Date(transaction.expiresAt).getTime() < Date.now() : false);
  const isCancelled = transaction?.status === 'CANCELLED';

  // Format scopes for user comprehension
  const formatScopeLabel = (scope: string) => {
    switch (scope.toLowerCase()) {
      case 'openid':
        return { title: 'Identity Verification', desc: 'Verify your unique identity' };
      case 'profile':
        return { title: 'Profile Information', desc: 'Read your name and username' };
      case 'email':
        return { title: 'Email Address', desc: 'View your primary verified email' };
      case 'offline_access':
        return { title: 'Offline Access', desc: 'Maintain access while you are away' };
      default:
        return { title: scope, desc: `Access requested for ${scope}` };
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-gray-100 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      {/* Top Alethia Header */}
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center mb-6">
        <div className="inline-flex items-center justify-center space-x-2 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold shadow-sm mb-4">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          <span>Secured by Alethia Identity</span>
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-gray-900">
          {isSsoActive
            ? 'Continue with Alethia'
            : transaction
              ? `Sign in to ${transaction.application.name}`
              : 'Application Authorization'}
        </h1>
        <p className="text-sm text-gray-500 mt-1">
          {isSsoActive && ssoUser
            ? `Welcome back, ${ssoUser.displayName || ssoUser.email}`
            : transaction
              ? `The application ${transaction.application.name} wants to verify your identity`
              : 'Authorize client application to access your Alethia account'}
        </p>
      </div>

      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-6 shadow-xl shadow-gray-200/60 rounded-2xl border border-gray-100 sm:px-10">
          {/* Loading State */}
          {isLoading && (
            <div className="py-12 flex flex-col items-center justify-center space-y-3">
              <Loader2 className="w-8 h-8 text-emerald-600 animate-spin" />
              <p className="text-sm font-medium text-gray-600">Verifying authorization request...</p>
            </div>
          )}

          {/* Success Redirect State */}
          {!isLoading && successRedirectUri && (
            <div className="py-8 text-center space-y-4">
              <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <h2 className="text-lg font-bold text-gray-900">Authorization Successful</h2>
              <p className="text-sm text-gray-500">
                Redirecting you safely back to{' '}
                <span className="font-semibold text-gray-700">
                  {transaction?.application.name || 'the application'}
                </span>
                ...
              </p>
              <div className="pt-2">
                <a
                  href={successRedirectUri}
                  className="text-xs font-medium text-emerald-600 hover:text-emerald-700 underline"
                >
                  Click here if you are not redirected automatically
                </a>
              </div>
            </div>
          )}

          {/* Expired State */}
          {!isLoading && isExpired && !successRedirectUri && (
            <div className="py-6 text-center space-y-4">
              <div className="w-12 h-12 bg-amber-100 text-amber-600 rounded-full flex items-center justify-center mx-auto">
                <AlertTriangle className="w-7 h-7" />
              </div>
              <h2 className="text-lg font-bold text-gray-900">Authorization Expired</h2>
              <p className="text-sm text-gray-600">
                This authorization request has expired for security reasons. Please return to the
                application and initiate sign-in again.
              </p>
              {transaction?.redirectUri && (
                <div className="pt-3">
                  <a
                    href={transaction.redirectUri}
                    className="inline-flex items-center justify-center px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium text-sm rounded-xl transition"
                  >
                    Return to Application
                  </a>
                </div>
              )}
            </div>
          )}

          {/* Cancelled State */}
          {!isLoading && isCancelled && !successRedirectUri && (
            <div className="py-6 text-center space-y-4">
              <div className="w-12 h-12 bg-gray-100 text-gray-600 rounded-full flex items-center justify-center mx-auto">
                <XCircle className="w-7 h-7" />
              </div>
              <h2 className="text-lg font-bold text-gray-900">Authorization Cancelled</h2>
              <p className="text-sm text-gray-600">
                You have cancelled this authorization transaction.
              </p>
              {transaction?.redirectUri && (
                <div className="pt-3">
                  <a
                    href={transaction.redirectUri}
                    className="inline-flex items-center justify-center px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium text-sm rounded-xl transition"
                  >
                    Return to Application
                  </a>
                </div>
              )}
            </div>
          )}

          {/* General Error (e.g. invalid client or request) */}
          {!isLoading && errorMessage && !isLocked && !isExpired && !isCancelled && !transaction && (
            <div className="py-6 text-center space-y-4">
              <div className="w-12 h-12 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto">
                <AlertCircle className="w-7 h-7" />
              </div>
              <h2 className="text-lg font-bold text-gray-900">Unable to Authorize</h2>
              <p className="text-sm text-red-600">{errorMessage}</p>
            </div>
          )}

          {/* Active Flow */}
          {!isLoading && transaction && !isExpired && !isCancelled && !successRedirectUri && (
            <div className="space-y-6">
              {/* Lockout Warning */}
              {isLocked && (
                <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-xl text-sm text-amber-800 flex items-start space-x-2">
                  <AlertTriangle className="w-5 h-5 flex-shrink-0 text-amber-600 mt-0.5" />
                  <div>
                    <p className="font-semibold text-amber-900">Account Temporarily Locked</p>
                    <p className="text-xs text-amber-800 mt-0.5">
                      {lockoutMessage ||
                        'Too many consecutive failed login attempts. Please wait 15 minutes before retrying.'}
                    </p>
                  </div>
                </div>
              )}

              {/* Login Error Alert */}
              {errorMessage && !isLocked && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700 flex items-start space-x-2">
                  <AlertCircle className="w-5 h-5 flex-shrink-0 text-red-500 mt-0.5" />
                  <span>{errorMessage}</span>
                </div>
              )}

              {/* Scope Consent Disclosure */}
              {transaction.scopes && transaction.scopes.length > 0 && (
                <div className="p-3.5 bg-gray-50 rounded-xl border border-gray-100 space-y-2">
                  <div className="flex items-center justify-between text-xs font-semibold text-gray-700 uppercase tracking-wider">
                    <span>Requested Permissions</span>
                    <span className="text-gray-400 font-normal">
                      {transaction.scopes.length} scope{transaction.scopes.length > 1 ? 's' : ''}
                    </span>
                  </div>
                  <ul className="space-y-1.5 pt-1">
                    {transaction.scopes.map((scope) => {
                      const { title, desc } = formatScopeLabel(scope);
                      return (
                        <li key={scope} className="flex items-start space-x-2 text-xs">
                          <Check className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0 mt-0.5" />
                          <div>
                            <span className="font-medium text-gray-800">{title}</span>
                            <span className="text-gray-500 ml-1">({desc})</span>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}

              {/* SSO Continuation Flow (ALE-FE-021) */}
              {isSsoActive && ssoUser ? (
                <div className="space-y-4">
                  {/* Account Identity Card */}
                  <div className="p-4 bg-emerald-50/60 border border-emerald-200/80 rounded-xl flex items-center space-x-3.5">
                    <div className="w-11 h-11 rounded-full bg-emerald-600 text-white font-bold flex items-center justify-center text-base shadow-sm">
                      {(ssoUser.displayName || ssoUser.email).charAt(0).toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center space-x-1.5">
                        <p className="text-sm font-semibold text-gray-900 truncate">
                          {ssoUser.displayName || ssoUser.email}
                        </p>
                        <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-emerald-100 text-emerald-800">
                          Signed in
                        </span>
                      </div>
                      <p className="text-xs text-gray-500 truncate">{ssoUser.email}</p>
                    </div>
                  </div>

                  {/* Primary Continue Button */}
                  <button
                    type="button"
                    onClick={handleContinueSSO}
                    disabled={isAuthorizing || isCancelling}
                    className="w-full py-3 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm rounded-xl transition shadow-md shadow-emerald-200 flex items-center justify-center space-x-2 disabled:opacity-50"
                  >
                    {isAuthorizing ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Authorizing...</span>
                      </>
                    ) : (
                      <>
                        <span>Continue as {ssoUser.displayName || ssoUser.email.split('@')[0]}</span>
                        <ArrowRight className="w-4 h-4 ml-1" />
                      </>
                    )}
                  </button>

                  {/* Switch Account */}
                  <div className="text-center pt-1">
                    <button
                      type="button"
                      onClick={() => setShowAlternativeAccount(true)}
                      disabled={isAuthorizing || isCancelling}
                      className="text-xs font-medium text-emerald-600 hover:text-emerald-700 hover:underline"
                    >
                      Use another account
                    </button>
                  </div>

                  {/* Cancel Button */}
                  <div className="pt-2 border-t border-gray-100">
                    <button
                      type="button"
                      onClick={handleCancel}
                      disabled={isCancelling || isAuthorizing}
                      className="w-full py-2 px-4 bg-gray-50 hover:bg-gray-100 text-gray-600 font-medium text-xs rounded-xl border border-gray-200 transition"
                    >
                      {isCancelling ? 'Cancelling...' : `Cancel and return to ${transaction.application.name}`}
                    </button>
                  </div>
                </div>
              ) : (
                /* Alternative / Default Authentication Flow */
                <div className="space-y-6">
                  {/* Back to SSO button if SSO is available */}
                  {transaction.sso?.available && ssoUser && showAlternativeAccount && (
                    <button
                      type="button"
                      onClick={() => setShowAlternativeAccount(false)}
                      className="inline-flex items-center text-xs text-emerald-600 hover:text-emerald-700 font-medium hover:underline mb-1"
                    >
                      <ArrowLeft className="w-3.5 h-3.5 mr-1" />
                      <span>Back to continue as {ssoUser.displayName || ssoUser.email}</span>
                    </button>
                  )}

                  {/* Tenant Restriction Alert */}
                  {transaction.sso?.error && (
                    <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800 flex items-start space-x-2">
                      <AlertTriangle className="w-4 h-4 flex-shrink-0 text-amber-600 mt-0.5" />
                      <div>
                        <p className="font-semibold text-amber-900">Access Restricted</p>
                        <p className="mt-0.5">{transaction.sso.error}</p>
                        <p className="mt-1 text-gray-600">Please sign in with an account that has access to this organization.</p>
                      </div>
                    </div>
                  )}

                  {/* No Auth Methods Enabled Error */}
              {!hasAnyMethod && (
                <div className="p-4 bg-gray-50 border border-gray-200 rounded-xl text-center space-y-2">
                  <AlertCircle className="w-6 h-6 text-gray-400 mx-auto" />
                  <p className="text-xs font-medium text-gray-700">No Authentication Methods Enabled</p>
                  <p className="text-xs text-gray-500">
                    This application currently has no available sign-in options. Please contact the
                    administrator.
                  </p>
                </div>
              )}

              {/* Social / External Providers */}
              {hasAnySocial && (
                <div className="space-y-2.5">
                  {hasGoogle && (
                    <button
                      type="button"
                      onClick={() => handleProviderLogin('google')}
                      disabled={isSubmittingProvider !== null || isAuthorizing}
                      aria-label="Continue with Google"
                      className="w-full py-2.5 px-4 bg-white hover:bg-gray-50 border border-gray-300 text-gray-700 font-medium text-sm rounded-xl transition shadow-sm flex items-center justify-center space-x-2.5 disabled:opacity-50"
                    >
                      {isSubmittingProvider === 'google' ? (
                        <Loader2 className="w-4 h-4 animate-spin text-gray-600" />
                      ) : (
                        <Globe className="w-4 h-4 text-blue-600" />
                      )}
                      <span>Continue with Google</span>
                    </button>
                  )}

                  {hasGithub && (
                    <button
                      type="button"
                      onClick={() => handleProviderLogin('github')}
                      disabled={isSubmittingProvider !== null || isAuthorizing}
                      aria-label="Continue with GitHub"
                      className="w-full py-2.5 px-4 bg-[#24292F] hover:bg-[#1B1F23] text-white font-medium text-sm rounded-xl transition shadow-sm flex items-center justify-center space-x-2.5 disabled:opacity-50"
                    >
                      {isSubmittingProvider === 'github' ? (
                        <Loader2 className="w-4 h-4 animate-spin text-white" />
                      ) : (
                        <Github className="w-4 h-4" />
                      )}
                      <span>Continue with GitHub</span>
                    </button>
                  )}
                </div>
              )}

              {/* Divider if both social and password exist */}
              {hasAnySocial && hasPassword && (
                <div className="relative my-4">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-gray-200" />
                  </div>
                  <div className="relative flex justify-center text-xs uppercase">
                    <span className="bg-white px-3 text-gray-500 font-medium tracking-wider">
                      or sign in with password
                    </span>
                  </div>
                </div>
              )}

              {/* Password Authentication Form */}
              {hasPassword && (
                <form onSubmit={handlePasswordSubmit} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
                      Email Address
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="user@example.com"
                      autoComplete="username"
                      disabled={isAuthorizing || isLocked}
                      className={`w-full px-3.5 py-2.5 bg-gray-50 border rounded-xl text-sm focus:outline-none focus:ring-2 transition ${
                        validationErrors.email
                          ? 'border-red-300 focus:ring-red-200'
                          : 'border-gray-200 focus:ring-emerald-200 focus:border-emerald-500'
                      }`}
                    />
                    {validationErrors.email && (
                      <p className="text-xs text-red-600 mt-1">{validationErrors.email}</p>
                    )}
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider">
                        Password
                      </label>
                    </div>
                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        autoComplete="current-password"
                        disabled={isAuthorizing || isLocked}
                        className={`w-full px-3.5 py-2.5 bg-gray-50 border rounded-xl text-sm focus:outline-none focus:ring-2 transition pr-10 ${
                          validationErrors.password
                            ? 'border-red-300 focus:ring-red-200'
                            : 'border-gray-200 focus:ring-emerald-200 focus:border-emerald-500'
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600"
                        tabIndex={-1}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                    {validationErrors.password && (
                      <p className="text-xs text-red-600 mt-1">{validationErrors.password}</p>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={isAuthorizing || isLocked}
                    className="w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-sm rounded-xl transition shadow-md shadow-emerald-200 flex items-center justify-center space-x-2 disabled:opacity-50"
                  >
                    {isAuthorizing ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Authorizing...</span>
                      </>
                    ) : (
                      <>
                        <Lock className="w-4 h-4" />
                        <span>Sign in & Authorize</span>
                      </>
                    )}
                  </button>
                </form>
              )}

              {/* Cancel Button */}
              <div className="pt-2">
                <button
                  type="button"
                  onClick={handleCancel}
                  disabled={isCancelling || isAuthorizing}
                  className="w-full py-2 px-4 bg-gray-50 hover:bg-gray-100 text-gray-600 font-medium text-xs rounded-xl border border-gray-200 transition"
                >
                  {isCancelling ? 'Cancelling...' : `Cancel and return to ${transaction.application.name}`}
                </button>
              </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer branding */}
        <p className="text-center text-xs text-gray-400 mt-6">
          Alethia Identity & Access Management &bull; RFC 6749 Compliant
        </p>
      </div>
    </div>
  );
};

