import React, { useEffect, useState } from 'react';
import {
  Globe,
  Plus,
  Trash2,
  AlertCircle,
  Loader2,
  CheckCircle2,
  ShieldAlert,
} from 'lucide-react';
import {
  getRedirectUris,
  addRedirectUri,
  deleteRedirectUri,
  RedirectUriDto,
} from '../services/applicationService';
import { ApiClientError } from '../../../services/apiClient';

interface RedirectUrisManagerProps {
  applicationId: string;
  isReadOnly?: boolean;
}

export const RedirectUrisManager: React.FC<RedirectUrisManagerProps> = ({
  applicationId,
  isReadOnly = false,
}) => {
  const [uris, setUris] = useState<RedirectUriDto[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Add URI state
  const [showAddForm, setShowAddForm] = useState<boolean>(false);
  const [newUri, setNewUri] = useState<string>('');
  const [isAdding, setIsAdding] = useState<boolean>(false);
  const [addValidationError, setAddValidationError] = useState<string | null>(null);

  // Delete modal state
  const [uriToDelete, setUriToDelete] = useState<RedirectUriDto | null>(null);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);

  const fetchUris = async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const response = await getRedirectUris(applicationId);
      if (response.data) {
        setUris(response.data.redirectUris);
      }
    } catch (err) {
      if (err instanceof ApiClientError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Failed to load redirect URIs. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchUris();
  }, [applicationId]);

  const validateClientSide = (input: string): string | null => {
    const trimmed = input.trim();
    if (!trimmed) {
      return 'Redirect URI cannot be empty.';
    }

    if (trimmed.includes('*')) {
      return 'Wildcard redirect URIs are not permitted.';
    }

    if (trimmed.includes('#')) {
      return 'Redirect URIs must not contain a fragment identifier (#).';
    }

    try {
      const parsed = new URL(trimmed);
      const protocol = parsed.protocol.toLowerCase();
      if (protocol !== 'https:' && protocol !== 'http:') {
        return "Unsupported scheme. Only 'https:' and local development 'http:' are supported.";
      }

      const host = parsed.hostname.toLowerCase();
      if (protocol === 'http:' && host !== 'localhost' && host !== '127.0.0.1') {
        return 'Insecure HTTP is only permitted for localhost or 127.0.0.1.';
      }

      if (parsed.username || parsed.password) {
        return 'Redirect URIs must not contain credentials.';
      }
    } catch {
      return 'Invalid URI format. Example: https://app.example.com/oauth/callback';
    }

    return null;
  };

  const handleAddUri = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddValidationError(null);
    setErrorMessage(null);
    setSuccessMessage(null);

    const clientError = validateClientSide(newUri);
    if (clientError) {
      setAddValidationError(clientError);
      return;
    }

    setIsAdding(true);
    try {
      const response = await addRedirectUri(applicationId, { uri: newUri.trim() });
      if (response.data) {
        setUris((prev) => [response.data!.redirectUri, ...prev]);
        setNewUri('');
        setShowAddForm(false);
        setSuccessMessage('Redirect URI registered successfully.');
      }
    } catch (err) {
      if (err instanceof ApiClientError) {
        setAddValidationError(err.message);
      } else {
        setAddValidationError('Failed to register redirect URI.');
      }
    } finally {
      setIsAdding(false);
    }
  };

  const handleDelete = async () => {
    if (!uriToDelete) return;
    setIsDeleting(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      await deleteRedirectUri(applicationId, uriToDelete.id);
      setUris((prev) => prev.filter((u) => u.id !== uriToDelete.id));
      setSuccessMessage('Redirect URI removed successfully.');
      setUriToDelete(null);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Failed to remove redirect URI.');
      }
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Guidance */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6 sm:p-8 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
          <div>
            <div className="flex items-center space-x-2">
              <Globe className="w-5 h-5 text-green-600" />
              <h2 className="text-base font-bold text-gray-900">Redirect URIs</h2>
            </div>
            <p className="text-xs text-gray-500 mt-1">
              Authorized endpoints that Alethia can return authentication responses to after OAuth / OIDC login.
            </p>
          </div>

          {!isReadOnly && !showAddForm && (
            <button
              type="button"
              onClick={() => {
                setShowAddForm(true);
                setAddValidationError(null);
              }}
              className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-green-600 hover:bg-green-700 text-white text-xs font-semibold transition-colors shadow-sm self-start sm:self-auto"
            >
              <Plus className="w-4 h-4" />
              <span>Add Redirect URI</span>
            </button>
          )}
        </div>

        {/* Security Guidance Banner */}
        <div className="p-3.5 rounded-xl bg-blue-50/70 border border-blue-200 text-blue-900 text-xs flex items-start space-x-2.5">
          <ShieldAlert className="w-4 h-4 text-blue-600 flex-shrink-0 mt-0.5" />
          <div className="leading-relaxed">
            <strong>Security Notice:</strong> Only add URLs that belong to your application. Alethia uses{' '}
            <strong>exact matching</strong> and will reject any authorization request targeting an unregistered URI.
            Wildcards (<code className="font-mono text-blue-950">*</code>) and fragments (<code className="font-mono text-blue-950">#</code>) are strictly prohibited.
          </div>
        </div>

        {/* Notification Banners */}
        {errorMessage && (
          <div className="mt-4 p-3.5 rounded-xl bg-red-50 border border-red-200 flex items-start space-x-2.5 text-red-700 text-xs">
            <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5 text-red-500" />
            <span className="font-medium">{errorMessage}</span>
          </div>
        )}

        {successMessage && (
          <div className="mt-4 p-3.5 rounded-xl bg-green-50 border border-green-200 flex items-start space-x-2.5 text-green-700 text-xs">
            <CheckCircle2 className="w-4 h-4 flex-shrink-0 mt-0.5 text-green-600" />
            <span className="font-medium">{successMessage}</span>
          </div>
        )}

        {/* Inline Add Form */}
        {showAddForm && (
          <form onSubmit={handleAddUri} className="mt-6 p-4 rounded-xl border border-gray-200 bg-gray-50/70 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-gray-700">
              Register New Redirect URI
            </h3>

            {addValidationError && (
              <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs flex items-start space-x-2">
                <AlertCircle className="w-3.5 h-3.5 flex-shrink-0 mt-0.5 text-red-500" />
                <span>{addValidationError}</span>
              </div>
            )}

            <div>
              <label htmlFor="redirect-uri-input" className="block text-xs font-medium text-gray-700 mb-1">
                Redirect URI (e.g. https://app.example.com/oauth/callback or http://localhost:3000/callback)
              </label>
              <input
                id="redirect-uri-input"
                type="text"
                value={newUri}
                onChange={(e) => setNewUri(e.target.value)}
                placeholder="https://app.example.com/oauth/callback"
                required
                className="w-full px-3 py-2 rounded-lg border border-gray-300 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-green-500 bg-white"
              />
            </div>

            <div className="flex justify-end space-x-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setShowAddForm(false);
                  setNewUri('');
                  setAddValidationError(null);
                }}
                className="px-3 py-1.5 rounded-lg border border-gray-300 text-xs font-medium text-gray-700 hover:bg-white transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isAdding}
                className="px-4 py-1.5 rounded-lg bg-green-600 hover:bg-green-700 text-white text-xs font-semibold transition-colors flex items-center space-x-1.5 disabled:opacity-50"
              >
                {isAdding && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Add URI</span>
              </button>
            </div>
          </form>
        )}
      </div>

      {/* List Table */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-12 space-y-2">
            <Loader2 className="w-6 h-6 text-green-600 animate-spin" />
            <span className="text-xs text-gray-500">Loading redirect URIs...</span>
          </div>
        ) : uris.length === 0 ? (
          <div className="p-8 text-center">
            <Globe className="w-10 h-10 text-gray-300 mx-auto mb-2" />
            <h4 className="text-sm font-bold text-gray-800">No redirect URIs configured</h4>
            <p className="text-xs text-gray-500 mt-1 max-w-sm mx-auto">
              Add at least one redirect URI to enable OAuth 2.0 authorization flows for this application.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50 border-b border-gray-200 text-gray-500 font-semibold uppercase tracking-wider">
                <tr>
                  <th className="px-6 py-3.5">Redirect URI</th>
                  <th className="px-6 py-3.5">Added On</th>
                  {!isReadOnly && <th className="px-6 py-3.5 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {uris.map((uriItem) => (
                  <tr key={uriItem.id} className="hover:bg-gray-50/60 transition-colors">
                    <td className="px-6 py-4 font-mono text-gray-900 select-all">
                      <div className="flex items-center space-x-2">
                        <span>{uriItem.uri}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-gray-500">
                      {new Date(uriItem.createdAt).toLocaleDateString()}
                    </td>
                    {!isReadOnly && (
                      <td className="px-6 py-4 text-right">
                        <button
                          type="button"
                          onClick={() => setUriToDelete(uriItem)}
                          className="text-red-600 hover:text-red-800 p-1 rounded hover:bg-red-50 transition-colors"
                          title="Delete redirect URI"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      {uriToDelete && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-gray-100 animate-in fade-in zoom-in-95 duration-150">
            <h3 className="text-base font-bold text-gray-900 mb-2">Remove redirect URI?</h3>
            <p className="text-xs font-mono bg-gray-50 p-2.5 rounded-lg border border-gray-200 text-gray-800 break-all mb-3 select-all">
              {uriToDelete.uri}
            </p>
            <p className="text-xs text-gray-600 mb-6 leading-relaxed">
              This may prevent users from logging into your application through Alethia if your client requests this callback endpoint.
            </p>
            <div className="flex justify-end space-x-2.5">
              <button
                type="button"
                onClick={() => setUriToDelete(null)}
                className="px-4 py-2 rounded-xl border border-gray-300 text-xs font-medium text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleDelete}
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold transition-colors flex items-center space-x-1.5"
              >
                {isDeleting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Remove</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
