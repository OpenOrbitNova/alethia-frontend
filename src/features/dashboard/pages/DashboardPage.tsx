import React from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  ShieldCheck,
  LogOut,
  User as UserIcon,
  Calendar,
  Activity,
  CheckCircle2,
  Building2,
} from 'lucide-react';
import { useAuth } from '../../authentication/context/AuthContext';

export const DashboardPage: React.FC = () => {
  const { user, session, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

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
        {/* Welcome Banner */}
        <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                Welcome back, {user?.firstName || user?.displayName || user?.email?.split('@')[0]}!
              </h1>
              <p className="text-sm text-gray-500 mt-1">
                You are currently signed in to your central Alethia Identity account.
              </p>
            </div>
            <div className="flex items-center space-x-2 bg-green-50 text-green-700 text-xs font-semibold px-3 py-1.5 rounded-full border border-green-200">
              <CheckCircle2 className="w-4 h-4" />
              <span>Session Active</span>
            </div>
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

          {/* Session Details Card */}
          <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm space-y-4">
            <div className="flex items-center space-x-3 pb-3 border-b border-gray-100">
              <div className="p-2 bg-purple-50 text-purple-600 rounded-xl">
                <Activity className="w-5 h-5" />
              </div>
              <h2 className="text-base font-semibold text-gray-900">Current Session Details</h2>
            </div>

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div className="sm:col-span-2">
                <dt className="text-xs font-medium text-gray-500 uppercase tracking-wider">Session ID</dt>
                <dd className="mt-1 font-mono text-xs text-purple-900 break-all bg-purple-50/50 p-2 rounded-lg border border-purple-100">
                  {session?.sessionId || '—'}
                </dd>
              </div>

              <div>
                <dt className="text-xs font-medium text-gray-500 uppercase tracking-wider">Expires At</dt>
                <dd className="mt-1 text-xs text-gray-600 flex items-center">
                  <Calendar className="w-3.5 h-3.5 mr-1 text-gray-400" />
                  {session?.expiresAt ? new Date(session.expiresAt).toLocaleString() : '—'}
                </dd>
              </div>

              <div>
                <dt className="text-xs font-medium text-gray-500 uppercase tracking-wider">Security Transport</dt>
                <dd className="mt-1 text-xs text-gray-600">HttpOnly Secure Cookie</dd>
              </div>
            </dl>
          </div>
        </div>
      </main>
    </div>
  );
};

