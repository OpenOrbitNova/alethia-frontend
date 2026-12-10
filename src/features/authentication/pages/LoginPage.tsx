import React, { useEffect, useState } from 'react';
import { Link, useSearchParams, useParams } from 'react-router-dom';
import {
  ShieldCheck,
  AlertCircle,
  Loader2,
  Lock,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Github,
} from 'lucide-react';
import { GoogleIcon } from '../../../components/icons/GoogleIcon';
import { loginUser, UserDto, SessionDto, logoutUser, initiateOAuthLogin } from '../services/authService';
import {
  getAuthenticationMethods,
  ApplicationAuthMethods,
} from '../../applications/services/applicationService';
import { ApiClientError } from '../../../services/apiClient';
import { useOptionalAuth } from '../context/AuthContext';

export const LoginPage: React.FC = () => {
  const auth = useOptionalAuth();
  const [searchParams] = useSearchParams();
  const routeParams = useParams<{ applicationId?: string }>();

  // Extract application context if hosted login
  const targetApplicationId =
    routeParams.applicationId ||
    searchParams.get('applicationId') ||
    searchParams.get('client_id') ||
    undefined;

  const targetRedirectUri = searchParams.get('redirect_uri') || undefined;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [isLoading, setIsLoading] = useState(false);
  const [isSubmittingSocial, setIsSubmittingSocial] = useState<'google' | 'github' | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isLocked, setIsLocked] = useState(false);
  const [lockoutMessage, setLockoutMessage] = useState<string | null>(null);
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});

  const [authMethods, setAuthMethods] = useState<ApplicationAuthMethods | null>(null);
  const [isLoadingMethods, setIsLoadingMethods] = useState(false);

  const [authenticatedSession, setAuthenticatedSession] = useState<{
    user: UserDto;
    session: SessionDto;
  } | null>(null);

  // Parse error parameters if redirected back with OAuth failure
  useEffect(() => {
    const errorParam = searchParams.get('error');
    const errorDesc = searchParams.get('error_description');
    if (errorParam) {
      if (errorParam === 'access_denied') {
        setErrorMessage('Authentication was cancelled. You may try again.');
      } else {
        setErrorMessage(errorDesc || 'Failed to authenticate with external provider.');
      }
    }
  }, [searchParams]);

  // Load application authentication configuration if application ID is present
  useEffect(() => {
    if (!targetApplicationId) return;

    let isMounted = true;
    setIsLoadingMethods(true);

    getAuthenticationMethods(targetApplicationId)
      .then((res) => {
        if (isMounted && res.data?.methods) {
          setAuthMethods(res.data.methods);
        }
      })
      .catch(() => {
        // Fallback gracefully if methods fail to load
      })
      .finally(() => {
        if (isMounted) {
          setIsLoadingMethods(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [targetApplicationId]);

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setIsLocked(false);
    setLockoutMessage(null);

    if (!validate()) {
      return;
    }

    setIsLoading(true);

    try {
      const response = await loginUser({
        email: email.trim().toLowerCase(),
        password,
      });

      if (response.data) {
        setAuthenticatedSession({
          user: response.data.user,
          session: response.data.session,
        });
        auth?.setSessionData({
          user: response.data.user,
          session: response.data.session,
        });
      }
    } catch (err) {
      if (err instanceof ApiClientError) {
        if (
          err.message.includes('locked') ||
          (err.details && typeof err.details === 'object' && 'lockedUntil' in err.details)
        ) {
          setIsLocked(true);
          setLockoutMessage(err.message);
        } else {
          setErrorMessage(err.message);
        }
      } else {
        setErrorMessage('Failed to sign in. Please verify your connection.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleOAuthLogin = async (provider: 'google' | 'github') => {
    if (!targetApplicationId) {
      setErrorMessage(`Cannot initiate ${provider} login: Application context is missing.`);
      return;
    }

    setIsSubmittingSocial(provider);
    setErrorMessage(null);

    try {
      const response = await initiateOAuthLogin(provider, {
        applicationId: targetApplicationId,
        redirectUri: targetRedirectUri,
      });

      if (response.data?.authorizationUrl) {
        window.location.assign(response.data.authorizationUrl);
      } else {
        setErrorMessage(`Failed to receive authorization URL for ${provider}.`);
        setIsSubmittingSocial(null);
      }
    } catch (err) {
      if (err instanceof ApiClientError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage(`Failed to start ${provider} authentication flow.`);
      }
      setIsSubmittingSocial(null);
    }
  };

  // Check which methods are active
  const hasGoogle = Boolean(authMethods?.google?.enabled);
  const hasGithub = Boolean(authMethods?.github?.enabled);
  const hasPassword = authMethods ? Boolean(authMethods.password?.enabled) : true;
  const hasAnySocial = hasGoogle || hasGithub;

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Header Branding */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-12 h-12 bg-green-600 rounded-xl text-white shadow-lg shadow-green-200 mb-3">
            <ShieldCheck className="w-7 h-7" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">
            {targetApplicationId ? 'Sign in to Application' : 'Welcome Back'}
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            {targetApplicationId
              ? 'Choose your preferred authentication method to continue'
              : 'Sign in to your Alethia account'}
          </p>
        </div>

        {/* Card */}
        <div className="bg-white rounded-2xl shadow-xl shadow-gray-200/50 border border-gray-100 p-8">
          {authenticatedSession ? (
            /* Successful Authentication State */
            <div className="text-center py-4 space-y-4">
              <div className="inline-flex items-center justify-center w-14 h-14 bg-green-100 text-green-600 rounded-full mb-1">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h2 className="text-xl font-bold text-gray-900">Signed In Successfully</h2>
              <p className="text-sm text-gray-600">
                Active session created for{' '}
                <span className="font-semibold text-gray-800">
                  {authenticatedSession.user.email}
                </span>
              </p>
              <div className="p-3 bg-gray-50 rounded-xl text-left text-xs text-gray-600 space-y-1 font-mono border border-gray-100">
                <p>User ID: {authenticatedSession.user.id}</p>
                <p>Session ID: {authenticatedSession.session.sessionId}</p>
                <p>Status: {authenticatedSession.user.status}</p>
              </div>
              <div className="pt-2 space-y-2">
                <Link
                  to="/dashboard"
                  className="w-full py-2.5 px-4 bg-green-600 hover:bg-green-700 text-white font-medium text-sm rounded-xl transition-all shadow-md shadow-green-200 inline-flex items-center justify-center space-x-2"
                >
                  <span>Go to Dashboard</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <button
                  type="button"
                  onClick={async () => {
                    await logoutUser().catch(() => {});
                    auth?.setSessionData(null);
                    setAuthenticatedSession(null);
                  }}
                  className="w-full py-2.5 px-4 bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium text-sm rounded-xl transition-all"
                >
                  Sign Out
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Account Lock State Alert */}
              {isLocked && (
                <div className="flex items-start p-3 bg-amber-50 border border-amber-200 rounded-xl text-sm text-amber-800 space-x-2">
                  <AlertTriangle className="w-5 h-5 flex-shrink-0 mt-0.5 text-amber-600" />
                  <div>
                    <p className="font-semibold text-amber-900">Account Temporarily Locked</p>
                    <p className="text-xs text-amber-800 mt-0.5">
                      {lockoutMessage ||
                        'Too many consecutive failed login attempts. Please wait 15 minutes before retrying.'}
                    </p>
                  </div>
                </div>
              )}

              {/* General Error Alert */}
              {errorMessage && !isLocked && (
                <div className="flex items-start p-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700 space-x-2">
                  <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5 text-red-500" />
                  <span>{errorMessage}</span>
                </div>
              )}

              {/* Loading Methods Indicator */}
              {isLoadingMethods && (
                <div className="flex items-center justify-center py-4 space-x-2 text-xs text-gray-500">
                  <Loader2 className="w-4 h-4 animate-spin text-green-600" />
                  <span>Loading authentication options...</span>
                </div>
              )}

              {/* Social Login Buttons */}
              {hasAnySocial && (
                <div className="space-y-2.5">
                  {hasGoogle && (
                    <button
                      type="button"
                      onClick={() => handleOAuthLogin('google')}
                      disabled={isSubmittingSocial !== null || isLoading}
                      aria-label="Continue with Google"
                      className="w-full py-2.5 px-4 bg-white hover:bg-gray-50 border border-gray-300 text-gray-700 font-medium text-sm rounded-xl transition-all shadow-sm flex items-center justify-center space-x-2.5 disabled:opacity-50"
                    >
                      {isSubmittingSocial === 'google' ? (
                        <Loader2 className="w-4 h-4 animate-spin text-gray-600" />
                      ) : (
                        <GoogleIcon className="w-4 h-4" />
                      )}
                      <span>Continue with Google</span>
                    </button>
                  )}

                  {hasGithub && (
                    <button
                      type="button"
                      onClick={() => handleOAuthLogin('github')}
                      disabled={isSubmittingSocial !== null || isLoading}
                      aria-label="Continue with GitHub"
                      className="w-full py-2.5 px-4 bg-[#24292F] hover:bg-[#1B1F23] text-white font-medium text-sm rounded-xl transition-all shadow-sm flex items-center justify-center space-x-2.5 disabled:opacity-50"
                    >
                      {isSubmittingSocial === 'github' ? (
                        <Loader2 className="w-4 h-4 animate-spin text-white" />
                      ) : (
                        <Github className="w-4 h-4" />
                      )}
                      <span>Continue with GitHub</span>
                    </button>
                  )}
                </div>
              )}

              {/* Divider if both social and password are present */}
              {hasAnySocial && hasPassword && (
                <div className="relative my-4">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-gray-200" />
                  </div>
                  <div className="relative flex justify-center text-xs uppercase">
                    <span className="bg-white px-3 text-gray-500 font-medium tracking-wider">
                      or
                    </span>
                  </div>
                </div>
              )}

              {/* Standard Password Form */}
              {hasPassword && (
                <form onSubmit={handleSubmit} className="space-y-4">
                  {/* Email */}
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
                      Email Address
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="user@example.com"
                      disabled={isLoading || isLocked}
                      className={`w-full px-3.5 py-2.5 text-sm rounded-xl border bg-gray-50/50 focus:bg-white focus:outline-none focus:ring-2 transition-all ${
                        validationErrors.email
                          ? 'border-red-300 focus:ring-red-200 focus:border-red-500'
                          : 'border-gray-200 focus:ring-green-100 focus:border-green-600'
                      }`}
                    />
                    {validationErrors.email && (
                      <p className="text-xs text-red-600 mt-1">{validationErrors.email}</p>
                    )}
                  </div>

                  {/* Password */}
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider">
                        Password
                      </label>
                    </div>
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••••••"
                      disabled={isLoading || isLocked}
                      className={`w-full px-3.5 py-2.5 text-sm rounded-xl border bg-gray-50/50 focus:bg-white focus:outline-none focus:ring-2 transition-all ${
                        validationErrors.password
                          ? 'border-red-300 focus:ring-red-200 focus:border-red-500'
                          : 'border-gray-200 focus:ring-green-100 focus:border-green-600'
                      }`}
                    />
                    {validationErrors.password && (
                      <p className="text-xs text-red-600 mt-1">{validationErrors.password}</p>
                    )}
                  </div>

                  {/* Submit Button */}
                  <button
                    type="submit"
                    disabled={isLoading || isLocked}
                    className="w-full py-2.5 px-4 bg-green-600 hover:bg-green-700 disabled:opacity-50 text-white font-medium text-sm rounded-xl transition-all shadow-md shadow-green-200 flex items-center justify-center space-x-2 mt-4"
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Signing in...</span>
                      </>
                    ) : isLocked ? (
                      <>
                        <Lock className="w-4 h-4" />
                        <span>Account Locked</span>
                      </>
                    ) : (
                      <>
                        <span>Sign In</span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>

                  {/* Switch to Register */}
                  <div className="text-center pt-3 text-xs text-gray-500">
                    Don't have an account?{' '}
                    <Link to="/register" className="text-green-600 font-semibold hover:underline">
                      Register here
                    </Link>
                  </div>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
