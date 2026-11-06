import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  Building2,
  ArrowLeft,
  Users,
  KeyRound,
  ShieldAlert,
  Settings,
  History,
  Crown,
  AlertCircle,
  Loader2,
  Layers,
  Calendar,
  CheckCircle2,
} from 'lucide-react';
import {
  getOrganization,
  OrganizationDto,
  OrganizationMemberRole,
} from '../services/organizationService';
import { OrganizationAuditLogs } from '../components/OrganizationAuditLogs';
import { ApiClientError } from '../../../services/apiClient';

export const OrganizationDashboardPage: React.FC = () => {
  const { idOrSlug } = useParams<{ idOrSlug: string }>();
  const navigate = useNavigate();

  const [org, setOrg] = useState<OrganizationDto | null>(null);
  const [role, setRole] = useState<OrganizationMemberRole | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isUnauthorized, setIsUnauthorized] = useState<boolean>(false);

  const [activeTab, setActiveTab] = useState<'overview' | 'settings' | 'audit'>('overview');

  useEffect(() => {
    if (!idOrSlug) return;

    const fetchOrg = async () => {
      setIsLoading(true);
      setErrorMessage(null);
      setIsUnauthorized(false);

      try {
        const response = await getOrganization(idOrSlug);
        if (response.data) {
          setOrg(response.data.organization);
          setRole(response.data.role);
        }
      } catch (err) {
        if (err instanceof ApiClientError) {
          if (err.statusCode === 403) {
            setIsUnauthorized(true);
            setErrorMessage('Access Denied: You are not a member of this organization workspace.');
          } else if (err.statusCode === 404) {
            setErrorMessage('Organization not found or has been deactivated.');
          } else {
            setErrorMessage(err.message);
          }
        } else {
          setErrorMessage('Failed to load organization details. Please try again.');
        }
      } finally {
        setIsLoading(false);
      }
    };

    fetchOrg();
  }, [idOrSlug]);

  const navItems: Array<{
    id: string;
    label: string;
    icon: React.ElementType;
    active: boolean;
    disabled: boolean;
    link?: string;
    badge?: string;
  }> = [
    { id: 'overview', label: 'Overview', icon: Layers, active: activeTab === 'overview', disabled: false },
    { id: 'apps', label: 'Applications', icon: KeyRound, active: false, disabled: false, link: `/organizations/${idOrSlug}/applications` },
    { id: 'members', label: 'Members', icon: Users, active: false, disabled: false, link: `/organizations/${idOrSlug}/members` },
    { id: 'audit', label: 'Audit Logs', icon: History, active: activeTab === 'audit', disabled: false },
    { id: 'security', label: 'Security Center', icon: ShieldAlert, active: false, disabled: false, link: '/settings/security' },
    { id: 'settings', label: 'Settings', icon: Settings, active: activeTab === 'settings', disabled: false },
  ];

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Top Organization Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <Link
              to="/organizations"
              className="p-2 rounded-xl text-gray-500 hover:text-gray-900 hover:bg-gray-100 transition-colors"
              title="Back to Organizations"
            >
              <ArrowLeft className="w-5 h-5" />
            </Link>

            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-green-600 rounded-xl flex items-center justify-center text-white shadow-md shadow-green-100">
                <Building2 className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center space-x-2">
                  <h1 className="font-bold text-gray-900 text-base leading-none">
                    {org?.name || 'Organization Workspace'}
                  </h1>
                  {role === 'OWNER' && (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 text-emerald-800">
                      <Crown className="w-2.5 h-2.5 mr-0.5 text-emerald-600" />
                      Owner
                    </span>
                  )}
                </div>
                <p className="text-xs font-mono text-gray-400 mt-0.5">
                  /{org?.slug || idOrSlug}
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <Link
              to="/dashboard"
              className="text-xs font-medium text-gray-600 hover:text-gray-900 bg-gray-50 hover:bg-gray-100 border border-gray-200 px-3 py-1.5 rounded-xl transition-colors"
            >
              My Account
            </Link>
            <Link
              to="/settings/security"
              className="text-xs font-medium text-gray-600 hover:text-gray-900 bg-gray-50 hover:bg-gray-100 border border-gray-200 px-3 py-1.5 rounded-xl transition-colors"
            >
              Security
            </Link>
            <Link
              to="/organizations"
              className="text-xs font-medium text-indigo-600 hover:text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 px-3 py-1.5 rounded-xl transition-colors font-semibold"
            >
              Workspaces
            </Link>
          </div>
        </div>
      </header>

      {/* Main Layout */}
      <div className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col md:flex-row gap-8">
        {/* Sidebar Navigation */}
        <aside className="w-full md:w-60 flex-shrink-0 space-y-1">
          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    if (item.link) {
                      navigate(item.link);
                    } else if (!item.disabled && (item.id === 'overview' || item.id === 'settings' || item.id === 'audit')) {
                      setActiveTab(item.id);
                    }
                  }}
                  disabled={item.disabled}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 text-sm font-medium rounded-xl transition-all ${
                    item.active
                      ? 'bg-green-50 text-green-700 shadow-sm'
                      : item.disabled
                        ? 'text-gray-400 cursor-not-allowed opacity-60'
                        : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                  }`}
                >
                  <div className="flex items-center space-x-2.5">
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </div>
                  {item.badge && (
                    <span className="text-[10px] uppercase font-semibold px-1.5 py-0.5 bg-gray-100 text-gray-500 rounded-md">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Workspace Content */}
        <main className="flex-1 min-w-0">
          {/* Loading */}
          {isLoading && (
            <div className="flex flex-col items-center justify-center py-20 space-y-3">
              <Loader2 className="w-8 h-8 animate-spin text-green-600" />
              <p className="text-sm text-gray-500">Loading workspace context...</p>
            </div>
          )}

          {/* Error / Unauthorized State */}
          {!isLoading && errorMessage && (
            <div className="bg-white border border-red-200 rounded-2xl p-8 text-center max-w-lg mx-auto shadow-sm">
              <div className="w-14 h-14 bg-red-50 text-red-600 rounded-full flex items-center justify-center mx-auto mb-4 border border-red-100">
                <AlertCircle className="w-7 h-7" />
              </div>
              <h2 className="text-lg font-bold text-gray-900">
                {isUnauthorized ? 'Tenant Access Denied' : 'Unable to Access Organization'}
              </h2>
              <p className="text-sm text-gray-600 mt-2 mb-6">{errorMessage}</p>
              <button
                onClick={() => navigate('/organizations')}
                className="inline-flex items-center px-4 py-2 bg-gray-900 hover:bg-black text-white font-medium text-sm rounded-xl transition-colors shadow-sm"
              >
                Return to Your Organizations
              </button>
            </div>
          )}

          {/* Active Workspace View */}
          {!isLoading && !errorMessage && org && (
            <div className="space-y-6">
              {activeTab === 'overview' && (
                <>
                  {/* Overview Hero Card */}
                  <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                      <div>
                        <h2 className="text-xl font-bold text-gray-900">{org.name}</h2>
                        <p className="text-sm text-gray-500 mt-1">
                          {org.description || 'No description configured for this tenant workspace.'}
                        </p>
                      </div>
                      <div className="flex items-center space-x-2 bg-green-50 text-green-700 text-xs font-semibold px-3 py-1.5 rounded-full border border-green-200 w-fit">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Status: {org.status}</span>
                      </div>
                    </div>
                  </div>

                  {/* Details Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Tenant Details */}
                    <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm space-y-4">
                      <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wider pb-2 border-b border-gray-100">
                        Tenant Details
                      </h3>
                      <dl className="space-y-3 text-sm">
                        <div>
                          <dt className="text-xs text-gray-500">Workspace Identifier</dt>
                          <dd className="font-mono text-xs text-gray-800 break-all bg-gray-50 p-2 rounded-lg border border-gray-100 mt-1">
                            {org.id}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-xs text-gray-500">URL Slug</dt>
                          <dd className="font-mono text-xs text-gray-900 font-semibold mt-0.5">
                            {org.slug}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-xs text-gray-500">Established</dt>
                          <dd className="text-xs text-gray-700 flex items-center mt-0.5">
                            <Calendar className="w-3.5 h-3.5 mr-1 text-gray-400" />
                            {new Date(org.createdAt).toLocaleDateString(undefined, {
                              year: 'numeric',
                              month: 'long',
                              day: 'numeric',
                            })}
                          </dd>
                        </div>
                      </dl>
                    </div>

                    {/* Authorization & Role */}
                    <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm space-y-4">
                      <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wider pb-2 border-b border-gray-100">
                        Your Membership
                      </h3>
                      <dl className="space-y-3 text-sm">
                        <div>
                          <dt className="text-xs text-gray-500">Assigned Role</dt>
                          <dd className="mt-1">
                            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              <Crown className="w-3 h-3 mr-1 text-emerald-600" />
                              {role || 'MEMBER'}
                            </span>
                          </dd>
                        </div>
                        <div>
                          <dt className="text-xs text-gray-500">Permissions Scope</dt>
                          <dd className="text-xs text-gray-700 mt-1">
                            {role === 'OWNER'
                              ? 'Full administrative control over tenant resources, applications, and settings.'
                              : 'Member access scoped according to tenant role assignments.'}
                          </dd>
                        </div>
                      </dl>
                    </div>
                  </div>
                </>
              )}

              {activeTab === 'audit' && (
                <OrganizationAuditLogs organizationId={org?.id || idOrSlug || ''} />
              )}

              {activeTab === 'settings' && (
                <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm space-y-4">
                  <h2 className="text-lg font-bold text-gray-900">Organization Settings</h2>
                  <p className="text-sm text-gray-500">
                    Manage workspace name and metadata. Role required: OWNER or ADMIN.
                  </p>
                  <div className="pt-2">
                    <p className="text-xs text-gray-600">
                      Workspace Name:{' '}
                      <span className="font-semibold text-gray-900">{org.name}</span>
                    </p>
                    <p className="text-xs text-gray-600 mt-1">
                      Identifier: <span className="font-mono text-gray-700">{org.id}</span>
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

