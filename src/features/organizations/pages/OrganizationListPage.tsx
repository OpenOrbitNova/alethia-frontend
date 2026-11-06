import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Building2,
  Plus,
  ShieldCheck,
  Crown,
  ChevronRight,
  AlertCircle,
  Loader2,
  LogOut,
  Sparkles,
} from 'lucide-react';
import {
  getOrganizations,
  OrganizationListItem,
  OrganizationMemberRole,
} from '../services/organizationService';
import { useAuth } from '../../authentication/context/AuthContext';
import { ApiClientError } from '../../../services/apiClient';

export const OrganizationListPage: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [organizations, setOrganizations] = useState<OrganizationListItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const fetchOrganizations = async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const response = await getOrganizations();
      setOrganizations(response.data?.organizations || []);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Failed to load organizations. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchOrganizations();
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const getRoleBadge = (role: OrganizationMemberRole) => {
    switch (role) {
      case 'OWNER':
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <Crown className="w-3 h-3 mr-1 text-emerald-600" />
            Owner
          </span>
        );
      case 'ADMIN':
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-indigo-50 text-indigo-700 border border-indigo-200">
            Admin
          </span>
        );
      case 'DEVELOPER':
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-blue-50 text-blue-700 border border-blue-200">
            Developer
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-700">
            Member
          </span>
        );
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Top Navigation */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-green-600 rounded-xl flex items-center justify-center text-white shadow-md shadow-green-100">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <span className="font-bold text-gray-900 text-lg">Alethia</span>
              <span className="ml-2 text-xs font-semibold px-2 py-0.5 bg-green-50 text-green-700 rounded-full border border-green-200">
                Multi-Tenant
              </span>
            </div>
          </div>

          <div className="flex items-center space-x-4">
            <div className="text-right hidden sm:block">
              <p className="text-sm font-medium text-gray-900">
                {user?.displayName || user?.email}
              </p>
              <p className="text-xs text-gray-500">{user?.email}</p>
            </div>
            <button
              onClick={handleLogout}
              className="inline-flex items-center px-3 py-1.5 border border-gray-300 text-xs font-medium rounded-xl text-gray-700 bg-white hover:bg-gray-50 transition-colors shadow-sm"
            >
              <LogOut className="w-3.5 h-3.5 mr-1.5 text-gray-500" />
              Sign Out
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Page Title & Actions */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Your Organizations</h1>
            <p className="text-sm text-gray-500 mt-0.5">
              Select an organization workspace to manage applications, credentials, and settings.
            </p>
          </div>
          <div>
            <Link
              to="/organizations/new"
              className="inline-flex items-center px-4 py-2.5 bg-green-600 hover:bg-green-700 text-white font-medium text-sm rounded-xl transition-all shadow-md shadow-green-200"
            >
              <Plus className="w-4 h-4 mr-1.5" />
              Create Organization
            </Link>
          </div>
        </div>

        {/* Error State */}
        {errorMessage && (
          <div className="p-4 bg-red-50 border border-red-200 rounded-2xl text-sm text-red-700 flex items-start justify-between">
            <div className="flex items-start space-x-2">
              <AlertCircle className="w-5 h-5 flex-shrink-0 text-red-500 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
            <button
              onClick={fetchOrganizations}
              className="font-medium text-red-800 underline hover:no-underline ml-4 text-xs"
            >
              Try Again
            </button>
          </div>
        )}

        {/* Loading State */}
        {isLoading && (
          <div className="flex flex-col items-center justify-center py-16 space-y-3">
            <Loader2 className="w-8 h-8 animate-spin text-green-600" />
            <p className="text-sm text-gray-500">Loading organizations...</p>
          </div>
        )}

        {/* Empty State */}
        {!isLoading && !errorMessage && organizations.length === 0 && (
          <div className="bg-white border border-gray-200 rounded-3xl p-12 text-center max-w-lg mx-auto shadow-sm">
            <div className="w-16 h-16 bg-green-50 text-green-600 rounded-2xl flex items-center justify-center mx-auto mb-4 border border-green-100">
              <Building2 className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-bold text-gray-900">No organizations found</h3>
            <p className="text-sm text-gray-500 mt-1 mb-6">
              You don&apos;t belong to any organizations yet. Create your first workspace to start
              building with Alethia.
            </p>
            <Link
              to="/organizations/new"
              className="inline-flex items-center px-5 py-2.5 bg-green-600 hover:bg-green-700 text-white font-medium text-sm rounded-xl transition-all shadow-md shadow-green-200"
            >
              <Sparkles className="w-4 h-4 mr-2" />
              Create Organization
            </Link>
          </div>
        )}

        {/* Organization Cards Grid */}
        {!isLoading && !errorMessage && organizations.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {organizations.map(({ organization: org, role }) => (
              <div
                key={org.id}
                onClick={() => navigate(`/organizations/${org.slug}`)}
                className={`bg-white rounded-2xl p-6 border transition-all cursor-pointer shadow-sm hover:shadow-md flex flex-col justify-between group ${
                  role === 'OWNER'
                    ? 'border-emerald-200/80 hover:border-emerald-400'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between mb-3">
                    <div className="w-11 h-11 bg-gray-50 rounded-xl flex items-center justify-center text-gray-700 group-hover:bg-green-50 group-hover:text-green-600 transition-colors border border-gray-100">
                      <Building2 className="w-5 h-5" />
                    </div>
                    {getRoleBadge(role)}
                  </div>

                  <h3 className="text-base font-bold text-gray-900 group-hover:text-green-700 transition-colors">
                    {org.name}
                  </h3>

                  <p className="text-xs font-mono text-gray-500 mt-0.5 mb-2">/{org.slug}</p>

                  <p className="text-xs text-gray-600 line-clamp-2">
                    {org.description || 'No description provided.'}
                  </p>
                </div>

                <div className="pt-4 mt-4 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500">
                  <span>Status: {org.status}</span>
                  <span className="flex items-center text-green-600 font-semibold group-hover:translate-x-0.5 transition-transform">
                    Enter Workspace
                    <ChevronRight className="w-3.5 h-3.5 ml-1" />
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
};

