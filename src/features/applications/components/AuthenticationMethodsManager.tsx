import React, { useEffect, useState } from 'react';
import {
  Shield,
  KeyRound,
  Globe,
  Github,
  AlertCircle,
  Loader2,
  CheckCircle2,
  Lock,
  ExternalLink,
  ShieldAlert,
} from 'lucide-react';
import {
  getAuthenticationMethods,
  updateAuthenticationMethods,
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
    icon: Globe,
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

                      {!isConfigured && (
                        <div className="pt-1.5 flex items-center space-x-2">
                          <span className="text-xs text-amber-700 flex items-center space-x-1">
                            <ShieldAlert className="w-3.5 h-3.5" />
                            <span>Provider credentials not configured in environment.</span>
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setErrorMessage(
                                `To configure ${provider.name}, supply provider credentials (client ID & secret) in system configuration (Epic 9).`,
                              )
                            }
                            className="text-xs text-green-700 font-medium hover:underline inline-flex items-center space-x-0.5"
                          >
                            <span>Configure Provider</span>
                            <ExternalLink className="w-3 h-3" />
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
    </div>
  );
};
