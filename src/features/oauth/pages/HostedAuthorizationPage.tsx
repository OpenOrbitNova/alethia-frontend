import React, { useEffect, useState } from 'react';
import { useSearchParams, useLocation } from 'react-router-dom';
import {
  ShieldCheck,
  AlertCircle,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Check,
} from 'lucide-react';
import {
  getHostedTransactionDetails,
  initiateOAuthAuthorization,
  authenticateHostedTransaction,
  grantOAuthConsent,
  cancelHostedTransaction,
  HostedTransactionDetails,
} from '../services/oauthService';
import {
  getHostedLoginConfig,
  authorizeHostedLogin,
} from '../services/hostedLoginService';
import { initiateOAuthLogin } from '../../authentication/services/authService';
import { ApiClientError } from '../../../services/apiClient';
import { HostedAuthorizationLayout } from '../components/HostedAuthorizationLayout';
import { AuthFormView } from '../components/AuthFormView';
import { resolveThemeStyles } from '../types/branding';

export const HostedAuthorizationPage: React.FC = () => {
  const location = useLocation();
  const [searchParams] = useSearchParams();

  // Query parameter extraction
  const tokenParam = searchParams.get('token');
  const transactionIdParam = searchParams.get('transaction_id') || searchParams.get('transactionId');
  const clientIdParam = searchParams.get('client_id');
  const redirectUriParam = searchParams.get('redirect_uri');
  const responseTypeParam = searchParams.get('response_type');
  const scopeParam = searchParams.get('scope');
  const stateParam = searchParams.get('state');
  const codeChallengeParam = searchParams.get('code_challenge');
  const codeChallengeMethodParam = searchParams.get('code_challenge_method');
  const nonceParam = searchParams.get('nonce');

  const invitationParam =
    searchParams.get('invitation_token') ||
    searchParams.get('invitation') ||
    searchParams.get('invite') ||
    (tokenParam && tokenParam.startsWith('inv_') ? tokenParam : '');
  const emailParam = searchParams.get('email') || '';
  const modeParam = searchParams.get('mode') || searchParams.get('prompt') || '';
  const themeParam =
    searchParams.get('theme') ||
    searchParams.get('theme_id') ||
    searchParams.get('theme_preset') ||
    '';

  // Keep bootstrap token in state, strip from URL bar
  const [bootstrapToken, setBootstrapToken] = useState<string | null>(
    tokenParam && tokenParam.startsWith('hl_')
      ? tokenParam
      : !tokenParam?.startsWith('inv_')
        ? tokenParam
        : null,
  );

  const consentRequiredParam = searchParams.get('consent_required') === 'true';
  const [isConsentStep, setIsConsentStep] = useState<boolean>(consentRequiredParam);
  const [consentingUser, setConsentingUser] = useState<{ id?: string; email?: string; displayName?: string } | null>(null);
  const [isGrantingConsent, setIsGrantingConsent] = useState<boolean>(false);

  // Component state
  const [transactionId, setTransactionId] = useState<string | null>(transactionIdParam);
  const [transaction, setTransaction] = useState<HostedTransactionDetails | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isAuthorizing, setIsAuthorizing] = useState<boolean>(false);
  const [isCancelling, setIsCancelling] = useState<boolean>(false);
  const [isSubmittingProvider, setIsSubmittingProvider] = useState<'google' | 'github' | null>(null);

  // Form state: 'signin' | 'signup'
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>(
    modeParam === 'signup' || modeParam === 'create' || Boolean(invitationParam)
      ? 'signup'
      : 'signin',
  );
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState(emailParam);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [invitationToken, setInvitationToken] = useState(invitationParam);
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});

  // Error & Status states
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [policyErrorType, setPolicyErrorType] = useState<
    'GENERIC' | 'INVITATION_REQUIRED' | 'DOMAIN_NOT_ALLOWED' | 'USER_SUSPENDED' | 'EXPIRED' | null
  >(null);
  const [isLocked, setIsLocked] = useState(false);
  const [lockoutMessage, setLockoutMessage] = useState<string | null>(null);
  const [successRedirectUri, setSuccessRedirectUri] = useState<string | null>(null);

  // Immediately strip bootstrap token from the URL bar on load (ALE-FE-029)
  useEffect(() => {
    if (tokenParam) {
      setBootstrapToken(tokenParam);
      try {
        window.history.replaceState({}, '', window.location.pathname);
      } catch {
        // Safe fallback for test environments
      }
    }
  }, [tokenParam]);

  const handlePolicyError = (message: string) => {
    const lower = message.toLowerCase();
    if (lower.includes('invite') || lower.includes('invitation')) {
      setPolicyErrorType('INVITATION_REQUIRED');
      setErrorMessage(
        'This application requires an invitation to sign in. If you have an invitation token, enter it below.',
      );
    } else if (lower.includes('domain')) {
      setPolicyErrorType('DOMAIN_NOT_ALLOWED');
      setErrorMessage(
        'Your email domain is not authorized to access this application according to the organization domain policy.',
      );
    } else if (lower.includes('suspended') || lower.includes('revoked')) {
      setPolicyErrorType('USER_SUSPENDED');
      setErrorMessage(
        'Your access to this application has been suspended or revoked. Please contact the organization administrator.',
      );
    } else {
      setPolicyErrorType('GENERIC');
      setErrorMessage(message);
    }
  };

  // Step 1: Initialize transaction or fetch existing transaction details
  useEffect(() => {
    let isMounted = true;
    setIsLoading(true);
    setErrorMessage(null);

    const initialize = async () => {
      try {
        const activeBootstrapToken = bootstrapToken || tokenParam;

        if (activeBootstrapToken) {
          // Epic 28 Server-Side Hosted Login Bootstrap flow
          const configRes = await getHostedLoginConfig(activeBootstrapToken);
          if (!configRes.data) {
            throw new ApiClientError('Invalid application login configuration received', 'INVALID_CONFIG', 400);
          }
          const appConfig = configRes.data;

          if (isMounted) {
            setTransaction({
              transactionId: appConfig.session.id,
              application: {
                id: appConfig.application.id,
                name: appConfig.application.name,
                slug: appConfig.application.slug,
                clientId: appConfig.application.clientId,
                branding: appConfig.application.branding,
              },
              organization: {
                id: appConfig.organization.slug,
                name: appConfig.organization.name,
              },
              scopes: ['openid', 'profile', 'email'],
              redirectUri: appConfig.session.redirectUri,
              accessPolicy: appConfig.accessPolicy,
              authMethods: {
                password: {
                  available: appConfig.authentication.password,
                  enabled: appConfig.authentication.password,
                  configured: appConfig.authentication.password,
                },
                google: {
                  available: appConfig.authentication.google,
                  enabled: appConfig.authentication.google,
                  configured: appConfig.authentication.google,
                },
                github: {
                  available: appConfig.authentication.github,
                  enabled: appConfig.authentication.github,
                  configured: appConfig.authentication.github,
                },
              },
              status: 'PENDING',
              expiresAt: new Date(Date.now() + 1800000).toISOString(),
            });

            if ((appConfig as any).consentRequired || consentRequiredParam) {
              setIsConsentStep(true);
            }

            if ((appConfig as any).authenticatedUser) {
              setConsentingUser((appConfig as any).authenticatedUser);
            }
          }

          return;
        }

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

          if (initRes.data?.transactionId) {
            activeTxId = initRes.data.transactionId;
            if (isMounted) {
              setTransactionId(activeTxId);
            }
          }
        }

        if (!activeTxId) {
          const isHostedLoginPath =
            (typeof window !== 'undefined' && window.location.pathname.includes('hosted-login')) ||
            location.pathname.includes('hosted-login');
          if (isHostedLoginPath) {
            throw new ApiClientError(
              'Missing hosted login bootstrap token. Please launch the login flow from your application.',
              'INVALID_REQUEST',
              400,
            );
          } else {
            throw new ApiClientError(
              'Invalid authorization request: Missing transaction ID or OAuth parameters.',
              'INVALID_REQUEST',
              400,
            );
          }
        }

        // Fetch safe details
        const detailsRes = await getHostedTransactionDetails(activeTxId);
        if (isMounted && detailsRes.data) {
          setTransaction(detailsRes.data);
          if (detailsRes.data.consentRequired || consentRequiredParam) {
            setIsConsentStep(true);
          }
          if (detailsRes.data.authenticatedUser) {
            setConsentingUser(detailsRes.data.authenticatedUser);
          }
        }
      } catch (err) {
        if (isMounted) {
          if (err instanceof ApiClientError) {
            if (err.statusCode === 403 || err.statusCode === 404) {
              setPolicyErrorType('EXPIRED');
            }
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
    bootstrapToken,
    tokenParam,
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

  const passwordCriteria = {
    length: password.length >= 8,
    upper: /[A-Z]/.test(password),
    lower: /[a-z]/.test(password),
    number: /\d/.test(password),
    special: /[^A-Za-z\d]/.test(password),
  };
  const isPasswordValid = Object.values(passwordCriteria).every(Boolean);

  const validate = (): boolean => {
    const errors: Record<string, string> = {};

    if (authMode === 'signup') {
      if (!firstName.trim()) {
        errors.firstName = 'First name is required';
      }
      if (!lastName.trim()) {
        errors.lastName = 'Last name is required';
      }
    }

    if (!email.trim()) {
      errors.email = 'Email address is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errors.email = 'Please enter a valid email address';
    }

    if (!password) {
      errors.password = 'Password is required';
    } else if (authMode === 'signup' && !isPasswordValid) {
      errors.password = 'Password must meet all complexity requirements';
    }

    if (authMode === 'signup' && password !== confirmPassword) {
      errors.confirmPassword = 'Passwords do not match';
    }

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const activeBootstrapToken = bootstrapToken || tokenParam;
    if ((!transactionId && !activeBootstrapToken) || isAuthorizing) return;

    setErrorMessage(null);
    setIsLocked(false);
    setLockoutMessage(null);

    if (!validate()) {
      return;
    }

    setIsAuthorizing(true);

    if (activeBootstrapToken) {
      try {
        const payload: {
          token: string;
          email: string;
          password: string;
          mode?: 'login' | 'signup';
          isSignUp?: boolean;
          name?: string;
          firstName?: string;
          lastName?: string;
          invitationToken?: string;
        } = {
          token: activeBootstrapToken,
          email: email.trim().toLowerCase(),
          password,
          invitationToken: invitationToken.trim() || undefined,
        };

        if (authMode === 'signup') {
          payload.mode = 'signup';
          payload.isSignUp = true;
          payload.firstName = firstName.trim();
          payload.lastName = lastName.trim();
          payload.name = `${firstName.trim()} ${lastName.trim()}`.trim();
        }

        const res = await authorizeHostedLogin(payload);
        const targetUrl = res.data?.redirect_url || (res.data as any)?.redirectUrl || (res.data as any)?.redirectUri;
        if (targetUrl) {
          setSuccessRedirectUri(targetUrl);
          window.location.href = targetUrl;
        }
      } catch (err) {
        if (err instanceof ApiClientError) {
          if (err.statusCode === 403) {
            handlePolicyError(err.message);
          } else {
            setErrorMessage(err.message);
          }
        } else {
          setErrorMessage(
            authMode === 'signup'
              ? 'Registration failed. Please check your information and try again.'
              : 'Authentication failed. Please check your credentials and try again.',
          );
        }
      } finally {
        setIsAuthorizing(false);
      }
      return;
    }

    try {
      const payload: {
        email: string;
        password: string;
        mode?: 'login' | 'signup';
        isSignUp?: boolean;
        name?: string;
        firstName?: string;
        lastName?: string;
        invitationToken?: string;
      } = {
        email: email.trim().toLowerCase(),
        password,
        invitationToken: invitationToken.trim() || undefined,
      };

      if (authMode === 'signup') {
        payload.mode = 'signup';
        payload.isSignUp = true;
        payload.firstName = firstName.trim();
        payload.lastName = lastName.trim();
        payload.name = `${firstName.trim()} ${lastName.trim()}`.trim();
      }

      const response = await authenticateHostedTransaction(transactionId!, payload);

      if (response.data) {
        if (response.data.consentRequired) {
          setIsConsentStep(true);
          setConsentingUser(
            response.data.user || {
              email: email.trim().toLowerCase(),
              displayName: firstName ? `${firstName} ${lastName}`.trim() : email.split('@')[0],
            },
          );
          return;
        }

        if (response.data.redirectUri) {
          const finalUrl = new URL(response.data.redirectUri, window.location.origin);
          const redirectTarget = finalUrl.toString();
          setSuccessRedirectUri(redirectTarget);
          window.location.href = redirectTarget;
          return;
        }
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
        oauthTransactionId: transaction.transactionId,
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

  const handleGrantConsent = async () => {
    const activeTxId = transactionId || transaction?.transactionId || bootstrapToken || tokenParam;
    if (!activeTxId || isGrantingConsent || isCancelling) return;

    try {
      setIsGrantingConsent(true);
      setErrorMessage(null);

      const res = await grantOAuthConsent(activeTxId);
      if (res.data?.redirectUri) {
        setSuccessRedirectUri(res.data.redirectUri);
        window.location.href = res.data.redirectUri;
      }
    } catch (err) {
      if (err instanceof ApiClientError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Failed to grant authorization. Please try again.');
      }
    } finally {
      setIsGrantingConsent(false);
    }
  };

  const handleCancel = async () => {
    const activeBootstrapToken = bootstrapToken || tokenParam;
    if (transactionId && !activeBootstrapToken) {
      try {
        setIsCancelling(true);
        const res = await cancelHostedTransaction(transactionId);
        const targetUri = res.data?.redirectUri || transaction?.redirectUri || redirectUriParam;
        if (targetUri) {
          const delimiter = targetUri.includes('?') ? '&' : '?';
          window.location.href = `${targetUri}${delimiter}error=access_denied&error_description=User%20cancelled%20authorization`;
          return;
        }
      } catch {
        // Fallback
      } finally {
        setIsCancelling(false);
      }
    }
    const targetUri = transaction?.redirectUri || redirectUriParam;
    if (targetUri) {
      const delimiter = targetUri.includes('?') ? '&' : '?';
      window.location.href = `${targetUri}${delimiter}error=access_denied&error_description=User%20cancelled%20authorization`;
    } else {
      if (typeof window !== 'undefined') {
        if (window.history.length > 1) {
          window.history.back();
        } else {
          window.location.href = '/';
        }
      }
    }
  };

  const appName = transaction?.application?.name || 'Application';

  // Determine available auth methods
  const hasPassword = transaction?.authMethods?.password?.available ?? false;
  const hasGoogle = transaction?.authMethods?.google?.available ?? false;
  const hasGithub = transaction?.authMethods?.github?.available ?? false;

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

  const themeStyles = resolveThemeStyles(transaction?.application?.branding, themeParam);

  return (
    <HostedAuthorizationLayout
      appName={appName}
      orgName={transaction?.organization?.name || 'Alethia Identity'}
      description={transaction?.application?.branding?.tagline || 'Secure application authentication'}
      branding={transaction?.application?.branding}
      themeParam={themeParam}
      accessPolicyType={transaction?.accessPolicy?.type}
      authMode={authMode}
      isConsentStep={isConsentStep}
    >
      <div className="space-y-6">
        {/* Loading State */}
        {isLoading && (
          <div className="py-12 flex flex-col items-center justify-center space-y-3">
            <Loader2 className="w-8 h-8 text-emerald-600 animate-spin" />
            <p className="text-sm font-medium text-gray-500">Verifying authorization request...</p>
          </div>
        )}

          {/* Success Redirect State */}
          {!isLoading && successRedirectUri && (
            <div className="py-8 text-center space-y-4">
              <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <h2 className="text-lg font-bold text-gray-900">
                {bootstrapToken || tokenParam ? 'Authentication Successful' : 'Authorization Successful'}
              </h2>
              <p className="text-sm text-gray-500">
                {bootstrapToken || tokenParam ? 'Redirecting you back to ' : 'Redirecting you safely back to '}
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
              <div className="pt-3">
                {transaction?.redirectUri ? (
                  <a
                    href={transaction.redirectUri}
                    aria-label="Return to Application"
                    className="inline-flex items-center justify-center px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium text-sm rounded-xl transition"
                  >
                    Return to {appName}
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={handleCancel}
                    aria-label="Return to Application"
                    className="inline-flex items-center justify-center px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium text-sm rounded-xl transition"
                  >
                    Return to {appName}
                  </button>
                )}
              </div>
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
              <div className="pt-3">
                {transaction?.redirectUri ? (
                  <a
                    href={transaction.redirectUri}
                    aria-label="Return to Application"
                    className="inline-flex items-center justify-center px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium text-sm rounded-xl transition"
                  >
                    Return to {appName}
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={handleCancel}
                    aria-label="Return to Application"
                    className="inline-flex items-center justify-center px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium text-sm rounded-xl transition"
                  >
                    Return to {appName}
                  </button>
                )}
              </div>
            </div>
          )}

          {/* General Error (e.g. invalid client or request) */}
          {!isLoading && errorMessage && !isLocked && !isExpired && !isCancelled && !transaction && (
            <div className="py-6 text-center space-y-4">
              <div className="w-12 h-12 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto">
                <AlertCircle className="w-7 h-7" />
              </div>
              <h2 className="text-lg font-bold text-gray-900">
                {policyErrorType === 'EXPIRED' || errorMessage.includes('bootstrap token')
                  ? 'Login Session Expired or Invalid'
                  : 'Unable to Authorize'}
              </h2>
              <p className="text-sm text-red-600">{errorMessage}</p>
              <div className="pt-3">
                <button
                  type="button"
                  onClick={handleCancel}
                  className="w-full py-2 px-4 bg-gray-50 hover:bg-gray-100 text-gray-600 font-medium text-xs rounded-xl border border-gray-200 transition"
                >
                  Return to {appName}
                </button>
              </div>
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

              {/* Consent Screen or Canonical Unified Themed Authentication Form */}
              {isConsentStep ? (
                <div className="space-y-5">
                  {/* Account Identity Card */}
                  <div
                    className="p-3.5 rounded-xl border flex items-center space-x-3.5"
                    style={{
                      backgroundColor: themeStyles.isDark ? 'rgba(0,0,0,0.35)' : 'rgba(0,0,0,0.03)',
                      borderColor: themeStyles.isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)',
                    }}
                  >
                    <div
                      className="w-10 h-10 rounded-full text-white font-bold flex items-center justify-center text-sm shadow-sm"
                      style={{ backgroundColor: themeStyles.primaryColor }}
                    >
                      {(consentingUser?.displayName || consentingUser?.email || email || 'U').charAt(0).toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[11px] font-medium opacity-70 uppercase tracking-wider">Signed in as</p>
                      <p className="text-sm font-semibold truncate" style={{ color: themeStyles.textColor }}>
                        {consentingUser?.email || email}
                      </p>
                    </div>
                    <span
                      className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium"
                      style={{
                        backgroundColor: `${themeStyles.primaryColor}22`,
                        color: themeStyles.primaryColor,
                      }}
                    >
                      Active
                    </span>
                  </div>

                  {/* Application Intent */}
                  <div className="text-xs font-medium" style={{ color: themeStyles.textColor, opacity: 0.85 }}>
                    <span className="font-semibold">{transaction.application.name}</span> would like permission to:
                  </div>

                  {/* Scopes List */}
                  {transaction.scopes && transaction.scopes.length > 0 && (
                    <div
                      className="p-4 rounded-xl border space-y-3"
                      style={{
                        backgroundColor: themeStyles.isDark ? 'rgba(0,0,0,0.35)' : 'rgba(0,0,0,0.03)',
                        borderColor: themeStyles.isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)',
                      }}
                    >
                      <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider opacity-75">
                        <span>Requested Permissions</span>
                        <span className="opacity-75 font-normal">
                          {transaction.scopes.length} scope{transaction.scopes.length > 1 ? 's' : ''}
                        </span>
                      </div>
                      <ul className="space-y-2.5">
                        {transaction.scopes.map((scope) => {
                          const { title, desc } = formatScopeLabel(scope);
                          return (
                            <li key={scope} className="flex items-start space-x-3 text-xs">
                              <Check className="w-4 h-4 flex-shrink-0 mt-0.5" style={{ color: themeStyles.primaryColor }} />
                              <div>
                                <span className="font-semibold" style={{ color: themeStyles.textColor }}>{title}</span>
                                <p className="opacity-75 mt-0.5">{desc}</p>
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  )}

                  {/* Security / Redirect Notice */}
                  <p className="text-[11px] text-center leading-relaxed opacity-75">
                    Authorizing will redirect to{' '}
                    <span
                      className="font-mono px-1 py-0.5 rounded text-[10px]"
                      style={{
                        backgroundColor: themeStyles.isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)',
                      }}
                    >
                      {(() => {
                        try {
                          return new URL(transaction.redirectUri).host;
                        } catch {
                          return transaction.redirectUri;
                        }
                      })()}
                    </span>
                  </p>

                  {/* Action Buttons */}
                  <div className="space-y-2.5 pt-2">
                    <button
                      type="button"
                      onClick={handleGrantConsent}
                      disabled={isGrantingConsent || isCancelling}
                      className="w-full py-3 px-4 text-white font-semibold text-sm rounded-xl transition shadow-lg flex items-center justify-center space-x-2 disabled:opacity-50 cursor-pointer"
                      style={{
                        backgroundColor: themeStyles.primaryColor,
                        borderRadius: themeStyles.borderRadius,
                        boxShadow: `0 8px 20px -4px ${themeStyles.primaryColor}55`,
                      }}
                    >
                      {isGrantingConsent ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Authorizing...</span>
                        </>
                      ) : (
                        <>
                          <ShieldCheck className="w-4 h-4 mr-1" />
                          <span>Authorize {transaction.application.name}</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={handleCancel}
                      disabled={isGrantingConsent || isCancelling}
                      className={`w-full py-2.5 px-4 text-xs font-medium rounded-xl border transition cursor-pointer flex items-center justify-center space-x-1.5 ${
                        themeStyles.isDark ? 'hover:bg-white/5' : 'hover:bg-slate-100'
                      }`}
                      style={{
                        backgroundColor: themeStyles.isDark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.02)',
                        borderColor: themeStyles.isDark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.12)',
                        color: themeStyles.isDark ? '#94a3b8' : '#64748b',
                        borderRadius: themeStyles.borderRadius,
                      }}
                    >
                      {isCancelling ? 'Cancelling...' : `Cancel and return to ${transaction.application.name}`}
                    </button>
                  </div>
                </div>
              ) : (
                /* Unified Themed Form (1:1 Match with Branding Preview) */
                <AuthFormView
                  authMode={authMode}
                  setAuthMode={(mode) => {
                    setAuthMode(mode);
                    setValidationErrors({});
                    setErrorMessage(null);
                  }}
                  email={email}
                  setEmail={setEmail}
                  password={password}
                  setPassword={setPassword}
                  firstName={firstName}
                  setFirstName={setFirstName}
                  lastName={lastName}
                  setLastName={setLastName}
                  confirmPassword={confirmPassword}
                  setConfirmPassword={setConfirmPassword}
                  invitationToken={invitationToken}
                  setInvitationToken={setInvitationToken}
                  validationErrors={validationErrors}
                  isAuthorizing={isAuthorizing}
                  isCancelling={isCancelling}
                  errorMessage={isLocked ? null : errorMessage}
                  errorType={policyErrorType}
                  ssoError={transaction.sso?.error}
                  hasPassword={hasPassword}
                  hasGoogle={hasGoogle}
                  hasGithub={hasGithub}
                  isSubmittingProvider={isSubmittingProvider}
                  handlePasswordSubmit={handlePasswordSubmit}
                  handleSocialLogin={handleProviderLogin}
                  onCancel={handleCancel}
                  appName={appName}
                  submitButtonText={
                    authMode === 'signup'
                      ? bootstrapToken || tokenParam
                        ? 'Create Account & Continue'
                        : 'Create Account & Authorize'
                      : bootstrapToken || tokenParam
                        ? 'Sign In & Continue'
                        : 'Sign in & Authorize'
                  }
                  themeStyles={themeStyles}
                  layout={transaction.application?.branding?.layout || 'CARD_CENTERED'}
                  accessPolicyType={transaction.accessPolicy?.type}
                  hideFooter={true}
                />
              )}
            </div>
          )}

          {/* Footer branding */}
          <p className="text-center text-xs text-gray-500 pt-4 border-t border-slate-800/60">
            Alethia Identity & Access Management &bull; RFC 6749 Compliant
          </p>
        </div>
      </HostedAuthorizationLayout>
    );
  };

