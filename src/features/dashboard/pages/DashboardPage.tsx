import React from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  LogOut,
  User as UserIcon,
  CheckCircle2,
  Building2,
  KeyRound,
  Users,
  History,
  Crown,
  Calendar,
  ArrowRight,
} from 'lucide-react';
import { useAuth } from '../../authentication/context/AuthContext';
import { useWorkspace } from '../../organizations/context/WorkspaceContext';

export const DashboardPage: React.FC = () => {
  const { user, logout } = useAuth();
  const { currentOrganization, currentRole } = useWorkspace();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };


  return (
    <div className="py-8 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-6">
      {/* Header (Alexandria / Applications style) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl lg:text-2xl font-bold text-gray-900 tracking-tight flex items-center space-x-2.5">
            <span>Dashboard</span>
          </h1>
          <p className="text-xs text-gray-500 mt-1 max-w-2xl leading-relaxed">
            Overview of your active workspace, tenant isolation, and identity sessions.
          </p>
        </div>
      </div>

      {/* 1. Active Organization Workspace Details Card (Alexandria style) */}
      {currentOrganization && (
        <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-gray-100">
            <div className="flex items-center space-x-3.5">
              <div className="w-12 h-12 bg-emerald-50 text-emerald-700 rounded-2xl flex items-center justify-center border border-emerald-100 shrink-0">
                <Building2 className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center space-x-2">
                  <h1 className="text-xl font-bold text-gray-900 leading-tight">
                    {currentOrganization.name}
                  </h1>
                  {currentRole === 'OWNER' && (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 text-emerald-800">
                      <Crown className="w-2.5 h-2.5 mr-0.5 text-emerald-600" />
                      Owner
                    </span>
                  )}
                  {currentRole && currentRole !== 'OWNER' && (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-gray-100 text-gray-700">
                      {currentRole}
                    </span>
                  )}
                </div>
                <p className="text-xs font-mono text-gray-500 mt-0.5">
                  /{currentOrganization.slug}
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-2 bg-emerald-50 text-emerald-700 text-xs font-semibold px-3 py-1.5 rounded-full border border-emerald-200 w-fit">
              <CheckCircle2 className="w-4 h-4" />
              <span>Status: {currentOrganization.status}</span>
            </div>
          </div>

          <p className="text-sm text-gray-600">
            {currentOrganization.description || 'Primary organization workspace for multi-tenant identity and application isolation.'}
          </p>

          {/* Tenant Details Metadata */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
            <div className="bg-gray-50 p-3.5 rounded-xl border border-gray-100">
              <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider block">
                Workspace ID
              </span>
              <span className="font-mono text-xs text-gray-800 break-all block mt-1">
                {currentOrganization.id}
              </span>
            </div>

            <div className="bg-gray-50 p-3.5 rounded-xl border border-gray-100">
              <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider block">
                Tenant URL Slug
              </span>
              <span className="font-mono text-xs text-emerald-700 font-semibold block mt-1">
                /{currentOrganization.slug}
              </span>
            </div>

            <div className="bg-gray-50 p-3.5 rounded-xl border border-gray-100">
              <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider block">
                Established
              </span>
              <span className="text-xs text-gray-700 flex items-center mt-1">
                <Calendar className="w-3.5 h-3.5 mr-1.5 text-gray-400" />
                {currentOrganization.createdAt
                  ? new Date(currentOrganization.createdAt).toLocaleDateString(undefined, {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                    })
                  : 'Active'}
              </span>
            </div>
          </div>

          {/* Workspace Quick Actions Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
            <Link
              to="/applications"
              className="group p-4 rounded-xl border border-gray-200 hover:border-emerald-300 hover:bg-emerald-50/30 transition flex flex-col justify-between"
            >
              <div>
                <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center mb-2">
                  <KeyRound className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-bold text-gray-900 group-hover:text-emerald-700 transition">
                  Applications
                </h3>
                <p className="text-xs text-gray-500 mt-1">
                  Manage OAuth2/OIDC client apps, credentials, and authentication settings.
                </p>
              </div>
              <div className="mt-3 flex items-center text-xs font-semibold text-emerald-600 group-hover:translate-x-0.5 transition-transform">
                <span>View Applications</span>
                <ArrowRight className="w-3.5 h-3.5 ml-1" />
              </div>
            </Link>

            <Link
              to="/members"
              className="group p-4 rounded-xl border border-gray-200 hover:border-indigo-300 hover:bg-indigo-50/30 transition flex flex-col justify-between"
            >
              <div>
                <div className="w-8 h-8 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center mb-2">
                  <Users className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-bold text-gray-900 group-hover:text-indigo-700 transition">
                  Members & RBAC
                </h3>
                <p className="text-xs text-gray-500 mt-1">
                  Invite teammates, manage roles, and review access privileges.
                </p>
              </div>
              <div className="mt-3 flex items-center text-xs font-semibold text-indigo-600 group-hover:translate-x-0.5 transition-transform">
                <span>Manage Members</span>
                <ArrowRight className="w-3.5 h-3.5 ml-1" />
              </div>
            </Link>

            <Link
              to="/audit-logs"
              className="group p-4 rounded-xl border border-gray-200 hover:border-purple-300 hover:bg-purple-50/30 transition flex flex-col justify-between"
            >
              <div>
                <div className="w-8 h-8 rounded-lg bg-purple-100 text-purple-700 flex items-center justify-center mb-2">
                  <History className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-bold text-gray-900 group-hover:text-purple-700 transition">
                  Audit Logs
                </h3>
                <p className="text-xs text-gray-500 mt-1">
                  Inspect immutable audit records for authentication, tokens, and tenant changes.
                </p>
              </div>
              <div className="mt-3 flex items-center text-xs font-semibold text-purple-600 group-hover:translate-x-0.5 transition-transform">
                <span>View Audit Trail</span>
                <ArrowRight className="w-3.5 h-3.5 ml-1" />
              </div>
            </Link>
          </div>
        </div>
      )}
      {/* 2. Welcome Banner & Global Identity Context */}
      <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <span className="text-xs uppercase font-bold tracking-wider text-green-700 bg-green-50 px-2.5 py-0.5 rounded-full border border-green-200">
                Global Identity
              </span>
              <span className="text-xs text-gray-400">·</span>
              <span className="text-xs text-gray-500">Central Alethia Account</span>
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mt-2">
              Welcome back, {user?.firstName || user?.displayName || user?.email?.split('@')[0]}!
            </h2>
            <p className="text-sm text-gray-500 mt-1">
              You are signed in to your central Alethia Identity account.
            </p>
          </div>
          <div className="flex items-center space-x-3">
            <Link
              to="/settings/security/sessions"
              className="flex items-center space-x-2 bg-green-50 text-green-700 text-xs font-semibold px-3 py-1.5 rounded-full border border-green-200 hover:bg-green-100 transition-colors"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Session Active</span>
            </Link>
            <button
              onClick={handleLogout}
              className="inline-flex items-center px-4 py-2 border border-gray-200 text-sm font-medium rounded-xl text-gray-700 bg-white hover:bg-gray-50 transition-colors shadow-sm"
            >
              <LogOut className="w-4 h-4 mr-2 text-gray-500" />
              Sign Out
            </button>
          </div>
        </div>
      </div>

      {/* 3. User Identity Profile Card */}
      <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm space-y-4">
        <div className="flex items-center space-x-3 pb-3 border-b border-gray-100">
          <div className="p-2 bg-blue-50 text-blue-600 rounded-xl">
            <UserIcon className="w-5 h-5" />
          </div>
          <h2 className="text-base font-semibold text-gray-900">User Identity Profile</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <span className="text-xs font-medium text-gray-500">Email Address</span>
            <p className="text-sm font-medium text-gray-900 mt-0.5">{user?.email}</p>
          </div>
          <div>
            <span className="text-xs font-medium text-gray-500">User Identifier</span>
            <p className="text-sm font-mono text-gray-900 mt-0.5">{user?.id}</p>
          </div>
        </div>
      </div>
    </div>
  );
};
