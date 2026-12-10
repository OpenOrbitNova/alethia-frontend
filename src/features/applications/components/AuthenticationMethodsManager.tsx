import React, { useEffect, useState } from 'react';
import {
  Shield,
  KeyRound,
  Github,
  AlertCircle,
  Loader2,
  CheckCircle2,
  Lock,
  ShieldAlert,
  Settings,
  X,
  Copy,
  Check,
  Eye,
  EyeOff,
} from 'lucide-react';
import { GoogleIcon } from '../../../components/icons/GoogleIcon';
import {
  getAuthenticationMethods,
  updateAuthenticationMethods,
  getProviderConfig,
  saveProviderConfig,
  ApplicationAuthMethods,
  AuthMethodStatus,
} from '../services/applicationService';
import { ApiClientError } from '../../../services/apiClient';

interface AuthenticationMethodsManagerProps {
  applicationId: string;
  isReadOnly?: boolean;
  onUpdated?: (methods: ApplicationAuthMethods) => void;
}

type ProviderKey = 'password' | 'google' | 'github';

interface ProviderConfig {
  key: ProviderKey;
  name: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  configDocUrl?: string;
}

const PROVIDERS: ProviderConfig[] = [
  {
    key: 'password',
    name: 'Password (Argon2id)',
    description: 'Standard password authentication with Argon2id hashing and brute-force lockout protection.',
    icon: KeyRound,
  },
  {
    key: 'google',
    name: 'Google OAuth 2.0',
    description: 'Authenticate users with Google accounts and OpenID Connect federation.',
    icon: GoogleIcon,
  },
  {
    key: 'github',
    name: 'GitHub OAuth',
    description: 'Authenticate developers and teams with GitHub authorization.',
    icon: Github,
  },
];

