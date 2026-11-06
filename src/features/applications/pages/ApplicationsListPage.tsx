import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  KeyRound,
  Plus,
  ArrowLeft,
  Copy,
  Check,
  AlertCircle,
  Loader2,
  ExternalLink,
  Shield,
} from 'lucide-react';
import { getApplications, ApplicationDto } from '../services/applicationService';
import { ApiClientError } from '../../../services/apiClient';

export const ApplicationsListPage: React.FC = () => {
  const { idOrSlug } = useParams<{ idOrSlug: string }>();
  const navigate = useNavigate();

  const [applications, setApplications] = useState<ApplicationDto[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [copiedClientId, setCopiedClientId] = useState<string | null>(null);

  const fetchApps = async () => {
    if (!idOrSlug) return;
    setIsLoading(true);
    setErrorMessage(null);

    try {
      const response = await getApplications(idOrSlug);
      if (response.data) {
        setApplications(response.data.applications);
      }
    } catch (err) {
      if (err instanceof ApiClientError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Failed to load applications. Please check your connection and try again.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchApps();
  }, [idOrSlug]);

  const handleCopyClientId = async (e: React.MouseEvent, clientId: string) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(clientId);
      setCopiedClientId(clientId);
      setTimeout(() => setCopiedClientId(null), 2000);
    } catch {
      // Fallback
      const el = document.createElement('textarea');
      el.value = clientId;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
      setCopiedClientId(clientId);
      setTimeout(() => setCopiedClientId(null), 2000);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col justify-start">
      {/* Top Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <Link
              to={`/organizations/${idOrSlug}`}
              className="p-1.5 rounded-lg text-gray-500 hover:text-gray-900 hover:bg-gray-100 transition-colors"
              title="Back to Workspace"
            >
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div className="flex items-center space-x-2.5">
              <div className="w-9 h-9 rounded-xl bg-green-500/10 flex items-center justify-center text-green-600">
                <KeyRound className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-lg font-bold text-gray-900 leading-tight">Applications</h1>
                <p className="text-xs text-gray-500 font-mono">Workspace: {idOrSlug}</p>
              </div>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            <Link
              to={`/organizations/${idOrSlug}/applications/new`}
              className="flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-green-600 hover:bg-green-700 text-white text-sm font-semibold transition-colors shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span>Create Application</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 flex-1">
        {errorMessage && (
          <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 flex items-start space-x-3 text-red-700">
            <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5 text-red-500" />
            <div className="text-sm font-medium">{errorMessage}</div>
          </div>
        )}

        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-20 space-y-3">
            <Loader2 className="w-8 h-8 text-green-600 animate-spin" />
            <p className="text-sm text-gray-500 font-medium">Loading applications...</p>
          </div>
        ) : applications.length === 0 ? (
          /* Empty State */
          <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center max-w-lg mx-auto shadow-sm">
            <div className="w-14 h-14 rounded-2xl bg-green-50 text-green-600 flex items-center justify-center mx-auto mb-4">
              <KeyRound className="w-7 h-7" />
            </div>
            <h3 className="text-lg font-bold text-gray-900 mb-1">No applications yet</h3>
            <p className="text-sm text-gray-500 mb-6">
              Create an application to integrate your web, mobile, or backend clients with Alethia authentication.
            </p>
            <Link
              to={`/organizations/${idOrSlug}/applications/new`}
              className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-green-600 hover:bg-green-700 text-white text-sm font-semibold transition-colors shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span>Create Application</span>
            </Link>
          </div>
        ) : (
          /* Applications Grid */
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {applications.map((app) => (
              <div
                key={app.id}
                onClick={() => navigate(`/organizations/${idOrSlug}/applications/${app.id}`)}
                className="bg-white rounded-2xl border border-gray-200 p-6 hover:shadow-md hover:border-gray-300 transition-all cursor-pointer flex flex-col justify-between group"
              >
                <div>
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center space-x-2.5">
                      <div className="w-10 h-10 rounded-xl bg-gray-50 group-hover:bg-green-50 text-gray-600 group-hover:text-green-600 flex items-center justify-center transition-colors">
                        <KeyRound className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="text-base font-bold text-gray-900 group-hover:text-green-700 transition-colors">
                          {app.name}
                        </h3>
                        <p className="text-xs font-mono text-gray-400">/{app.slug}</p>
                      </div>
                    </div>

                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${
                        app.status === 'ACTIVE'
                          ? 'bg-green-100 text-green-800'
                          : app.status === 'SUSPENDED'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-gray-100 text-gray-700'
                      }`}
                    >
                      {app.status}
                    </span>
                  </div>

                  {app.description && (
                    <p className="text-xs text-gray-600 line-clamp-2 mb-4 leading-relaxed">
                      {app.description}
                    </p>
                  )}

                  {/* Client ID quick copy */}
                  <div className="bg-gray-50 rounded-xl p-2.5 mb-4 border border-gray-100 flex items-center justify-between">
                    <div className="truncate mr-2">
                      <span className="text-[10px] uppercase font-bold text-gray-400 block tracking-wider">
                        Client ID
                      </span>
                      <code className="text-xs font-mono text-gray-700 truncate block">
                        {app.clientId}
                      </code>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => handleCopyClientId(e, app.clientId)}
                      className="p-1.5 rounded-lg text-gray-500 hover:text-gray-900 hover:bg-white transition-colors"
                      title="Copy Client ID"
                    >
                      {copiedClientId === app.clientId ? (
                        <Check className="w-4 h-4 text-green-600" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="pt-3 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500">
                  <div className="flex items-center space-x-1.5">
                    <Shield className="w-3.5 h-3.5 text-gray-400" />
                    <span>
                      {app.authMethods.length}{' '}
                      {app.authMethods.length === 1 ? 'Method' : 'Methods'}
                    </span>
                  </div>
                  <span className="flex items-center space-x-1 text-green-600 font-medium group-hover:underline">
                    <span>Manage</span>
                    <ExternalLink className="w-3 h-3" />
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
