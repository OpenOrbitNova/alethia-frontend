import React, { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  History,
  ArrowLeft,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  RefreshCw,
  AppWindow,
  ChevronLeft,
  ChevronRight,
  Smartphone,
  Laptop,
} from 'lucide-react';
import { useAuth } from '../../authentication/context/AuthContext';
import { getLoginHistory, LoginHistoryItem, LoginHistoryPagination } from '../services/loginHistoryService';

export const LoginHistoryPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [history, setHistory] = useState<LoginHistoryItem[]>([]);
  const [pagination, setPagination] = useState<LoginHistoryPagination>({
    page: 1,
    limit: 25,
    total: 0,
    totalPages: 1,
  });
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }
    loadHistory(pagination.page);
  }, [user, navigate, pagination.page]);

  const loadHistory = async (page: number) => {
    try {
      setLoading(true);
      setError(null);
      const res = await getLoginHistory(page, 25);
      setHistory(res.data);
      setPagination(res.pagination);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load login history');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (isoString?: string): string => {
    if (!isoString) return 'Unknown';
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

  const getDeviceLabel = (
    device?: string | { browser?: string; os?: string; type?: string },
    userAgent?: string,
  ): string => {
    if (typeof device === 'string') return device;
    if (device && typeof device === 'object') {
      const parts = [device.browser, device.os].filter(Boolean);
      if (parts.length > 0) return parts.join(' · ');
      if (device.type) return device.type;
    }
    return userAgent || 'Unknown';
  };

  const isMobileDevice = (
    device?: string | { browser?: string; os?: string; type?: string },
  ): boolean => {
    if (typeof device === 'string') {
      const lower = device.toLowerCase();
      return (
        lower.includes('phone') ||
        lower.includes('ios') ||
        lower.includes('android') ||
        lower.includes('mobile')
      );
    }
    if (device && typeof device === 'object') {
      if (device.type === 'mobile') return true;
      const lower = `${device.os || ''} ${device.browser || ''}`.toLowerCase();
      return lower.includes('ios') || lower.includes('android') || lower.includes('phone');
    }
    return false;
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto space-y-6">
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
              <History className="w-8 h-8 text-indigo-600" />
              Login History
            </h1>
            <p className="text-slate-600 text-sm mt-1">
              Review previous authentication events, applications accessed, and security activity.
            </p>
          </div>

          <button
            onClick={() => loadHistory(pagination.page)}
            disabled={loading}
            className="inline-flex items-center px-3.5 py-2 text-sm font-medium rounded-lg text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 shadow-sm transition disabled:opacity-50"
            aria-label="Refresh login history"
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin text-indigo-600' : ''}`} />
            Refresh
          </button>
        </div>

        {/* Error Banner */}
        {error && (
          <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 flex items-start gap-3 shadow-sm">
            <AlertTriangle className="w-5 h-5 flex-shrink-0 mt-0.5 text-rose-600" />
            <div className="flex-1 text-sm font-medium">{error}</div>
            <button
              onClick={() => loadHistory(pagination.page)}
              className="text-sm font-semibold underline hover:no-underline ml-auto"
            >
              Retry
            </button>
          </div>
        )}

        {/* Content Table / Cards */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          {loading ? (
            <div className="p-8 space-y-4" aria-busy="true" aria-label="Loading history">
              {[1, 2, 3, 4, 5].map((n) => (
                <div key={n} className="flex items-center justify-between animate-pulse py-3 border-b border-slate-100 last:border-0">
                  <div className="space-y-2 w-1/3">
                    <div className="h-4 bg-slate-200 rounded w-3/4" />
                    <div className="h-3 bg-slate-100 rounded w-1/2" />
                  </div>
                  <div className="h-4 bg-slate-100 rounded w-1/5" />
                  <div className="h-4 bg-slate-100 rounded w-1/6" />
                </div>
              ))}
            </div>
          ) : history.length === 0 ? (
            <div className="p-12 text-center space-y-3">
              <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                <History className="w-6 h-6" />
              </div>
              <h2 className="text-base font-semibold text-slate-900">No login activity recorded</h2>
              <p className="text-sm text-slate-500 max-w-sm mx-auto">
                Authentication events will appear here once you or your applications authenticate.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm" role="table">
                <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider text-xs font-semibold">
                  <tr>
                    <th scope="col" className="py-3.5 pl-6 pr-3">Date & Time</th>
                    <th scope="col" className="px-3 py-3.5">Method</th>
                    <th scope="col" className="px-3 py-3.5">Application</th>
                    <th scope="col" className="px-3 py-3.5">Device & IP</th>
                    <th scope="col" className="py-3.5 pl-3 pr-6 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {history.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/70 transition">
                      <td className="whitespace-nowrap py-4 pl-6 pr-3 font-medium text-slate-900">
                        {formatDate(item.timestamp || item.createdAt)}
                      </td>
                      <td className="whitespace-nowrap px-3 py-4">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-800">
                          {item.authenticationMethod || (item.type === 'AUTH_SUCCESS' ? 'Successful Authentication' : item.type === 'AUTH_FAILURE' ? 'Failed Authentication' : item.type || 'Password')}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-3 py-4 text-slate-600">
                        {item.application ? (
                          <span className="inline-flex items-center gap-1.5 font-medium text-slate-800">
                            <AppWindow className="w-3.5 h-3.5 text-slate-400" />
                            {item.application.name}
                          </span>
                        ) : (
                          <span className="text-slate-400 font-normal">Alethia Account</span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-3 py-4 text-slate-500 text-xs">
                        <div className="font-medium text-slate-700 text-sm flex items-center gap-1.5">
                          {isMobileDevice(item.device) ? (
                            <Smartphone className="w-3.5 h-3.5 text-slate-400" />
                          ) : (
                            <Laptop className="w-3.5 h-3.5 text-slate-400" />
                          )}
                          {getDeviceLabel(item.device, item.userAgent)}
                        </div>
                        <div className="text-slate-400 mt-0.5">IP: {item.ipAddress || 'Unknown'}</div>
                      </td>
                      <td className="whitespace-nowrap py-4 pl-3 pr-6 text-right">
                        {item.status === 'SUCCESS' ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                            Success
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
                            <XCircle className="w-3.5 h-3.5 text-rose-600" />
                            Failed
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination Controls */}
          {pagination.totalPages > 1 && (
            <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-sm">
              <span className="text-slate-500">
                Page <strong className="text-slate-800">{pagination.page}</strong> of{' '}
                <strong className="text-slate-800">{pagination.totalPages}</strong> ({pagination.total} total)
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setPagination((p) => ({ ...p, page: Math.max(1, p.page - 1) }))}
                  disabled={pagination.page <= 1 || loading}
                  className="inline-flex items-center px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 transition"
                  aria-label="Previous page"
                >
                  <ChevronLeft className="w-4 h-4 mr-1" />
                  Previous
                </button>
                <button
                  onClick={() =>
                    setPagination((p) => ({
                      ...p,
                      page: Math.min(pagination.totalPages, p.page + 1),
                    }))
                  }
                  disabled={pagination.page >= pagination.totalPages || loading}
                  className="inline-flex items-center px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 transition"
                  aria-label="Next page"
                >
                  Next
                  <ChevronRight className="w-4 h-4 ml-1" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
