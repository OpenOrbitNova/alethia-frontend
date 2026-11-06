import React, { useEffect, useState } from 'react';
import {
  Users,
  Search,
  RefreshCw,
  AlertCircle,
  Clock,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Laptop,
} from 'lucide-react';
import {
  getApplicationUsers,
  ApplicationUser,
  ApplicationUsersPagination,
} from '../services/applicationUsersService';
import { ApiClientError } from '../../../services/apiClient';

interface ApplicationUsersManagerProps {
  applicationId: string;
}

export const ApplicationUsersManager: React.FC<ApplicationUsersManagerProps> = ({
  applicationId,
}) => {
  const [users, setUsers] = useState<ApplicationUser[]>([]);
  const [pagination, setPagination] = useState<ApplicationUsersPagination>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');

  const fetchUsers = async (page: number) => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const response = await getApplicationUsers(applicationId, page, 10);
      setUsers(response.data);
      setPagination(response.pagination);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Failed to load application users. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (applicationId) {
      fetchUsers(1);
    }
  }, [applicationId]);

  const formatDate = (isoString?: string): string => {
    if (!isoString) return 'Never';
    try {
      const d = new Date(isoString);
      return d.toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return isoString;
    }
  };

  const filteredUsers = users.filter((u) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      u.displayName?.toLowerCase().includes(q) ||
      u.email?.toLowerCase().includes(q) ||
      u.status?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-gray-200 p-6 sm:p-8 shadow-sm">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-gray-100">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-green-50 flex items-center justify-center text-green-600">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-gray-900">Application Users</h2>
              <p className="text-xs text-gray-500">
                Users who have authenticated with this application under your organization.
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            <button
              type="button"
              onClick={() => fetchUsers(pagination.page)}
              disabled={isLoading}
              className="inline-flex items-center px-3 py-1.5 text-xs font-medium rounded-lg text-gray-700 bg-white border border-gray-300 hover:bg-gray-50 transition disabled:opacity-50"
              aria-label="Refresh users list"
            >
              <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${isLoading ? 'animate-spin text-green-600' : ''}`} />
              Refresh
            </button>
          </div>
        </div>

        {/* Error State */}
        {errorMessage && (
          <div className="mt-6 p-4 rounded-xl bg-red-50 border border-red-200 flex items-start space-x-3 text-red-700">
            <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5 text-red-500" />
            <div className="flex-1">
              <p className="text-sm font-semibold">Error Loading Users</p>
              <p className="text-xs mt-0.5">{errorMessage}</p>
            </div>
            <button
              type="button"
              onClick={() => fetchUsers(pagination.page)}
              className="text-xs font-semibold underline text-red-700 hover:text-red-800"
            >
              Retry
            </button>
          </div>
        )}

        {/* Search Bar */}
        {!errorMessage && (
          <div className="mt-6 flex items-center justify-between gap-4">
            <div className="relative flex-1 max-w-sm">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search by name, email, or status..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-green-500 focus:bg-white transition"
              />
            </div>
            <div className="text-xs text-gray-500 font-medium">
              Total Users: <span className="text-gray-900 font-semibold">{pagination.total}</span>
            </div>
          </div>
        )}

        {/* Loading Skeleton */}
        {isLoading && (
          <div className="mt-6 space-y-3" data-testid="loading-skeleton">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="p-4 rounded-xl border border-gray-100 bg-gray-50/50 animate-pulse flex items-center justify-between"
              >
                <div className="space-y-2">
                  <div className="h-4 w-40 bg-gray-200 rounded" />
                  <div className="h-3 w-56 bg-gray-200 rounded" />
                </div>
                <div className="h-6 w-20 bg-gray-200 rounded-full" />
              </div>
            ))}
          </div>
        )}

        {/* Empty State */}
        {!isLoading && !errorMessage && filteredUsers.length === 0 && (
          <div className="mt-6 text-center py-12 px-4 rounded-xl border border-dashed border-gray-200 bg-gray-50/50">
            <div className="w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center mx-auto text-gray-400 mb-3">
              <Users className="w-6 h-6" />
            </div>
            <h3 className="text-sm font-bold text-gray-900">
              {searchQuery ? 'No matching users found' : 'No users have authenticated yet'}
            </h3>
            <p className="text-xs text-gray-500 mt-1 max-w-sm mx-auto">
              {searchQuery
                ? 'Try adjusting your search criteria.'
                : 'Users will appear here once they complete OAuth authorization or SSO login for this application.'}
            </p>
          </div>
        )}

        {/* Users Table */}
        {!isLoading && !errorMessage && filteredUsers.length > 0 && (
          <div className="mt-6 overflow-hidden border border-gray-200 rounded-xl">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 text-left">
                <thead className="bg-gray-50 text-[11px] font-semibold text-gray-500 uppercase tracking-wider">
                  <tr>
                    <th className="px-5 py-3">User</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Active Sessions</th>
                    <th className="px-4 py-3">First Login</th>
                    <th className="px-4 py-3">Last Login</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-100 text-xs text-gray-700">
                  {filteredUsers.map((u) => {
                    const activeSessions = u.activeSessionCount ?? 0;
                    const isActive = u.status === 'ACTIVE';
                    return (
                      <tr key={u.userId} className="hover:bg-gray-50/75 transition-colors">
                        <td className="px-5 py-3.5 whitespace-nowrap">
                          <div className="flex items-center space-x-3">
                            <div className="w-8 h-8 rounded-full bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-700 font-bold text-xs uppercase flex-shrink-0">
                              {(u.displayName || u.email || 'U').charAt(0)}
                            </div>
                            <div>
                              <div className="font-semibold text-gray-900">
                                {u.displayName || 'Unnamed User'}
                              </div>
                              <div className="text-gray-500 text-[11px]">{u.email}</div>
                            </div>
                          </div>
                        </td>

                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold tracking-wide ${
                              isActive
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : 'bg-gray-100 text-gray-600 border border-gray-200'
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full mr-1.5 ${
                                isActive ? 'bg-emerald-500' : 'bg-gray-400'
                              }`}
                            />
                            {u.status || 'ACTIVE'}
                          </span>
                        </td>

                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <div className="flex items-center space-x-1.5">
                            <Laptop className="w-3.5 h-3.5 text-gray-400" />
                            <span className="font-medium text-gray-900">
                              {activeSessions}
                            </span>
                            <span className="text-[11px] text-gray-500">
                              {activeSessions === 1 ? 'session' : 'sessions'}
                            </span>
                          </div>
                        </td>

                        <td className="px-4 py-3.5 whitespace-nowrap text-gray-500">
                          <div className="flex items-center space-x-1.5">
                            <Calendar className="w-3.5 h-3.5 text-gray-400" />
                            <span>{formatDate(u.firstLoginAt)}</span>
                          </div>
                        </td>

                        <td className="px-4 py-3.5 whitespace-nowrap text-gray-500">
                          <div className="flex items-center space-x-1.5">
                            <Clock className="w-3.5 h-3.5 text-gray-400" />
                            <span>{formatDate(u.lastLoginAt)}</span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination footer */}
            {pagination.totalPages > 1 && (
              <div className="px-5 py-3 bg-gray-50 border-t border-gray-200 flex items-center justify-between text-xs text-gray-600">
                <div>
                  Page <span className="font-semibold text-gray-900">{pagination.page}</span> of{' '}
                  <span className="font-semibold text-gray-900">{pagination.totalPages}</span>
                </div>
                <div className="flex items-center space-x-2">
                  <button
                    type="button"
                    disabled={pagination.page <= 1 || isLoading}
                    onClick={() => fetchUsers(pagination.page - 1)}
                    className="p-1 rounded-lg border border-gray-300 bg-white hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed transition"
                    aria-label="Previous page"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={pagination.page >= pagination.totalPages || isLoading}
                    onClick={() => fetchUsers(pagination.page + 1)}
                    className="p-1 rounded-lg border border-gray-300 bg-white hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed transition"
                    aria-label="Next page"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
