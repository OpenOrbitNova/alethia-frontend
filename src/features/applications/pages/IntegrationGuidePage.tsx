import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, KeyRound, Plus, Loader2, ChevronDown } from 'lucide-react';
import { useWorkspace } from '../../organizations/context/WorkspaceContext';
import { getApplications, ApplicationDto } from '../services/applicationService';
import { ApplicationIntegrationGuide } from '../components/ApplicationIntegrationGuide';

export const IntegrationGuidePage: React.FC = () => {
  const { currentOrganization, isLoading: isWorkspaceLoading } = useWorkspace();
  const [applications, setApplications] = useState<ApplicationDto[]>([]);
  const [selectedAppId, setSelectedAppId] = useState<string>('');
  const [isLoadingApps, setIsLoadingApps] = useState<boolean>(true);

  useEffect(() => {
    let isMounted = true;
    if (!currentOrganization?.slug) {
      setIsLoadingApps(false);
      return;
    }

    const loadApps = async () => {
      setIsLoadingApps(true);
      try {
        const response = await getApplications(currentOrganization.slug);
        if (isMounted && response.data?.applications) {
          const apps = response.data.applications;
          setApplications(apps);
          if (apps.length > 0 && !selectedAppId) {
            setSelectedAppId(apps[0].id);
          }
        }
      } catch {
        // Fallback
      } finally {
        if (isMounted) setIsLoadingApps(false);
      }
    };

    loadApps();
    return () => {
      isMounted = false;
    };
  }, [currentOrganization?.slug]);

  if (isWorkspaceLoading || isLoadingApps) {
    return (
      <div className="py-8 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-6">
        <div className="flex flex-col items-center justify-center py-20 space-y-3">
          <Loader2 className="w-8 h-8 text-emerald-600 animate-spin" />
          <p className="text-sm text-gray-500 font-medium">Loading developer integration guide...</p>
        </div>
      </div>
    );
  }

  if (!currentOrganization) {
    return (
      <div className="py-8 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-6">
        <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center max-w-md mx-auto shadow-sm">
          <BookOpen className="w-12 h-12 text-gray-400 mx-auto mb-3" />
          <h2 className="text-base font-bold text-gray-900">No Active Organization</h2>
          <p className="text-xs text-gray-500 mt-1">
            Please select an organization workspace from the sidebar to view integration guides.
          </p>
        </div>
      </div>
    );
  }

  if (applications.length === 0) {
    return (
      <div className="py-8 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-6">
        <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center max-w-lg mx-auto shadow-sm">
          <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-4 border border-emerald-100">
            <KeyRound className="w-7 h-7" />
          </div>
          <h3 className="text-lg font-bold text-gray-900 mb-1">No Applications Configured</h3>
          <p className="text-sm text-gray-500 mb-6">
            You need to create at least one application in <span className="font-semibold text-gray-700">{currentOrganization.name}</span> to view OAuth2 & OIDC code samples and endpoint configuration.
          </p>
          <Link
            to={`/organizations/${currentOrganization.slug}/applications/new`}
            className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition-colors shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>Create Application</span>
          </Link>
        </div>
      </div>
    );
  }

  const selectedApp = applications.find((a) => a.id === selectedAppId) || applications[0];

  return (
    <div className="py-8 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-6">
      {/* Header (Alexandria / Applications style) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl lg:text-2xl font-bold text-gray-900 tracking-tight flex items-center space-x-2.5">
            <span>Integration Guide</span>
          </h1>
          <p className="text-xs text-gray-500 mt-1 max-w-2xl leading-relaxed">
            SDK configurations, OAuth2 & OpenID Connect endpoints, and local token decryption guides for your client applications.
          </p>
        </div>

        {/* Application Selector */}
        {applications.length > 1 && (
          <div className="flex items-center space-x-2 bg-white px-3 py-2 rounded-xl border border-gray-200 shadow-sm shrink-0">
            <span className="text-xs text-gray-500 font-medium">Application:</span>
            <div className="relative">
              <select
                aria-label="Select Application for Integration Guide"
                value={selectedApp.id}
                onChange={(e) => setSelectedAppId(e.target.value)}
                className="appearance-none bg-transparent pr-7 py-0.5 text-xs font-bold text-gray-800 focus:outline-none cursor-pointer"
              >
                {applications.map((app) => (
                  <option key={app.id} value={app.id}>
                    {app.name} ({app.clientId})
                  </option>
                ))}
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-gray-400 absolute right-1 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>
        )}
      </div>

      {/* Integration Guide Content */}
      <ApplicationIntegrationGuide applicationId={selectedApp.id} />
    </div>
  );
};

