import React from 'react';
import { History } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { OrganizationAuditLogs } from '../components/OrganizationAuditLogs';

export const AuditLogsPage: React.FC = () => {
  const { currentOrganization, isLoading } = useWorkspace();

  if (isLoading) {
    return (
      <div className="py-8 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-6">
        <div className="flex items-center justify-center py-20 text-sm text-gray-500">
          Loading audit logs context...
        </div>
      </div>
    );
  }

  if (!currentOrganization) {
    return (
      <div className="py-8 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-6">
        <div className="bg-white rounded-2xl border border-gray-200 p-8 text-center max-w-md mx-auto shadow-sm">
          <History className="w-10 h-10 text-gray-400 mx-auto mb-3" />
          <h2 className="text-base font-bold text-gray-900">No Active Organization</h2>
          <p className="text-xs text-gray-500 mt-1">
            Please select or create an organization workspace from the sidebar to view audit logs.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="py-8 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-6">
      {/* Header (Alexandria / Applications style) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl lg:text-2xl font-bold text-gray-900 tracking-tight flex items-center space-x-2.5">
            <span>Audit Logs</span>
          </h1>
          <p className="text-xs text-gray-500 mt-1 max-w-2xl leading-relaxed">
            Immutable security, member, and token activity records for{' '}
            <span className="font-semibold text-gray-800">{currentOrganization.name}</span> (/{currentOrganization.slug}).
          </p>
        </div>
      </div>

      {/* Reusable Audit Logs Manager */}
      <OrganizationAuditLogs organizationId={currentOrganization.id} />
    </div>
  );
};

