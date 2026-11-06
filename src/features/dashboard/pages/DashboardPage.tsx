import React, { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  ShieldCheck,
  LogOut,
  User as UserIcon,
  CheckCircle2,
  Building2,
  KeyRound,
  AlertCircle,
  Unlink,
  Laptop,
} from 'lucide-react';
import { useAuth } from '../../authentication/context/AuthContext';
import {
  getConnectedIdentities,
  unlinkProvider,
  ConnectedIdentitiesData,
} from '../../settings/services/identitiesService';

export const DashboardPage: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [identities, setIdentities] = useState<ConnectedIdentitiesData | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  useEffect(() => {
    loadIdentities();
  }, []);

  const loadIdentities = async () => {
    try {
      const data = await getConnectedIdentities();
      setIdentities(data);
    } catch {
      // Fallback if not yet loaded or offline
      setIdentities({ hasPassword: true, providers: [] });
    }
  };

  const handleDisconnect = async (provider: string) => {
    try {
      setActionError(null);
      setActionSuccess(null);
      if (!confirm(`Are you sure you want to disconnect ${provider}?`)) {
        return;
      }
      await unlinkProvider(provider);
      setActionSuccess(`Successfully disconnected ${provider}`);
      await loadIdentities();
    } catch (err: unknown) {
      const errorMsg =
        err instanceof Error ? err.message : 'Failed to disconnect identity provider';
      setActionError(errorMsg);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const isGoogleConnected = identities?.providers.some((p) => p.provider === 'GOOGLE');
  const isGithubConnected = identities?.providers.some((p) => p.provider === 'GITHUB');
  const googleIdentity = identities?.providers.find((p) => p.provider === 'GOOGLE');
  const githubIdentity = identities?.providers.find((p) => p.provider === 'GITHUB');

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Top Navigation */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-green-600 rounded-xl flex items-center justify-center text-white shadow-md shadow-green-100">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <span className="font-bold text-gray-900 text-lg">Alethia</span>
              <span className="ml-2 text-xs font-semibold px-2 py-0.5 bg-green-50 text-green-700 rounded-full border border-green-200">
                Identity Platform
              </span>
            </div>
          </div>

          <div className="flex items-center space-x-4">
            <div className="text-right hidden sm:block">
              <p className="text-sm font-medium text-gray-900">{user?.displayName || user?.email}</p>
              <p className="text-xs text-gray-500">{user?.email}</p>
            </div>
            <Link
              to="/settings/security"
              className="inline-flex items-center px-3.5 py-2 border border-gray-300 text-sm font-medium rounded-xl text-gray-700 bg-white hover:bg-gray-50 transition-colors shadow-sm"
            >
              <ShieldCheck className="w-4 h-4 mr-2 text-indigo-600" />
              Security
            </Link>
            <Link
              to="/settings/security/sessions"
              className="inline-flex items-center px-3.5 py-2 border border-gray-300 text-sm font-medium rounded-xl text-gray-700 bg-white hover:bg-gray-50 transition-colors shadow-sm"
            >
              <Laptop className="w-4 h-4 mr-2 text-gray-500" />
              Active Sessions
            </Link>
            <Link
              to="/organizations"
              className="inline-flex items-center px-3.5 py-2 border border-green-600 text-sm font-medium rounded-xl text-green-700 bg-green-50 hover:bg-green-100 transition-colors shadow-sm"
            >
              <Building2 className="w-4 h-4 mr-2 text-green-600" />
              Organizations
            </Link>
            <button
              onClick={handleLogout}
              className="inline-flex items-center px-3.5 py-2 border border-gray-300 text-sm font-medium rounded-xl text-gray-700 bg-white hover:bg-gray-50 transition-colors shadow-sm"
            >
              <LogOut className="w-4 h-4 mr-2 text-gray-500" />
              Sign Out
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {actionError && (
          <div className="p-4 bg-red-50 border border-red-200 rounded-xl flex items-center text-red-700 text-sm">
            <AlertCircle className="w-5 h-5 mr-2 flex-shrink-0" />
            <span>{actionError}</span>
          </div>
        )}

        {actionSuccess && (
          <div className="p-4 bg-green-50 border border-green-200 rounded-xl flex items-center text-green-700 text-sm">
            <CheckCircle2 className="w-5 h-5 mr-2 flex-shrink-0" />
            <span>{actionSuccess}</span>
          </div>
        )}

        {/* Welcome Banner */}
        <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center space-x-2">
                <span className="text-xs uppercase font-bold tracking-wider text-green-700 bg-green-50 px-2.5 py-0.5 rounded-full border border-green-200">
                  Global Identity
                </span>
                <span className="text-xs text-gray-400">·</span>
                <span className="text-xs text-gray-500">Not tied to a single tenant</span>
              </div>
              <h1 className="text-2xl font-bold text-gray-900 mt-2">
                Welcome back, {user?.firstName || user?.displayName || user?.email?.split('@')[0]}!
              </h1>
              <p className="text-sm text-gray-500 mt-1">
                You are currently signed in to your central Alethia Identity account.
              </p>
            </div>
            <Link
              to="/settings/security/sessions"
              className="flex items-center space-x-2 bg-green-50 text-green-700 text-xs font-semibold px-3 py-1.5 rounded-full border border-green-200 hover:bg-green-100 transition-colors"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Session Active · View Devices</span>
            </Link>
          </div>
        </div>

        {/* Identity & Session Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Global User Profile Card */}
          <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm space-y-4">
            <div className="flex items-center space-x-3 pb-3 border-b border-gray-100">
              <div className="p-2 bg-blue-50 text-blue-600 rounded-xl">
                <UserIcon className="w-5 h-5" />
              </div>
              <h2 className="text-base font-semibold text-gray-900">User Identity Profile</h2>
            </div>

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <dt className="text-xs font-medium text-gray-500 uppercase tracking-wider">User ID</dt>
                <dd className="mt-1 font-mono text-xs text-gray-800 break-all bg-gray-50 p-2 rounded-lg border border-gray-100">
                  {user?.id || '—'}
                </dd>
              </div>

              <div>
                <dt className="text-xs font-medium text-gray-500 uppercase tracking-wider">Email Address</dt>
                <dd className="mt-1 text-sm font-semibold text-gray-900 break-all">{user?.email || '—'}</dd>
              </div>

              <div>
                <dt className="text-xs font-medium text-gray-500 uppercase tracking-wider">Full Name</dt>
                <dd className="mt-1 text-sm text-gray-700">
                  {user?.firstName || user?.lastName
                    ? `${user.firstName || ''} ${user.lastName || ''}`.trim()
                    : 'Not provided'}
                </dd>
              </div>

              <div>
                <dt className="text-xs font-medium text-gray-500 uppercase tracking-wider">Account Status</dt>
                <dd className="mt-1">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                    {user?.status || 'ACTIVE'}
                  </span>
                </dd>
              </div>
            </dl>
          </div>

          {/* Connected Accounts Card (WILD-021) */}
          <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm space-y-4">
            <div className="flex items-center space-x-3 pb-3 border-b border-gray-100">
              <div className="p-2 bg-amber-50 text-amber-600 rounded-xl">
                <KeyRound className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-gray-900">Connected Accounts</h2>
                <p className="text-xs text-gray-500">Authentication providers linked to your global account</p>
              </div>
            </div>

            <div className="space-y-3">
              {/* Password */}
              <div className="flex items-center justify-between p-3 rounded-xl border border-gray-200 bg-gray-50/50">
                <div className="flex items-center space-x-3">
                  <KeyRound className="w-5 h-5 text-gray-600" />
                  <div>
                    <span className="text-sm font-medium text-gray-900">Password Authentication</span>
                    <p className="text-xs text-gray-500">Standard email and password login</p>
                  </div>
                </div>
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                  Active
                </span>
              </div>

              {/* Google */}
              <div className="flex items-center justify-between p-3 rounded-xl border border-gray-200 bg-gray-50/50">
                <div className="flex items-center space-x-3">
                  <svg className="w-5 h-5" viewBox="0 0 24 24">
                    <path
                      fill="#4285F4"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                    />
                  </svg>
                  <div>
                    <span className="text-sm font-medium text-gray-900">Google Account</span>
                    {isGoogleConnected ? (
                      <p className="text-xs text-gray-500">{googleIdentity?.providerEmail || 'Connected'}</p>
                    ) : (
                      <p className="text-xs text-gray-400">Not connected</p>
                    )}
                  </div>
                </div>

                {isGoogleConnected ? (
                  <button
                    onClick={() => handleDisconnect('GOOGLE')}
                    className="inline-flex items-center text-xs font-medium text-red-600 hover:text-red-700 bg-red-50 hover:bg-red-100 px-2.5 py-1 rounded-lg border border-red-200 transition-colors"
                  >
                    <Unlink className="w-3.5 h-3.5 mr-1" />
                    Disconnect
                  </button>
                ) : (
                  <span className="text-xs text-gray-400 italic">Not connected</span>
                )}
              </div>

              {/* GitHub */}
              <div className="flex items-center justify-between p-3 rounded-xl border border-gray-200 bg-gray-50/50">
                <div className="flex items-center space-x-3">
                  <svg className="w-5 h-5 fill-current text-gray-900" viewBox="0 0 24 24">
                    <path
                      fillRule="evenodd"
                      clipRule="evenodd"
                      d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
                    />
                  </svg>
                  <div>
                    <span className="text-sm font-medium text-gray-900">GitHub Account</span>
                    {isGithubConnected ? (
                      <p className="text-xs text-gray-500">{githubIdentity?.providerEmail || 'Connected'}</p>
                    ) : (
                      <p className="text-xs text-gray-400">Not connected</p>
                    )}
                  </div>
                </div>

                {isGithubConnected ? (
                  <button
                    onClick={() => handleDisconnect('GITHUB')}
                    className="inline-flex items-center text-xs font-medium text-red-600 hover:text-red-700 bg-red-50 hover:bg-red-100 px-2.5 py-1 rounded-lg border border-red-200 transition-colors"
                  >
                    <Unlink className="w-3.5 h-3.5 mr-1" />
                    Disconnect
                  </button>
                ) : (
                  <span className="text-xs text-gray-400 italic">Not connected</span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Tenant Architecture Guide (WILD-019 & WILD-020) */}
        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-2xl p-6 shadow-sm">
          <div className="flex items-start space-x-4">
            <div className="p-3 bg-blue-600 text-white rounded-xl shadow-md">
              <Building2 className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-gray-900">Tenant & Application Isolation</h3>
              <p className="text-sm text-gray-600 mt-1">
                Your Alethia global account can be a member of multiple organizations. Each organization forms an isolated tenant boundary owning its own applications and member access policies.
              </p>
              <div className="mt-4 flex items-center space-x-3">
                <Link
                  to="/organizations"
                  className="inline-flex items-center px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-xl transition-colors shadow-sm"
                >
                  <Building2 className="w-4 h-4 mr-2" />
                  Manage Organizations & Apps
                </Link>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
