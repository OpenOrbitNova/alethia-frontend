import React, { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  ShieldCheck,
  KeyRound,
  Laptop,
  Link2,
  History,
  ChevronRight,
  AlertTriangle,
  RefreshCw,
  Lock,
  ArrowLeft,
  CheckCircle2,
} from 'lucide-react';
import { useAuth } from '../../authentication/context/AuthContext';
import { getSessions, SessionItem } from '../services/sessionService';
import { getConnectedIdentities, ConnectedProvider } from '../services/identitiesService';
import { getLoginHistory, LoginHistoryItem } from '../services/loginHistoryService';

export const SecurityDashboardPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [sessions, setSessions] = useState<SessionItem[]>([]);
  const [hasPassword, setHasPassword] = useState<boolean>(true);
  const [providers, setProviders] = useState<ConnectedProvider[]>([]);
  const [recentLogin, setRecentLogin] = useState<LoginHistoryItem | null>(null);

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }
    loadDashboardData();
  }, [user, navigate]);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      setError(null);

      const [sessionsData, identitiesData, historyData] = await Promise.all([
        getSessions().catch(() => []),
        getConnectedIdentities().catch(() => ({ hasPassword: true, providers: [] })),
        getLoginHistory(1, 1).catch(() => ({ data: [], pagination: { page: 1, limit: 1, total: 0, totalPages: 1 } })),
      ]);

      setSessions(sessionsData);
      setHasPassword(identitiesData.hasPassword);
      setProviders(identitiesData.providers);
      setRecentLogin(historyData.data?.[0] || null);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load security dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const activeSessionCount = sessions.length;
  const connectedAccountCount = providers.length;

  const formatRecentDevice = (
    device?: string | { browser?: string; os?: string },
    userAgent?: string,
  ): string => {
    if (typeof device === 'string') return device;
    if (device && typeof device === 'object') {
      const parts = [device.browser, device.os].filter(Boolean);
      if (parts.length > 0) return parts.join(' · ');
    }
    return userAgent || 'Unknown Device';
  };

  const formatRecentDate = (timestamp?: string): string => {
    if (!timestamp) return '';
    try {
      return new Date(timestamp).toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return timestamp;
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto space-y-8">
        {/* Header & Back link */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 border-b border-slate-200">
          <div className="space-y-1">
            <Link
              to="/dashboard"
              className="inline-flex items-center text-sm font-medium text-slate-500 hover:text-slate-800 transition mb-2"
            >
              <ArrowLeft className="w-4 h-4 mr-1.5" />
              Back to Dashboard
            </Link>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900 flex items-center gap-3">
              <ShieldCheck className="w-8 h-8 text-indigo-600" />
              Security Settings
            </h1>
            <p className="text-slate-600 text-sm">
              Review and manage your account authentication, active sessions, and security history.
            </p>
          </div>

          <button
            onClick={loadDashboardData}
            disabled={loading}
            className="inline-flex items-center px-3.5 py-2 text-sm font-medium rounded-lg text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 shadow-sm transition disabled:opacity-50"
            aria-label="Refresh security data"
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin text-indigo-600' : ''}`} />
            Refresh
          </button>
        </div>

        {/* Global Error Banner */}
        {error && (
          <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 flex items-start gap-3 shadow-sm">
            <AlertTriangle className="w-5 h-5 flex-shrink-0 mt-0.5 text-rose-600" />
            <div className="flex-1 text-sm font-medium">{error}</div>
            <button
              onClick={loadDashboardData}
              className="text-sm font-semibold underline hover:no-underline ml-auto"
            >
              Retry
            </button>
          </div>
        )}

        {/* Account Protection Status Banner */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
              <CheckCircle2 className="w-7 h-7 text-emerald-600" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900">Your account is protected</h2>
              <p className="text-sm text-slate-500">
                Centralized security controls and session verification are active.
              </p>
            </div>
          </div>
          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
            Active Protection
          </span>
        </div>

        {/* Loading State Skeleton */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6" aria-busy="true" aria-label="Loading security information">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm animate-pulse space-y-4">
                <div className="w-10 h-10 bg-slate-200 rounded-xl" />
                <div className="h-5 bg-slate-200 rounded w-1/3" />
                <div className="h-4 bg-slate-100 rounded w-2/3" />
                <div className="h-8 bg-slate-100 rounded w-1/4 mt-4" />
              </div>
            ))}
          </div>
        ) : (
          /* High-Level Security Overview Cards */
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Password Card */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between hover:border-slate-300 transition group">
              <div>
                <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-4">
                  <KeyRound className="w-5 h-5" />
                </div>
                <h3 className="text-lg font-bold text-slate-900">Password</h3>
                <p className="text-sm text-slate-600 mt-1">
                  {hasPassword
                    ? 'Your password credential is active and protected with Argon2id.'
                    : 'No password set. You sign in using external identity providers.'}
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">
                  Status: <strong className="text-slate-700">{hasPassword ? 'Enabled' : 'Disabled'}</strong>
                </span>
                <span className="text-sm font-semibold text-indigo-600 group-hover:text-indigo-700 inline-flex items-center">
                  Protected <Lock className="w-3.5 h-3.5 ml-1 text-slate-400" />
                </span>
              </div>
            </div>

            {/* Active Sessions Card */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between hover:border-slate-300 transition group">
              <div>
                <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mb-4">
                  <Laptop className="w-5 h-5" />
                </div>
                <h3 className="text-lg font-bold text-slate-900">Active Sessions</h3>
                <p className="text-sm text-slate-600 mt-1">
                  {activeSessionCount === 1
                    ? '1 active browser session on your current device.'
                    : `${activeSessionCount} active sessions across devices and browsers.`}
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between">
                <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700">
                  {activeSessionCount} {activeSessionCount === 1 ? 'Session' : 'Sessions'}
                </span>
                <Link
                  to="/settings/security/sessions"
                  className="text-sm font-semibold text-indigo-600 group-hover:text-indigo-700 inline-flex items-center hover:underline focus:outline-none focus:ring-2 focus:ring-indigo-500 rounded"
                >
                  Manage Sessions <ChevronRight className="w-4 h-4 ml-1" />
                </Link>
              </div>
            </div>

            {/* Connected Accounts Card */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between hover:border-slate-300 transition group">
              <div>
                <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center mb-4">
                  <Link2 className="w-5 h-5" />
                </div>
                <h3 className="text-lg font-bold text-slate-900">Connected Accounts</h3>
                <p className="text-sm text-slate-600 mt-1">
                  {connectedAccountCount === 0
                    ? 'No external OAuth accounts connected to your identity.'
                    : `${connectedAccountCount} external identity provider${connectedAccountCount === 1 ? '' : 's'} linked.`}
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between">
                <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-purple-50 text-purple-700">
                  {connectedAccountCount} Connected
                </span>
                <Link
                  to="/settings/security/connected-accounts"
                  className="text-sm font-semibold text-indigo-600 group-hover:text-indigo-700 inline-flex items-center hover:underline focus:outline-none focus:ring-2 focus:ring-indigo-500 rounded"
                >
                  Manage Accounts <ChevronRight className="w-4 h-4 ml-1" />
                </Link>
              </div>
            </div>

            {/* Recent Login Activity Card */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between hover:border-slate-300 transition group">
              <div>
                <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center mb-4">
                  <History className="w-5 h-5" />
                </div>
                <h3 className="text-lg font-bold text-slate-900">Recent Login Activity</h3>
                <p className="text-sm text-slate-600 mt-1">
                  {recentLogin
                    ? `${formatRecentDevice(recentLogin.device, recentLogin.userAgent)}${
                        recentLogin.timestamp || recentLogin.createdAt
                          ? ` · ${formatRecentDate(recentLogin.timestamp || recentLogin.createdAt)}`
                          : ''
                      }`
                    : 'No previous login history recorded.'}
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">
                  {recentLogin ? (
                    <span className="inline-flex items-center text-emerald-700 font-semibold">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mr-1.5" />
                      {recentLogin.status}
                    </span>
                  ) : (
                    'Audit Ready'
                  )}
                </span>
                <Link
                  to="/settings/security/login-history"
                  className="text-sm font-semibold text-indigo-600 group-hover:text-indigo-700 inline-flex items-center hover:underline focus:outline-none focus:ring-2 focus:ring-indigo-500 rounded"
                >
                  View History <ChevronRight className="w-4 h-4 ml-1" />
                </Link>
              </div>
            </div>
          </div>
        )}

        {/* Security Navigation & Shortcuts Section */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
          <h2 className="text-lg font-bold text-slate-900">Security Navigation</h2>
          <div className="divide-y divide-slate-100">
            <Link
              to="/settings/security/sessions"
              className="py-3.5 flex items-center justify-between text-slate-700 hover:text-indigo-600 hover:bg-slate-50 px-3 rounded-lg transition"
            >
              <div className="flex items-center gap-3">
                <Laptop className="w-5 h-5 text-slate-400" />
                <div>
                  <div className="text-sm font-semibold">Active Sessions</div>
                  <div className="text-xs text-slate-500">View devices and revoke specific browser sessions</div>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400" />
            </Link>

            <Link
              to="/settings/security/connected-accounts"
              className="py-3.5 flex items-center justify-between text-slate-700 hover:text-indigo-600 hover:bg-slate-50 px-3 rounded-lg transition"
            >
              <div className="flex items-center gap-3">
                <Link2 className="w-5 h-5 text-slate-400" />
                <div>
                  <div className="text-sm font-semibold">Connected Accounts</div>
                  <div className="text-xs text-slate-500">Manage Google, GitHub, and external sign-in identities</div>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400" />
            </Link>

            <Link
              to="/settings/security/login-history"
              className="py-3.5 flex items-center justify-between text-slate-700 hover:text-indigo-600 hover:bg-slate-50 px-3 rounded-lg transition"
            >
              <div className="flex items-center gap-3">
                <History className="w-5 h-5 text-slate-400" />
                <div>
                  <div className="text-sm font-semibold">Login History</div>
                  <div className="text-xs text-slate-500">Audit previous authentication attempts, devices, and timestamps</div>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
