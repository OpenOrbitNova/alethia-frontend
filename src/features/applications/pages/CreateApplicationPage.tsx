import React, { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  KeyRound,
  ShieldAlert,
  Copy,
  Check,
  AlertCircle,
  Loader2,
  CheckCircle2,
  Lock,
} from 'lucide-react';
import {
  createApplication,
  AuthMethod,
  ApplicationCredentials,
  ApplicationDto,
} from '../services/applicationService';
import { ApiClientError } from '../../../services/apiClient';

export const CreateApplicationPage: React.FC = () => {
  const { idOrSlug } = useParams<{ idOrSlug: string }>();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [authMethods, setAuthMethods] = useState<AuthMethod[]>(['PASSWORD']);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // One-time credential modal state (strictly stored in memory only)
  const [createdApp, setCreatedApp] = useState<ApplicationDto | null>(null);
  const [credentials, setCredentials] = useState<ApplicationCredentials | null>(null);
  const [hasAcknowledged, setHasAcknowledged] = useState(false);
  const [copiedClientId, setCopiedClientId] = useState(false);
  const [copiedSecret, setCopiedSecret] = useState(false);

  const toggleAuthMethod = (method: AuthMethod) => {
    setAuthMethods((prev) => {
      if (prev.includes(method)) {
        if (prev.length === 1) {
          return prev; // keep at least one
        }
        return prev.filter((m) => m !== method);
      }
      return [...prev, method];
    });
  };

  const handleCopy = async (text: string, type: 'clientId' | 'secret') => {
    try {
      await navigator.clipboard.writeText(text);
      if (type === 'clientId') {
        setCopiedClientId(true);
        setTimeout(() => setCopiedClientId(false), 2000);
      } else {
        setCopiedSecret(true);
        setTimeout(() => setCopiedSecret(false), 2000);
      }
    } catch {
      // Fallback if clipboard API is not available
      const el = document.createElement('textarea');
      el.value = text;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
      if (type === 'clientId') {
        setCopiedClientId(true);
        setTimeout(() => setCopiedClientId(false), 2000);
      } else {
        setCopiedSecret(true);
        setTimeout(() => setCopiedSecret(false), 2000);
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!idOrSlug) return;

    if (!name.trim() || name.trim().length < 2) {
      setErrorMessage('Application name must be at least 2 characters.');
      return;
    }

    if (authMethods.length === 0) {
      setErrorMessage('Please select at least one authentication method.');
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const response = await createApplication(idOrSlug, {
        name: name.trim(),
        description: description.trim() || undefined,
        authMethods,
      });

      if (response.data) {
        setCreatedApp(response.data.application);
        setCredentials(response.data.credentials);
      }
    } catch (err) {
      if (err instanceof ApiClientError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Failed to create application. Please check your network and try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleModalClose = () => {
    if (!hasAcknowledged) return;
    // Wipe credentials from memory before navigation
    setCredentials(null);
    navigate(`/organizations/${idOrSlug}/applications`);
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col justify-start">
      {/* Header */}
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <Link
              to={`/organizations/${idOrSlug}/applications`}
              className="p-1.5 rounded-lg text-gray-500 hover:text-gray-900 hover:bg-gray-100 transition-colors"
              title="Back to Applications"
            >
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 rounded-lg bg-green-500/10 flex items-center justify-center text-green-600">
                <KeyRound className="w-5 h-5" />
              </div>
              <h1 className="text-lg font-semibold text-gray-900">Create Application</h1>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-2xl w-full mx-auto px-4 sm:px-6 py-8">
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 sm:p-8">
          <div className="mb-6">
            <h2 className="text-xl font-bold text-gray-900">Application Details</h2>
            <p className="text-sm text-gray-500 mt-1">
              Register a client application that will authenticate users through Alethia.
            </p>
          </div>

          {errorMessage && (
            <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 flex items-start space-x-3 text-red-700">
              <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5 text-red-500" />
              <div className="text-sm font-medium">{errorMessage}</div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Name */}
            <div>
              <label htmlFor="app-name" className="block text-sm font-medium text-gray-700 mb-1">
                Application Name <span className="text-red-500">*</span>
              </label>
              <input
                id="app-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Acme Web Portal"
                maxLength={100}
                required
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 text-sm"
              />
              <p className="text-xs text-gray-400 mt-1">Between 2 and 100 characters</p>
            </div>

            {/* Description */}
            <div>
              <label htmlFor="app-desc" className="block text-sm font-medium text-gray-700 mb-1">
                Description <span className="text-gray-400 font-normal">(Optional)</span>
              </label>
              <textarea
                id="app-desc"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe what this application does..."
                maxLength={500}
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 text-sm"
              />
            </div>

            {/* Authentication Methods */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Authentication Methods <span className="text-red-500">*</span>
              </label>
              <div className="space-y-3">
                <label className="flex items-start space-x-3 p-3.5 rounded-xl border border-gray-200 hover:bg-gray-50 cursor-pointer transition-colors">
                  <input
                    type="checkbox"
                    checked={authMethods.includes('PASSWORD')}
                    onChange={() => toggleAuthMethod('PASSWORD')}
                    className="mt-0.5 h-4 w-4 rounded border-gray-300 text-green-600 focus:ring-green-500"
                  />
                  <div>
                    <span className="text-sm font-medium text-gray-900 block">Password Authentication</span>
                    <span className="text-xs text-gray-500">
                      Allow users to authenticate using email and secure Argon2id password.
                    </span>
                  </div>
                </label>

                <label className="flex items-start space-x-3 p-3.5 rounded-xl border border-gray-200 hover:bg-gray-50 cursor-pointer transition-colors">
                  <input
                    type="checkbox"
                    checked={authMethods.includes('GOOGLE')}
                    onChange={() => toggleAuthMethod('GOOGLE')}
                    className="mt-0.5 h-4 w-4 rounded border-gray-300 text-green-600 focus:ring-green-500"
                  />
                  <div>
                    <span className="text-sm font-medium text-gray-900 block">Google OAuth</span>
                    <span className="text-xs text-gray-500">
                      Enable single sign-on with Google Identity Services.
                    </span>
                  </div>
                </label>

                <label className="flex items-start space-x-3 p-3.5 rounded-xl border border-gray-200 hover:bg-gray-50 cursor-pointer transition-colors">
                  <input
                    type="checkbox"
                    checked={authMethods.includes('GITHUB')}
                    onChange={() => toggleAuthMethod('GITHUB')}
                    className="mt-0.5 h-4 w-4 rounded border-gray-300 text-green-600 focus:ring-green-500"
                  />
                  <div>
                    <span className="text-sm font-medium text-gray-900 block">GitHub OAuth</span>
                    <span className="text-xs text-gray-500">
                      Enable developer authentication with GitHub accounts.
                    </span>
                  </div>
                </label>
              </div>
            </div>

            {/* Actions */}
            <div className="pt-4 flex items-center justify-end space-x-3 border-t border-gray-100">
              <Link
                to={`/organizations/${idOrSlug}/applications`}
                className="px-4 py-2.5 rounded-xl border border-gray-300 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
              >
                Cancel
              </Link>
              <button
                type="submit"
                disabled={isSubmitting}
                className="flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-green-600 hover:bg-green-700 text-white text-sm font-medium transition-colors shadow-sm disabled:opacity-50"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Creating...</span>
                  </>
                ) : (
                  <span>Create Application</span>
                )}
              </button>
            </div>
          </form>
        </div>
      </main>

      {/* One-Time Credential Modal */}
      {credentials && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-gray-100 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center space-x-3 text-green-600 mb-4">
              <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-900">Application Created!</h3>
                <p className="text-xs text-gray-500">{createdApp?.name}</p>
              </div>
            </div>

            {/* Security Warning Alert */}
            <div className="mb-6 p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 flex items-start space-x-3">
              <ShieldAlert className="w-5 h-5 flex-shrink-0 mt-0.5 text-amber-600" />
              <div className="text-xs leading-relaxed">
                <span className="font-semibold block text-amber-800 mb-0.5">
                  Save your Client Secret immediately!
                </span>
                This secret is shown <strong>only once</strong> and cannot be recovered later.
                Store it in your environment vault. If lost, you will have to generate a new secret.
              </div>
            </div>

            {/* Client ID */}
            <div className="mb-4">
              <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 mb-1">
                Client ID
              </label>
              <div className="flex items-center space-x-2">
                <input
                  type="text"
                  readOnly
                  value={credentials.clientId}
                  className="flex-1 font-mono text-xs bg-gray-50 border border-gray-300 rounded-lg px-3 py-2 text-gray-800 select-all"
                />
                <button
                  type="button"
                  onClick={() => handleCopy(credentials.clientId, 'clientId')}
                  className="px-3 py-2 border border-gray-300 hover:bg-gray-50 text-gray-700 rounded-lg text-xs font-medium flex items-center space-x-1 transition-colors"
                  title="Copy Client ID"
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

            {/* Client Secret */}
            <div className="mb-6">
              <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 mb-1 flex items-center space-x-1">
                <Lock className="w-3.5 h-3.5 text-amber-600" />
                <span>Client Secret (One-Time Display)</span>
              </label>
              <div className="flex items-center space-x-2">
                <input
                  type="text"
                  readOnly
                  value={credentials.clientSecret}
                  className="flex-1 font-mono text-xs bg-amber-50/50 border border-amber-300 rounded-lg px-3 py-2 text-amber-950 font-semibold select-all"
                />
                <button
                  type="button"
                  onClick={() => handleCopy(credentials.clientSecret, 'secret')}
                  className="px-3 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-medium flex items-center space-x-1 transition-colors shadow-sm"
                  title="Copy Client Secret"
                >
                  {copiedSecret ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy Secret</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Explicit User Acknowledgment Checkbox */}
            <div className="pt-2 pb-4 border-t border-gray-100">
              <label className="flex items-start space-x-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={hasAcknowledged}
                  onChange={(e) => setHasAcknowledged(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-gray-300 text-green-600 focus:ring-green-500"
                />
                <span className="text-xs text-gray-700 leading-normal select-none">
                  I have securely copied and saved this Client Secret. I understand it will never be shown again.
                </span>
              </label>
            </div>

            {/* Modal Actions */}
            <div className="flex justify-end">
              <button
                type="button"
                disabled={!hasAcknowledged}
                onClick={handleModalClose}
                className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-green-600 hover:bg-green-700 text-white text-sm font-semibold transition-colors disabled:opacity-40 disabled:cursor-not-allowed shadow-sm"
              >
                Continue to Dashboard
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