export const AuthenticationMethodsManager: React.FC<AuthenticationMethodsManagerProps> = ({
  applicationId,
  isReadOnly = false,
  onUpdated,
}) => {
  const [methods, setMethods] = useState<ApplicationAuthMethods | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [updatingProvider, setUpdatingProvider] = useState<ProviderKey | null>(null);

  // Modal State for Provider Configuration
  const [activeModalProvider, setActiveModalProvider] = useState<ProviderConfig | null>(null);
  const [modalClientId, setModalClientId] = useState<string>('');
  const [modalClientSecret, setModalClientSecret] = useState<string>('');
  const [showSecret, setShowSecret] = useState<boolean>(false);
  const [modalScopes, setModalScopes] = useState<string>('');
  const [modalEnableImmediately, setModalEnableImmediately] = useState<boolean>(true);
  const [isExistingConfig, setIsExistingConfig] = useState<boolean>(false);
  const [isLoadingModalConfig, setIsLoadingModalConfig] = useState<boolean>(false);
  const [isSubmittingConfig, setIsSubmittingConfig] = useState<boolean>(false);
  const [modalError, setModalError] = useState<string | null>(null);
  const [isCopiedRedirect, setIsCopiedRedirect] = useState<boolean>(false);

  const fetchMethods = async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const response = await getAuthenticationMethods(applicationId);
      if (response.data) {
        setMethods(response.data.methods);
      }
    } catch (err) {
      if (err instanceof ApiClientError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Failed to load application authentication methods.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchMethods();
  }, [applicationId]);

  const activeEnabledCount = methods
    ? Object.values(methods).filter((m: AuthMethodStatus) => m.enabled).length
    : 0;

  const handleToggle = async (key: ProviderKey, nextEnabled: boolean) => {
    if (isReadOnly || !methods) return;

    const currentMethod = methods[key];

    // Client-side guard 1: cannot enable unconfigured provider
    if (nextEnabled && !currentMethod.configured) {
      setErrorMessage(`Cannot enable ${key} authentication because the provider is not configured.`);
      return;
    }

    // Client-side guard 2: cannot disable last active method
    if (!nextEnabled && activeEnabledCount <= 1 && currentMethod.enabled) {
      setErrorMessage('An application must have at least one active authentication method enabled.');
      return;
    }

    setUpdatingProvider(key);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      const response = await updateAuthenticationMethods(applicationId, {
        [key]: nextEnabled,
      });

      if (response.data) {
        setMethods(response.data.methods);
        if (onUpdated) {
          onUpdated(response.data.methods);
        }
        setSuccessMessage(
          `${key.charAt(0).toUpperCase() + key.slice(1)} authentication ${
            nextEnabled ? 'enabled' : 'disabled'
          } successfully.`,
        );
      }
    } catch (err) {
      if (err instanceof ApiClientError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage(`Failed to update ${key} authentication.`);
      }
    } finally {
      setUpdatingProvider(null);
    }
  };

  const handleOpenConfigModal = async (provider: ProviderConfig) => {
    setActiveModalProvider(provider);
    setModalError(null);
    setIsCopiedRedirect(false);
    setShowSecret(false);
    setModalClientSecret('');
    setModalEnableImmediately(true);

    const isCurrentlyConfigured = methods?.[provider.key]?.configured ?? false;
    setIsExistingConfig(isCurrentlyConfigured);

    if (provider.key === 'google') {
      setModalScopes('openid email profile');
    } else if (provider.key === 'github') {
      setModalScopes('read:user user:email');
    } else {
      setModalScopes('');
    }

    if (isCurrentlyConfigured) {
      setIsLoadingModalConfig(true);
      try {
        const res = await getProviderConfig(applicationId, provider.key);
        if (res.data?.provider) {
          setModalClientId(res.data.provider.clientId || '');
          if (res.data.provider.scopes?.length) {
            setModalScopes(res.data.provider.scopes.join(' '));
          }
        }
      } catch {
        // Fallback to empty if not found
      } finally {
        setIsLoadingModalConfig(false);
      }
    } else {
      setModalClientId('');
      setIsLoadingModalConfig(false);
    }
  };

  const handleCopyRedirectUri = (callbackUri: string) => {
    navigator.clipboard.writeText(callbackUri);
    setIsCopiedRedirect(true);
    setTimeout(() => setIsCopiedRedirect(false), 2500);
  };

  const handleSaveProviderConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeModalProvider) return;

    if (!modalClientId.trim()) {
      setModalError('Client ID is required.');
      return;
    }

    if (!isExistingConfig && !modalClientSecret.trim()) {
      setModalError('Client Secret is required to configure a new identity provider.');
      return;
    }

    setIsSubmittingConfig(true);
    setModalError(null);

    try {
      const parsedScopes = modalScopes.trim()
        ? modalScopes.trim().split(/[\s,]+/).filter(Boolean)
        : undefined;

      await saveProviderConfig(applicationId, activeModalProvider.key, {
        clientId: modalClientId.trim(),
        clientSecret: modalClientSecret.trim() ? modalClientSecret.trim() : undefined,
        scopes: parsedScopes,
        enabled: true,
      });

      if (modalEnableImmediately) {
        await updateAuthenticationMethods(applicationId, {
          [activeModalProvider.key]: true,
        });
      }

      await fetchMethods();

      setSuccessMessage(
        `${activeModalProvider.name} configuration saved successfully.${
          modalEnableImmediately ? ' Provider has been enabled.' : ''
        }`,
      );
      setActiveModalProvider(null);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setModalError(err.message);
      } else {
        setModalError(`Failed to save ${activeModalProvider.name} configuration.`);
      }
    } finally {
      setIsSubmittingConfig(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Info */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6 sm:p-8 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2.5">
              <div className="w-8 h-8 rounded-lg bg-green-500/10 flex items-center justify-center text-green-600">
                <Shield className="w-4 h-4" />
              </div>
              <h2 className="text-base font-bold text-gray-900">Authentication Methods</h2>
            </div>
            <p className="text-sm text-gray-500 mt-1 max-w-2xl leading-relaxed">
              Control the authentication methods available to end users of this application. A
              method must be <strong>configured</strong> with provider credentials before it can be{' '}
              <strong>enabled</strong>. At least one method must remain active.
            </p>
          </div>
        </div>

        {isReadOnly && (
          <div className="mt-4 p-3 rounded-xl bg-amber-50 border border-amber-200 flex items-center space-x-2 text-amber-800 text-xs font-medium">
            <Lock className="w-4 h-4 flex-shrink-0" />
            <span>
              Read-only mode: Organization VIEWER role cannot modify authentication methods. Contact an
              Owner or Admin for access.
            </span>
          </div>
        )}

        {errorMessage && (
          <div className="mt-4 p-4 rounded-xl bg-red-50 border border-red-200 flex items-start space-x-3 text-red-700">
            <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5 text-red-500" />
            <div className="text-sm font-medium">{errorMessage}</div>
          </div>
        )}

        {successMessage && (
          <div className="mt-4 p-4 rounded-xl bg-green-50 border border-green-200 flex items-start space-x-3 text-green-700">
            <CheckCircle2 className="w-5 h-5 flex-shrink-0 mt-0.5 text-green-600" />
            <div className="text-sm font-medium">{successMessage}</div>
          </div>
        )}
      </div>

      {/* Methods List */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-16 space-y-3">
            <Loader2 className="w-8 h-8 text-green-600 animate-spin" />
            <p className="text-sm text-gray-500 font-medium">Loading authentication methods...</p>
          </div>
        ) : methods ? (
          <div className="divide-y divide-gray-100">
            {PROVIDERS.map((provider) => {
              const methodState = methods[provider.key];
              const isEnabled = methodState?.enabled ?? false;
              const isConfigured = methodState?.configured ?? false;
              const isAvailable = methodState?.available ?? false;
              const isCurrentlyUpdating = updatingProvider === provider.key;

              // Disabling conditions
              const cannotDisableBecauseLast = isEnabled && activeEnabledCount <= 1;
              const cannotEnableBecauseNotConfigured = !isEnabled && !isConfigured;
              const isToggleDisabled =
                isReadOnly ||
                isCurrentlyUpdating ||
                cannotDisableBecauseLast ||
                cannotEnableBecauseNotConfigured;

              const Icon = provider.icon;
              const isExternalOAuth = provider.key === 'google' || provider.key === 'github';

              return (
                <div
                  key={provider.key}
                  className="p-6 sm:p-7 flex flex-col md:flex-row md:items-center justify-between gap-6 hover:bg-gray-50/50 transition-colors"
                >
                  <div className="flex items-start space-x-4">
                    <div
                      className={`w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 border ${
                        isEnabled
                          ? 'bg-green-50 border-green-200 text-green-600'
                          : 'bg-gray-50 border-gray-200 text-gray-400'
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>

                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-bold text-gray-900">{provider.name}</h3>

                        {/* Configured status badge */}
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold ${
                            isConfigured
                              ? 'bg-blue-50 text-blue-700 border border-blue-200'
                              : 'bg-amber-50 text-amber-700 border border-amber-200'
                          }`}
                        >
                          {isConfigured ? 'Configured' : 'Not configured'}
                        </span>

                        {/* Enabled status badge */}
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold ${
                            isEnabled
                              ? 'bg-green-100 text-green-800'
                              : 'bg-gray-100 text-gray-600'
                          }`}
                        >
                          {isEnabled ? 'Enabled' : 'Disabled'}
                        </span>

                        {/* Effective availability badge */}
                        {isAvailable ? (
                          <span className="inline-flex items-center text-[11px] font-medium text-emerald-600">
                            ● Active
                          </span>
                        ) : null}
                      </div>

                      <p className="text-xs text-gray-500 max-w-xl leading-relaxed">
                        {provider.description}
                      </p>

                      {/* Not configured notice & Action */}
                      {!isConfigured && isExternalOAuth && (
                        <div className="pt-2 flex flex-wrap items-center gap-2">
                          <span className="text-xs text-amber-700 flex items-center space-x-1">
                            <ShieldAlert className="w-3.5 h-3.5" />
                            <span>Provider credentials not configured.</span>
                          </span>
                          {!isReadOnly && (
                            <button
                              type="button"
                              onClick={() => handleOpenConfigModal(provider)}
                              className="text-xs text-green-700 font-semibold hover:underline inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg bg-green-50 border border-green-200 hover:bg-green-100 transition-colors"
                            >
                              <Settings className="w-3 h-3" />
                              <span>Configure Provider</span>
                            </button>
                          )}
                        </div>
                      )}

                      {/* Configured External Provider Edit Action */}
                      {isConfigured && isExternalOAuth && !isReadOnly && (
                        <div className="pt-1.5 flex items-center">
                          <button
                            type="button"
                            onClick={() => handleOpenConfigModal(provider)}
                            className="text-xs text-gray-600 font-medium hover:text-gray-900 inline-flex items-center space-x-1 hover:underline"
                          >
                            <Settings className="w-3.5 h-3.5 text-gray-500" />
                            <span>Configure Credentials & Scopes</span>
                          </button>
                        </div>
                      )}

                      {cannotDisableBecauseLast && !isReadOnly && (
                        <p className="text-[11px] text-gray-400 italic pt-0.5">
                          At least one authentication method must remain enabled.
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Toggle Control */}
                  <div className="flex items-center space-x-3 self-end md:self-center">
                    {isCurrentlyUpdating && (
                      <Loader2 className="w-4 h-4 text-green-600 animate-spin" />
                    )}

                    <button
                      type="button"
                      role="switch"
                      aria-checked={isEnabled}
                      aria-label={`Toggle ${provider.name}`}
                      disabled={isToggleDisabled}
                      onClick={() => handleToggle(provider.key, !isEnabled)}
                      className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-green-600 focus:ring-offset-2 ${
                        isEnabled ? 'bg-green-600' : 'bg-gray-200'
                      } ${
                        isToggleDisabled
                          ? 'opacity-50 cursor-not-allowed hover:bg-opacity-50'
                          : 'hover:bg-opacity-90'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                          isEnabled ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : null}
      </div>

      {/* Provider Configuration Modal */}
      {activeModalProvider && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-gray-100 space-y-4 max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div className="flex items-center space-x-2.5">
                <div className="p-2 bg-green-50 text-green-600 rounded-xl">
                  {React.createElement(activeModalProvider.icon, { className: 'w-5 h-5' })}
                </div>
                <div>
                  <h3 className="text-base font-bold text-gray-900">
                    Configure {activeModalProvider.name}
                  </h3>
                  <p className="text-xs text-gray-500">
                    Set up OAuth 2.0 client credentials for this application
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveModalProvider(null)}
                className="text-gray-400 hover:text-gray-600 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Error Message inside Modal */}
            {modalError && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-start space-x-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5 text-red-500" />
                <span>{modalError}</span>
              </div>
            )}

            {isLoadingModalConfig ? (
              <div className="flex flex-col items-center justify-center py-8 space-y-2">
                <Loader2 className="w-6 h-6 text-green-600 animate-spin" />
                <p className="text-xs text-gray-500 font-medium">Loading existing provider settings...</p>
              </div>
            ) : (
              <form onSubmit={handleSaveProviderConfig} className="space-y-4">
                {/* Callback URL Box */}
                {(() => {
                  const backendBaseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5001';
                  const callbackUri = `${backendBaseUrl}/api/v1/auth/${activeModalProvider.key}/callback`;
                  return (
                    <div className="bg-gray-50 border border-gray-200 rounded-xl p-3.5 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-gray-700 uppercase tracking-wider">
                          Authorized Callback / Redirect URI
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopyRedirectUri(callbackUri)}
                          className="text-xs font-medium text-green-700 hover:text-green-800 flex items-center space-x-1"
                        >
                          {isCopiedRedirect ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-green-600" />
                              <span className="text-green-600 font-semibold">Copied!</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>Copy Callback URI</span>
                            </>
                          )}
                        </button>
                      </div>
                      <div className="font-mono text-xs text-gray-800 break-all select-all bg-white p-2 rounded-lg border border-gray-200">
                        {callbackUri}
                      </div>
                      <p className="text-[11px] text-gray-500">
                        Add this callback URL to your{' '}
                        {activeModalProvider.key === 'google'
                          ? 'Google Cloud Console OAuth 2.0 Client credentials'
                          : 'GitHub OAuth Application settings'}
                        .
                      </p>
                    </div>
                  );
                })()}

                {/* Client ID */}
                <div>
                  <label
                    htmlFor="provider-client-id"
                    className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5"
                  >
                    Client ID <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="provider-client-id"
                    type="text"
                    value={modalClientId}
                    onChange={(e) => setModalClientId(e.target.value)}
                    placeholder={
                      activeModalProvider.key === 'google'
                        ? '1234567890-abcdef.apps.googleusercontent.com'
                        : 'Iv1.1234567890abcdef'
                    }
                    disabled={isSubmittingConfig}
                    className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-gray-200 bg-gray-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-green-100 focus:border-green-600 transition-all font-mono"
                  />
                </div>

                {/* Client Secret */}
                <div>
                  <label
                    htmlFor="provider-client-secret"
                    className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5"
                  >
                    Client Secret{' '}
                    {isExistingConfig ? (
                      <span className="text-gray-400 font-normal lowercase">(optional if unchanged)</span>
                    ) : (
                      <span className="text-red-500">*</span>
                    )}
                  </label>
                  <div className="relative">
                    <input
                      id="provider-client-secret"
                      type={showSecret ? 'text' : 'password'}
                      value={modalClientSecret}
                      onChange={(e) => setModalClientSecret(e.target.value)}
                      placeholder={
                        isExistingConfig
                          ? '•••••••••••••••• (Leave blank to keep existing encrypted secret)'
                          : 'Enter client secret'
                      }
                      disabled={isSubmittingConfig}
                      className="w-full pl-3.5 pr-10 py-2.5 text-xs rounded-xl border border-gray-200 bg-gray-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-green-100 focus:border-green-600 transition-all font-mono"
                    />
                    <button
                      type="button"
                      onClick={() => setShowSecret(!showSecret)}
                      className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600"
                    >
                      {showSecret ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  <p className="text-[11px] text-gray-500 mt-1 flex items-center space-x-1">
                    <Lock className="w-3 h-3 text-emerald-600 inline mr-0.5 flex-shrink-0" />
                    <span>Encrypted at rest with AES-256-GCM. Never exposed in responses or logs.</span>
                  </p>
                </div>

                {/* Scopes */}
                <div>
                  <label
                    htmlFor="provider-scopes"
                    className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5"
                  >
                    Authorized Scopes
                  </label>
                  <input
                    id="provider-scopes"
                    type="text"
                    value={modalScopes}
                    onChange={(e) => setModalScopes(e.target.value)}
                    placeholder="openid email profile"
                    disabled={isSubmittingConfig}
                    className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-gray-200 bg-gray-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-green-100 focus:border-green-600 transition-all font-mono"
                  />
                  <p className="text-[11px] text-gray-500 mt-1">
                    Space-separated list of scopes to request from the identity provider.
                  </p>
                </div>

                {/* Enable Provider Checkbox */}
                <div className="flex items-center space-x-2 pt-1">
                  <input
                    id="enable-immediately"
                    type="checkbox"
                    checked={modalEnableImmediately}
                    onChange={(e) => setModalEnableImmediately(e.target.checked)}
                    disabled={isSubmittingConfig}
                    className="rounded text-green-600 focus:ring-green-500 h-4 w-4 border-gray-300"
                  />
                  <label htmlFor="enable-immediately" className="text-xs font-medium text-gray-700">
                    Enable this provider for application sign-in immediately
                  </label>
                </div>

                {/* Modal Actions */}
                <div className="flex items-center justify-end space-x-3 pt-3 border-t border-gray-100">
                  <button
                    type="button"
                    onClick={() => setActiveModalProvider(null)}
                    disabled={isSubmittingConfig}
                    className="px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 rounded-xl transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmittingConfig}
                    className="px-4 py-2 text-sm font-medium text-white bg-green-600 hover:bg-green-700 rounded-xl transition-all shadow-md shadow-green-200 flex items-center space-x-2"
                  >
                    {isSubmittingConfig && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>Save Configuration</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
