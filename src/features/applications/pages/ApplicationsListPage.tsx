import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  KeyRound,
  Plus,
  Copy,
  Check,
  AlertCircle,
  Loader2,
  Search,
  X,
  Settings,
} from 'lucide-react';
import { getApplications, ApplicationDto } from '../services/applicationService';
import { useWorkspace } from '../../organizations/context/WorkspaceContext';
import { ApiClientError } from '../../../services/apiClient';

export const ApplicationsListPage: React.FC = () => {
  const { idOrSlug } = useParams<{ idOrSlug?: string }>();
  const navigate = useNavigate();
  const { currentOrganization } = useWorkspace();

  const activeOrgSlug = idOrSlug || currentOrganization?.slug || currentOrganization?.id || '';

  const [applications, setApplications] = useState<ApplicationDto[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [copiedClientId, setCopiedClientId] = useState<string | null>(null);

  // Fetch applications whenever activeOrgSlug changes
  useEffect(() => {
    if (!activeOrgSlug) {
      setIsLoading(false);
      return;
    }

    let isMounted = true;
    setIsLoading(true);
    setErrorMessage(null);

    const fetchApps = async () => {
      try {
        const response = await getApplications(activeOrgSlug);
        if (isMounted && response.data) {
          setApplications(response.data.applications);
        }
      } catch (err) {
        if (isMounted) {
          if (err instanceof ApiClientError) {
            setErrorMessage(err.message);
          } else {
            setErrorMessage('Failed to fetch applications. Please check your connection and try again.');
          }
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    fetchApps();
    return () => {
      isMounted = false;
    };
  }, [activeOrgSlug]);

  const handleCopyClientId = async (e: React.MouseEvent, clientId: string) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(clientId);
      setCopiedClientId(clientId);
      setTimeout(() => setCopiedClientId(null), 2000);
    } catch {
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

  const filteredApplications = applications.filter((app) => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    return (
      app.name.toLowerCase().includes(q) ||
      app.clientId.toLowerCase().includes(q) ||
      (app.slug && app.slug.toLowerCase().includes(q))
    );
  });

  return (
    <div className="py-8 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-6">
      {/* Header & Search Bar (Alexandria Buckets style) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl lg:text-2xl font-bold text-gray-900 tracking-tight flex items-center space-x-2.5">
            <span>Applications</span>
          </h1>
          <p className="text-xs text-gray-500 mt-1 max-w-2xl leading-relaxed">
            Multi-tenant OAuth2 and OpenID Connect client applications with isolated secrets, redirect URIs, and authentication methods.
          </p>
        </div>

        <div className="flex items-center space-x-3 w-full sm:w-auto">
          {/* Search Input */}
          <div className="relative flex-1 sm:w-64 lg:w-72">
            <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search applications..."
              className="w-full pl-9 pr-8 py-2 bg-white border border-gray-200 rounded-xl text-xs text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 transition shadow-sm"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 p-0.5"
                aria-label="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <Link
            to={activeOrgSlug ? `/organizations/${activeOrgSlug}/applications/new` : '/applications'}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl flex items-center space-x-1.5 transition shrink-0 shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>Create Application</span>
          </Link>
        </div>
      </div>

      {/* Error Message */}
      {errorMessage && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 flex items-start space-x-3 text-red-700">
          <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5 text-red-500" />
          <div className="text-sm font-medium">{errorMessage}</div>
        </div>
      )}

      {/* Main Content Area */}
      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-20 space-y-3">
          <Loader2 className="w-8 h-8 text-emerald-600 animate-spin" />
          <p className="text-sm text-gray-500 font-medium">Loading applications...</p>
        </div>
      ) : applications.length === 0 ? (
        /* Empty State (0 Applications) */
        <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center max-w-lg mx-auto shadow-sm">
          <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-4 border border-emerald-100">
            <KeyRound className="w-7 h-7" />
          </div>
          <h3 className="text-lg font-bold text-gray-900 mb-1">No applications yet</h3>
          <p className="text-sm text-gray-500 mb-6 leading-relaxed">
            Create an application to integrate your web, mobile, or backend clients with Alethia authentication.
          </p>
          <Link
            to={activeOrgSlug ? `/organizations/${activeOrgSlug}/applications/new` : '/applications'}
            className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition-colors shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>Create Application</span>
          </Link>
        </div>
      ) : filteredApplications.length === 0 ? (
        /* Search Empty State */
        <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center max-w-lg mx-auto shadow-sm">
          <KeyRound className="w-12 h-12 text-gray-400 mx-auto mb-3" />
          <h3 className="text-base font-bold text-gray-900">
            No applications matching &ldquo;{searchQuery}&rdquo;
          </h3>
          <p className="text-xs text-gray-500 mt-1 max-w-sm mx-auto leading-relaxed">
            No client applications matched your search query. Try another application name or client ID.
          </p>
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            className="mt-4 inline-flex items-center space-x-1.5 px-3.5 py-1.5 rounded-xl bg-gray-50 hover:bg-gray-100 text-gray-700 border border-gray-200 text-xs font-semibold transition"
          >
            <span>Clear search filter</span>
          </button>
        </div>
      ) : (
        /* Applications Grid (Alexandria format) */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredApplications.map((app) => (
            <div
              key={app.id}
              onClick={() => navigate(`/organizations/${activeOrgSlug}/applications/${app.id}`)}
              className="bg-white rounded-2xl p-5 border border-gray-200 hover:border-gray-300 hover:shadow-md transition flex flex-col justify-between group cursor-pointer"
            >
              <div>
                <div className="flex items-start justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-100 flex items-center justify-center shrink-0">
                      <KeyRound className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-gray-900 font-mono tracking-tight group-hover:text-emerald-700 transition">
                        {app.name}
                      </h3>
                      <span className="text-[11px] text-gray-400 font-sans">
                        {app.createdAt ? new Date(app.createdAt).toLocaleDateString() : 'Active'}
                      </span>
                    </div>
                  </div>

                  <span
                    className={`px-2 py-0.5 text-[10px] font-semibold rounded-full border ${
                      app.status === 'ACTIVE'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-gray-100 text-gray-600 border-gray-200'
                    }`}
                  >
                    {app.status}
                  </span>
                </div>

                {app.description && (
                  <p className="text-xs text-gray-500 mt-3 line-clamp-2 leading-relaxed">
                    {app.description}
                  </p>
                )}

                <div className="mt-4 pt-3 border-t border-gray-100 grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <span className="text-[10px] uppercase text-gray-400 font-semibold block">Client ID</span>
                    <div className="flex items-center space-x-1 mt-0.5">
                      <span className="text-xs font-bold text-gray-800 font-mono truncate max-w-[120px]" title={app.clientId}>
                        {app.clientId}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => handleCopyClientId(e, app.clientId)}
                        className="text-gray-400 hover:text-gray-600 p-0.5 rounded transition"
                        title="Copy Client ID"
                      >
                        {copiedClientId === app.clientId ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div>
                    <span className="text-[10px] uppercase text-gray-400 font-semibold block">Auth Methods</span>
                    <span className="text-xs font-bold text-gray-800 font-mono block mt-0.5">
                      {app.authMethods && app.authMethods.length > 0
                        ? `${app.authMethods.length} methods`
                        : 'OAuth2 / OIDC'}
                    </span>
                  </div>
                </div>

                <div className="mt-3">
                  <span className="text-[10px] uppercase text-gray-400 font-semibold block mb-1">
                    URL Slug
                  </span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-gray-50 text-gray-600 border border-gray-200 inline-block">
                    /{app.slug}
                  </span>
                </div>
              </div>

              <div className="mt-5 pt-3 border-t border-gray-100 flex items-center justify-between">
                <Link
                  to={`/organizations/${activeOrgSlug}/applications/${app.id}`}
                  onClick={(e) => e.stopPropagation()}
                  className="inline-flex items-center space-x-1.5 text-xs font-semibold text-emerald-700 hover:text-emerald-800 transition"
                >
                  <Settings className="w-3.5 h-3.5" />
                  <span>Configure App &rarr;</span>
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
