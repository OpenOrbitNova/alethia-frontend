import React, { useEffect, useState } from 'react';
import {
  History,
  ShieldAlert,
  Search,
  RefreshCw,
  Loader2,
  CheckCircle2,
  XCircle,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { request, ApiResponse } from '../../../services/apiClient';

interface AuditLogItem {
  id: string;
  eventType: string;
  category: string;
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  status: 'SUCCESS' | 'FAILURE';
  actor?: {
    userId?: string;
    email?: string;
  };
  ipAddress?: string;
  userAgent?: string;
  metadata?: Record<string, unknown>;
  timestamp: string;
}

interface AuditLogsResponse {
  data: AuditLogItem[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

interface OrganizationAuditLogsProps {
  organizationId: string;
}

export const OrganizationAuditLogs: React.FC<OrganizationAuditLogsProps> = ({
  organizationId,
}) => {
  const [logs, setLogs] = useState<AuditLogItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<string>('');
  const [severityFilter, setSeverityFilter] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [page, setPage] = useState<number>(1);
  const [totalCount, setTotalCount] = useState<number>(0);

  const fetchAuditLogs = async () => {
    setIsLoading(true);
    setErrorMessage(null);

    try {
      const params = new URLSearchParams();
      if (categoryFilter) params.set('category', categoryFilter);
      if (severityFilter) params.set('severity', severityFilter);
      params.set('page', String(page));
      params.set('limit', '25');

      const res = await request<ApiResponse<AuditLogItem[]> & { pagination: AuditLogsResponse['pagination'] }>(
        `/api/v1/organizations/${organizationId}/audit-logs?${params.toString()}`,
      );

      if (res.data) {
        setLogs(res.data);
        if (res.pagination) {
          setTotalCount(res.pagination.total);
        }
      }
    } catch {
      setErrorMessage('Failed to load organization audit logs.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchAuditLogs();
  }, [organizationId, categoryFilter, severityFilter, page]);

  const filteredLogs = logs.filter((log) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      log.eventType.toLowerCase().includes(q) ||
      log.category.toLowerCase().includes(q) ||
      (log.actor?.email && log.actor.email.toLowerCase().includes(q)) ||
      (log.ipAddress && log.ipAddress.includes(q))
    );
  });

  const getSeverityBadge = (sev: string) => {
    switch (sev) {
      case 'CRITICAL':
        return 'bg-red-100 text-red-800 border-red-200';
      case 'HIGH':
        return 'bg-amber-100 text-amber-800 border-amber-200';
      case 'MEDIUM':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      default:
        return 'bg-gray-100 text-gray-700 border-gray-200';
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-gray-200 p-6 sm:p-8 shadow-sm space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <History className="w-5 h-5 text-indigo-600" />
            <h2 className="text-base font-bold text-gray-900">Workspace Audit Trail</h2>
          </div>
          <p className="text-xs text-gray-500 mt-1">
            Immutable security and access logs recorded across this organization and its applications.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchAuditLogs}
          disabled={isLoading}
          className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl border border-gray-200 hover:bg-gray-50 text-gray-700 text-xs font-medium transition-colors self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Error banner */}
      {errorMessage && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Filter Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search events, actor, IP..."
            className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-xl text-xs text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => {
            setCategoryFilter(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 border border-gray-300 rounded-xl text-xs text-gray-800 focus:outline-none bg-white"
        >
          <option value="">All Categories</option>
          <option value="AUTH">Authentication</option>
          <option value="OAUTH">OAuth & Hosted Login</option>
          <option value="APPLICATION">Applications</option>
          <option value="ORGANIZATION">Organization</option>
          <option value="SECURITY">Security</option>
        </select>

        <select
          value={severityFilter}
          onChange={(e) => {
            setSeverityFilter(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 border border-gray-300 rounded-xl text-xs text-gray-800 focus:outline-none bg-white"
        >
          <option value="">All Severities</option>
          <option value="LOW">Low</option>
          <option value="MEDIUM">Medium</option>
          <option value="HIGH">High</option>
          <option value="CRITICAL">Critical</option>
        </select>
      </div>

      {/* Audit Log Table */}
      {isLoading ? (
        <div className="py-12 flex flex-col items-center justify-center text-gray-400 space-y-2">
          <Loader2 className="w-6 h-6 animate-spin text-indigo-600" />
          <span className="text-xs">Loading audit logs...</span>
        </div>
      ) : filteredLogs.length === 0 ? (
        <div className="py-12 text-center text-gray-500 border border-dashed border-gray-200 rounded-xl space-y-2">
          <ShieldAlert className="w-8 h-8 text-gray-400 mx-auto" />
          <p className="text-sm font-medium text-gray-700">No audit events match your filters</p>
          <p className="text-xs text-gray-400">Security and authentication events will be captured automatically.</p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="border border-gray-200 rounded-xl divide-y divide-gray-100 overflow-hidden">
            {filteredLogs.map((log) => (
              <div
                key={log.id}
                className="p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white hover:bg-gray-50/50 transition-colors text-xs"
              >
                <div className="space-y-1">
                  <div className="flex items-center space-x-2">
                    {log.status === 'SUCCESS' ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                    ) : (
                      <XCircle className="w-4 h-4 text-red-600 flex-shrink-0" />
                    )}
                    <span className="font-semibold text-gray-900 font-mono text-xs">{log.eventType}</span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${getSeverityBadge(
                        log.severity,
                      )}`}
                    >
                      {log.severity}
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] bg-gray-100 text-gray-600 font-medium">
                      {log.category}
                    </span>
                  </div>
                  <div className="text-gray-500 flex flex-wrap items-center gap-x-2">
                    <span>Actor: {log.actor?.email || 'System / Application'}</span>
                    <span>•</span>
                    <span>IP: {log.ipAddress || 'Internal'}</span>
                    {log.metadata && Object.keys(log.metadata).length > 0 && (
                      <>
                        <span>•</span>
                        <span className="font-mono text-gray-400">
                          {JSON.stringify(log.metadata).slice(0, 40)}...
                        </span>
                      </>
                    )}
                  </div>
                </div>

                <div className="text-right text-gray-400 flex sm:flex-col items-center sm:items-end justify-between sm:justify-center flex-shrink-0">
                  <span className="text-gray-600 font-medium">{new Date(log.timestamp).toLocaleDateString()}</span>
                  <span>{new Date(log.timestamp).toLocaleTimeString()}</span>
                </div>
              </div>
            ))}
          </div>

          {/* Pagination controls */}
          <div className="flex items-center justify-between text-xs text-gray-500 pt-2">
            <span>
              Showing Page {page} {totalCount > 0 && `(Total: ${totalCount} events)`}
            </span>
            <div className="flex items-center space-x-2">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
                className="px-2.5 py-1 rounded-lg border border-gray-300 disabled:opacity-40 hover:bg-gray-50 flex items-center space-x-1"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>Previous</span>
              </button>
              <button
                type="button"
                onClick={() => setPage((p) => p + 1)}
                disabled={logs.length < 25}
                className="px-2.5 py-1 rounded-lg border border-gray-300 disabled:opacity-40 hover:bg-gray-50 flex items-center space-x-1"
              >
                <span>Next</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
export default OrganizationAuditLogs;
