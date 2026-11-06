import React, { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Link2,
  ArrowLeft,
  AlertTriangle,
  RefreshCw,
  CheckCircle2,
  ShieldAlert,
  Calendar,
  Clock,
} from 'lucide-react';
import { useAuth } from '../../authentication/context/AuthContext';
import {
  getConnectedIdentities,
  unlinkProvider,
  ConnectedProvider,
} from '../services/identitiesService';

export const ConnectedAccountsPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [providers, setProviders] = useState<ConnectedProvider[]>([]);
  const [hasPassword, setHasPassword] = useState<boolean>(true);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Disconnect Confirmation Modal
  const [providerToDisconnect, setProviderToDisconnect] = useState<ConnectedProvider | null>(null);
  const [isDisconnecting, setIsDisconnecting] = useState<boolean>(false);

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }
    loadIdentities();
  }, [user, navigate]);

  const loadIdentities = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await getConnectedIdentities();
      setProviders(res.providers);
      setHasPassword(res.hasPassword);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load connected accounts');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmDisconnect = async () => {
    if (!providerToDisconnect) return;

    try {
      setIsDisconnecting(true);
      setError(null);
      setSuccessMessage(null);

      await unlinkProvider(providerToDisconnect.id || providerToDisconnect.provider);

      setSuccessMessage(`${providerToDisconnect.provider} account was successfully disconnected.`);
      setProviderToDisconnect(null);
      await loadIdentities();
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'Failed to disconnect account. You cannot remove your only authentication method.',
      );
      setProviderToDisconnect(null);
    } finally {
      setIsDisconnecting(false);
    }
  };

  const formatDate = (isoString?: string): string => {
    if (!isoString) return 'Recently';
    try {
      return new Date(isoString).toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
    } catch {
      return isoString;
    }
  };

  const getProviderDisplayName = (provider: string): string => {
    if (provider === 'GOOGLE') return 'Google';
    if (provider === 'GITHUB') return 'GitHub';
    return provider.charAt(0).toUpperCase() + provider.slice(1).toLowerCase();
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Navigation & Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 border-b border-slate-200">
          <div>
            <Link
              to="/settings/security"
              className="inline-flex items-center text-sm font-medium text-slate-500 hover:text-slate-800 transition mb-2"
            >
              <ArrowLeft className="w-4 h-4 mr-1.5" />
              Back to Security
            </Link>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900 flex items-center gap-3">
              <Link2 className="w-8 h-8 text-indigo-600" />
              Connected Accounts
            </h1>
            <p className="text-slate-600 text-sm mt-1">
              Manage the external identity providers you can use to sign in to Alethia.
            </p>
          </div>

          <button
            onClick={loadIdentities}
            disabled={loading}
            className="inline-flex items-center px-3.5 py-2 text-sm font-medium rounded-lg text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 shadow-sm transition disabled:opacity-50"
            aria-label="Refresh connected accounts"
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin text-indigo-600' : ''}`} />
            Refresh
          </button>
        </div>

        {/* Success Alert */}
        {successMessage && (
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-start gap-3 shadow-sm">
            <CheckCircle2 className="w-5 h-5 flex-shrink-0 mt-0.5 text-emerald-600" />
            <div className="flex-1 text-sm font-medium">{successMessage}</div>
            <button
              onClick={() => setSuccessMessage(null)}
              className="text-xs text-emerald-700 hover:underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Error Alert */}
        {error && (
          <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 flex items-start gap-3 shadow-sm">
            <AlertTriangle className="w-5 h-5 flex-shrink-0 mt-0.5 text-rose-600" />
            <div className="flex-1 text-sm font-medium">{error}</div>
            <button
              onClick={loadIdentities}
              className="text-sm font-semibold underline hover:no-underline ml-auto"
            >
              Retry
            </button>
          </div>
        )}

        {/* Info Box about Auth Method Safety */}
        <div className="p-4 rounded-xl bg-indigo-50/70 border border-indigo-100 text-indigo-900 flex items-start gap-3 text-sm">
          <ShieldAlert className="w-5 h-5 text-indigo-600 flex-shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold">Authentication Safeguard:</span> Alethia prevents disconnecting your final usable sign-in method so you never get locked out of your account.
            {!hasPassword && providers.length <= 1 && (
              <span className="block mt-1 text-indigo-700 font-medium">
                Note: Since you currently do not have a password set, your connected account is your sole sign-in method.
              </span>
            )}
          </div>
        </div>

        {/* Providers List */}
        <div className="space-y-4">
          {loading ? (
            <div className="space-y-3" aria-busy="true" aria-label="Loading accounts">
              {[1, 2].map((n) => (
                <div key={n} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm animate-pulse flex items-center justify-between">
                  <div className="space-y-2 w-1/3">
                    <div className="h-5 bg-slate-200 rounded w-1/2" />
                    <div className="h-4 bg-slate-100 rounded w-3/4" />
                  </div>
                  <div className="h-8 bg-slate-200 rounded w-24" />
                </div>
              ))}
            </div>
          ) : providers.length === 0 ? (
            <div className="bg-white p-12 rounded-2xl border border-slate-200 shadow-sm text-center space-y-3">
              <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                <Link2 className="w-6 h-6" />
              </div>
              <h2 className="text-base font-semibold text-slate-900">No connected accounts</h2>
              <p className="text-sm text-slate-500 max-w-sm mx-auto">
                You authenticate using your primary password credentials. You can connect external Google or GitHub accounts during sign-in.
              </p>
            </div>
          ) : (
            providers.map((item) => (
              <div
                key={item.id}
                className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 hover:border-slate-300 transition"
              >
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-slate-100 border border-slate-200 text-slate-700 flex items-center justify-center font-bold text-lg">
                    {item.provider.charAt(0).toUpperCase()}
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <h3 className="text-base font-bold text-slate-900">{getProviderDisplayName(item.provider)}</h3>
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        Connected
                      </span>
                    </div>
                    <div className="text-sm text-slate-600 font-medium">
                      {item.email || item.providerEmail || 'Connected identity'}
                    </div>
                    <div className="flex items-center gap-4 text-xs text-slate-400 pt-1">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" />
                        Connected {formatDate(item.connectedAt || item.linkedAt)}
                      </span>
                      {item.lastUsedAt && (
                        <span className="flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" />
                          Last used {formatDate(item.lastUsedAt)}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => setProviderToDisconnect(item)}
                  className="px-4 py-2 text-sm font-semibold text-rose-600 hover:text-rose-700 hover:bg-rose-50 border border-rose-200 rounded-lg transition"
                >
                  Disconnect
                </button>
              </div>
            ))
          )}
        </div>

        {/* Disconnect Confirmation Modal */}
        {providerToDisconnect && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4 animate-in fade-in duration-200"
            role="dialog"
            aria-modal="true"
            aria-labelledby="disconnect-modal-title"
          >
            <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 space-y-4">
              <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div className="text-center space-y-2">
                <h2 id="disconnect-modal-title" className="text-lg font-bold text-slate-900">
                  Disconnect {providerToDisconnect.provider}?
                </h2>
                <p className="text-sm text-slate-500">
                  You will no longer be able to use your {providerToDisconnect.provider} account (
                  <span className="font-semibold text-slate-700">
                    {providerToDisconnect.email || providerToDisconnect.providerEmail}
                  </span>
                  ) to sign in to Alethia.
                </p>
              </div>

              <div className="pt-2 flex items-center gap-3">
                <button
                  onClick={() => setProviderToDisconnect(null)}
                  disabled={isDisconnecting}
                  className="flex-1 py-2.5 px-4 text-sm font-semibold rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 transition"
                >
                  Cancel
                </button>
                <button
                  onClick={handleConfirmDisconnect}
                  disabled={isDisconnecting}
                  className="flex-1 py-2.5 px-4 text-sm font-semibold rounded-lg bg-rose-600 hover:bg-rose-700 text-white transition disabled:opacity-50"
                >
                  {isDisconnecting ? 'Disconnecting...' : 'Confirm Disconnect'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
