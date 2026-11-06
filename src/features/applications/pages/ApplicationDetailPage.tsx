import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  KeyRound,
  ArrowLeft,
  Copy,
  Check,
  AlertCircle,
  Loader2,
  Shield,
  Layers,
  Lock,
  Globe,
  Radio,
  Users,
  Clock,
  Settings,
  Trash2,
  CheckCircle2,
  Info,
} from 'lucide-react';
import {
  getApplication,
  updateApplication,
  deleteApplication,
  ApplicationDto,
  AuthMethod,
} from '../services/applicationService';
import { RedirectUrisManager } from '../components/RedirectUrisManager';
import { AllowedOriginsManager } from '../components/AllowedOriginsManager';
import { ApiClientError } from '../../../services/apiClient';

export const ApplicationDetailPage: React.FC = () => {
  const { idOrSlug, applicationId } = useParams<{ idOrSlug: string; applicationId: string }>();
  const navigate = useNavigate();

  const [application, setApplication] = useState<ApplicationDto | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [copiedClientId, setCopiedClientId] = useState(false);

  // Tab state
  const [activeTab, setActiveTab] = useState<
    | 'overview'
    | 'credentials'
    | 'authentication'
    | 'redirects'
    | 'origins'
    | 'users'
    | 'sessions'
    | 'settings'
  >('overview');

  // Edit settings form
  const [editName, setEditName] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editAuthMethods, setEditAuthMethods] = useState<AuthMethod[]>(['PASSWORD']);
  const [isUpdating, setIsUpdating] = useState(false);

  // Delete modal
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchApp = async () => {
    if (!applicationId) return;
    setIsLoading(true);
    setErrorMessage(null);

    try {
      const response = await getApplication(applicationId);
      if (response.data) {
        const app = response.data.application;
        setApplication(app);
        setEditName(app.name);
        setEditDescription(app.description || '');
        setEditAuthMethods(app.authMethods);
      }
    } catch (err) {
      if (err instanceof ApiClientError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Failed to load application details.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchApp();
  }, [applicationId]);

  const handleCopy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedClientId(true);
      setTimeout(() => setCopiedClientId(false), 2000);
    } catch {
      const el = document.createElement('textarea');
      el.value = text;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
      setCopiedClientId(true);
      setTimeout(() => setCopiedClientId(false), 2000);
    }
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!applicationId) return;

    if (!editName.trim() || editName.trim().length < 2) {
      setErrorMessage('Application name must be at least 2 characters.');
      return;
    }

    if (editAuthMethods.length === 0) {
      setErrorMessage('At least one authentication method must be enabled.');
      return;
    }

    setIsUpdating(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      const response = await updateApplication(applicationId, {
        name: editName.trim(),
        description: editDescription.trim() || undefined,
        authMethods: editAuthMethods,
      });

      if (response.data) {
        setApplication(response.data.application);
        setSuccessMessage('Application configuration updated successfully.');
      }
    } catch (err) {
      if (err instanceof ApiClientError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Failed to update application.');
      }
    } finally {
      setIsUpdating(false);
    }
  };

  const handleDelete = async () => {
    if (!applicationId || !idOrSlug) return;
    setIsDeleting(true);
    setErrorMessage(null);

    try {
      await deleteApplication(applicationId);
      navigate(`/organizations/${idOrSlug}/applications`);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Failed to deactivate application.');
      }
      setShowDeleteModal(false);
    } finally {
      setIsDeleting(false);
    }
  };

  const toggleAuthMethod = (method: AuthMethod) => {
    setEditAuthMethods((prev) => {
      if (prev.includes(method)) {
        if (prev.length === 1) return prev;
        return prev.filter((m) => m !== method);
      }
      return [...prev, method];
    });
  };

  const tabs = [
    { id: 'overview', label: 'Overview', icon: Layers, active: activeTab === 'overview', disabled: false },
    { id: 'credentials', label: 'Credentials', icon: Lock, active: activeTab === 'credentials', disabled: false },
    { id: 'authentication', label: 'Authentication', icon: Shield, active: activeTab === 'authentication', disabled: false },
    { id: 'redirects', label: 'Redirect URIs', icon: Globe, active: activeTab === 'redirects', disabled: false },
    { id: 'origins', label: 'Allowed Origins', icon: Radio, active: activeTab === 'origins', disabled: false },
    { id: 'users', label: 'Users', icon: Users, active: false, disabled: true, badge: 'Soon' },
    { id: 'sessions', label: 'Sessions', icon: Clock, active: false, disabled: true, badge: 'Soon' },
    { id: 'settings', label: 'Settings', icon: Settings, active: activeTab === 'settings', disabled: false },
  ];

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col justify-start">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <Link
              to={`/organizations/${idOrSlug}/applications`}
              className="p-1.5 rounded-lg text-gray-500 hover:text-gray-900 hover:bg-gray-100 transition-colors"
              title="Back to Applications"
            >
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div className="flex items-center space-x-3">
              <div className="w-9 h-9 rounded-xl bg-green-500/10 flex items-center justify-center text-green-600">
                <KeyRound className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center space-x-2">
                  <h1 className="text-lg font-bold text-gray-900 leading-tight">
                    {application?.name || 'Application Details'}
                  </h1>
                  {application && (
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${
                        application.status === 'ACTIVE'
                          ? 'bg-green-100 text-green-800'
                          : 'bg-gray-100 text-gray-700'
                      }`}
                    >
                      {application.status}
                    </span>
                  )}
                </div>
                <p className="text-xs font-mono text-gray-400">/{application?.slug}</p>
              </div>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            {application?.status !== 'DEACTIVATED' && (
              <button
                type="button"
                onClick={() => setShowDeleteModal(true)}
                className="text-xs font-medium text-red-600 hover:text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 px-3 py-1.5 rounded-xl transition-colors flex items-center space-x-1"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Deactivate</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Container */}
      <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col md:flex-row gap-8 flex-1">
        {/* Navigation Sidebar */}
        <aside className="w-full md:w-56 flex-shrink-0">
          <nav className="space-y-1">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  disabled={tab.disabled}
                  onClick={() => {
                    if (!tab.disabled) {
                      setActiveTab(tab.id as typeof activeTab);
                      setSuccessMessage(null);
                      setErrorMessage(null);
                    }
                  }}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 text-sm font-medium rounded-xl transition-all ${
                    tab.active
                      ? 'bg-green-50 text-green-700 shadow-sm'
                      : tab.disabled
                        ? 'text-gray-400 cursor-not-allowed opacity-60'
                        : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                  }`}
                >
                  <div className="flex items-center space-x-2.5">
                    <Icon className="w-4 h-4" />
                    <span>{tab.label}</span>
                  </div>
                  {tab.badge && (
                    <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded bg-gray-100 text-gray-500">
                      {tab.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Tab Content Area */}
        <main className="flex-1 min-w-0">
          {errorMessage && (
            <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 flex items-start space-x-3 text-red-700">
              <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5 text-red-500" />
              <div className="text-sm font-medium">{errorMessage}</div>
            </div>
          )}

          {successMessage && (
            <div className="mb-6 p-4 rounded-xl bg-green-50 border border-green-200 flex items-start space-x-3 text-green-700">
              <CheckCircle2 className="w-5 h-5 flex-shrink-0 mt-0.5 text-green-600" />
              <div className="text-sm font-medium">{successMessage}</div>
            </div>
          )}

          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-20 space-y-3 bg-white rounded-2xl border border-gray-200">
              <Loader2 className="w-8 h-8 text-green-600 animate-spin" />
              <p className="text-sm text-gray-500 font-medium">Loading application...</p>
            </div>
          ) : application ? (
            <>
              {/* Overview Tab */}
              {activeTab === 'overview' && (
                <div className="space-y-6">
                  {/* Metadata Card */}
                  <div className="bg-white rounded-2xl border border-gray-200 p-6 sm:p-8 shadow-sm">
                    <h2 className="text-base font-bold text-gray-900 mb-4">Application Information</h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                      <div>
                        <span className="text-xs font-semibold uppercase tracking-wider text-gray-400 block mb-1">
                          Client ID
                        </span>
                        <div className="flex items-center space-x-2">
                          <code className="text-xs font-mono bg-gray-50 px-2.5 py-1.5 rounded-lg border border-gray-200 text-gray-800">
                            {application.clientId}
                          </code>
                          <button
                            type="button"
                            onClick={() => handleCopy(application.clientId)}
                            className="p-1.5 rounded-lg text-gray-500 hover:text-gray-900 hover:bg-gray-100 transition-colors"
                            title="Copy Client ID"
                          >
                            {copiedClientId ? (
                              <Check className="w-4 h-4 text-green-600" />
                            ) : (
                              <Copy className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                      </div>

                      <div>
                        <span className="text-xs font-semibold uppercase tracking-wider text-gray-400 block mb-1">
                          Application Slug
                        </span>
                        <code className="text-xs font-mono text-gray-800">
                          {application.slug}
                        </code>
                      </div>

                      <div>
                        <span className="text-xs font-semibold uppercase tracking-wider text-gray-400 block mb-1">
                          Created At
                        </span>
                        <p className="text-sm text-gray-700">
                          {new Date(application.createdAt).toLocaleString()}
                        </p>
                      </div>

                      <div>
                        <span className="text-xs font-semibold uppercase tracking-wider text-gray-400 block mb-1">
                          Status
                        </span>
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-green-100 text-green-800">
                          {application.status}
                        </span>
                      </div>
                    </div>

                    {application.description && (
                      <div className="mt-6 pt-6 border-t border-gray-100">
                        <span className="text-xs font-semibold uppercase tracking-wider text-gray-400 block mb-1">
                          Description
                        </span>
                        <p className="text-sm text-gray-700 leading-relaxed">
                          {application.description}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Enabled Authentication Methods */}
                  <div className="bg-white rounded-2xl border border-gray-200 p-6 sm:p-8 shadow-sm">
                    <h2 className="text-base font-bold text-gray-900 mb-4">Enabled Authentication Methods</h2>
                    <div className="flex flex-wrap gap-3">
                      {application.authMethods.map((method) => (
                        <div
                          key={method}
                          className="flex items-center space-x-2 px-3.5 py-2 rounded-xl bg-gray-50 border border-gray-200 text-sm font-medium text-gray-800"
                        >
                          <Shield className="w-4 h-4 text-green-600" />
                          <span>
                            {method === 'PASSWORD'
                              ? 'Password (Argon2id)'
                              : method === 'GOOGLE'
                                ? 'Google OAuth'
                                : 'GitHub OAuth'}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Credentials Tab */}
              {activeTab === 'credentials' && (
                <div className="bg-white rounded-2xl border border-gray-200 p-6 sm:p-8 shadow-sm space-y-6">
                  <div>
                    <h2 className="text-base font-bold text-gray-900">OAuth / API Credentials</h2>
                    <p className="text-sm text-gray-500 mt-1">
                      Manage client identification and secret authorization for this application.
                    </p>
                  </div>

                  {/* Client ID */}
                  <div className="bg-gray-50 rounded-xl p-4 border border-gray-200">
                    <label className="text-xs font-semibold uppercase tracking-wider text-gray-500 block mb-1">
                      Client ID (Public)
                    </label>
                    <div className="flex items-center justify-between">
                      <code className="text-sm font-mono text-gray-800 select-all">
                        {application.clientId}
                      </code>
                      <button
                        type="button"
                        onClick={() => handleCopy(application.clientId)}
                        className="flex items-center space-x-1 px-3 py-1.5 rounded-lg border border-gray-300 hover:bg-white text-xs font-medium text-gray-700 transition-colors"
                      >
                        {copiedClientId ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-green-600" />
                            <span className="text-green-600">Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Client Secret Notice */}
                  <div className="bg-amber-50/70 rounded-xl p-4 border border-amber-200 flex items-start space-x-3">
                    <Info className="w-5 h-5 flex-shrink-0 text-amber-600 mt-0.5" />
                    <div className="text-xs text-amber-900 leading-relaxed">
                      <span className="font-semibold block text-amber-950 mb-0.5">
                        Client Secret is Confidential
                      </span>
                      Your Client Secret was presented only once during application creation and is
                      cryptographically hashed using Argon2id in our database. Alethia does not store
                      or display plaintext secrets. Secret rotation capabilities will be available in
                      subsequent epics.
                    </div>
                  </div>
                </div>
              )}

              {/* Authentication Tab */}
              {activeTab === 'authentication' && (
                <div className="bg-white rounded-2xl border border-gray-200 p-6 sm:p-8 shadow-sm space-y-6">
                  <div>
                    <h2 className="text-base font-bold text-gray-900">Authentication Policy</h2>
                    <p className="text-sm text-gray-500 mt-1">
                      Allowed identity providers and credentials for users of this application.
                    </p>
                  </div>

                  <div className="space-y-3">
                    {['PASSWORD', 'GOOGLE', 'GITHUB'].map((method) => {
                      const isEnabled = application.authMethods.includes(method as AuthMethod);
                      return (
                        <div
                          key={method}
                          className="flex items-center justify-between p-4 rounded-xl border border-gray-200 bg-gray-50"
                        >
                          <div>
                            <span className="text-sm font-semibold text-gray-900 block">
                              {method === 'PASSWORD'
                                ? 'Email & Password'
                                : method === 'GOOGLE'
                                  ? 'Google Sign-In'
                                  : 'GitHub Sign-In'}
                            </span>
                            <span className="text-xs text-gray-500">
                              {method === 'PASSWORD'
                                ? 'Standard credentials with Argon2id hashing'
                                : `OAuth 2.0 federation via ${method}`}
                            </span>
                          </div>
                          <span
                            className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                              isEnabled
                                ? 'bg-green-100 text-green-800'
                                : 'bg-gray-200 text-gray-500'
                            }`}
                          >
                            {isEnabled ? 'Enabled' : 'Disabled'}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Redirect URIs Tab (ALE-FE-009) */}
              {activeTab === 'redirects' && (
                <RedirectUrisManager applicationId={application.id} />
              )}

              {/* Allowed Origins Tab (ALE-FE-010) */}
              {activeTab === 'origins' && (
                <AllowedOriginsManager applicationId={application.id} />
              )}

              {/* Settings Tab */}
              {activeTab === 'settings' && (
                <div className="space-y-6">
                  <div className="bg-white rounded-2xl border border-gray-200 p-6 sm:p-8 shadow-sm">
                    <h2 className="text-base font-bold text-gray-900 mb-1">Application Settings</h2>
                    <p className="text-sm text-gray-500 mb-6">
                      Modify mutable metadata and enabled authentication methods.
                    </p>

                    <form onSubmit={handleUpdate} className="space-y-6">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Application Name <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          maxLength={100}
                          required
                          className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-green-500 text-sm"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Description
                        </label>
                        <textarea
                          rows={3}
                          value={editDescription}
                          onChange={(e) => setEditDescription(e.target.value)}
                          maxLength={500}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-green-500 text-sm"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Authentication Methods
                        </label>
                        <div className="space-y-2">
                          {(['PASSWORD', 'GOOGLE', 'GITHUB'] as AuthMethod[]).map((m) => (
                            <label key={m} className="flex items-center space-x-3 p-3 rounded-xl border border-gray-200 hover:bg-gray-50 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={editAuthMethods.includes(m)}
                                onChange={() => toggleAuthMethod(m)}
                                className="h-4 w-4 rounded border-gray-300 text-green-600 focus:ring-green-500"
                              />
                              <span className="text-sm font-medium text-gray-800">
                                {m === 'PASSWORD' ? 'Password' : m === 'GOOGLE' ? 'Google' : 'GitHub'}
                              </span>
                            </label>
                          ))}
                        </div>
                      </div>

                      <div className="flex justify-end pt-4 border-t border-gray-100">
                        <button
                          type="submit"
                          disabled={isUpdating}
                          className="px-5 py-2.5 rounded-xl bg-green-600 hover:bg-green-700 text-white text-sm font-semibold transition-colors disabled:opacity-50 flex items-center space-x-2"
                        >
                          {isUpdating && <Loader2 className="w-4 h-4 animate-spin" />}
                          <span>Save Changes</span>
                        </button>
                      </div>
                    </form>
                  </div>

                  {/* Danger Zone */}
                  <div className="bg-red-50/50 rounded-2xl border border-red-200 p-6 sm:p-8">
                    <h3 className="text-base font-bold text-red-900 mb-1">Danger Zone</h3>
                    <p className="text-xs text-red-700 mb-4 leading-relaxed">
                      Deactivating this application will immediately revoke its ability to authenticate
                      users and terminate client integration.
                    </p>
                    <button
                      type="button"
                      onClick={() => setShowDeleteModal(true)}
                      className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold transition-colors"
                    >
                      Deactivate Application
                    </button>
                  </div>
                </div>
              )}
            </>
          ) : null}
        </main>
      </div>

      {/* Deactivate Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-gray-100">
            <h3 className="text-lg font-bold text-gray-900 mb-2">Deactivate Application?</h3>
            <p className="text-sm text-gray-600 mb-6">
              Are you sure you want to deactivate <strong>{application?.name}</strong>? Clients using
              this Client ID will no longer be authorized to authenticate.
            </p>
            <div className="flex justify-end space-x-3">
              <button
                type="button"
                onClick={() => setShowDeleteModal(false)}
                className="px-4 py-2 rounded-xl border border-gray-300 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleDelete}
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-semibold transition-colors flex items-center space-x-2"
              >
                {isDeleting && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Deactivate</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

