import React, { useEffect, useState } from 'react';
import {
  Radio,
  Plus,
  Trash2,
  AlertCircle,
  Loader2,
  CheckCircle2,
  ShieldAlert,
} from 'lucide-react';
import {
  getAllowedOrigins,
  addAllowedOrigin,
  deleteAllowedOrigin,
  AllowedOriginDto,
} from '../services/applicationService';
import { ApiClientError } from '../../../services/apiClient';

interface AllowedOriginsManagerProps {
  applicationId: string;
  isReadOnly?: boolean;
}

export const AllowedOriginsManager: React.FC<AllowedOriginsManagerProps> = ({
  applicationId,
  isReadOnly = false,
}) => {
  const [origins, setOrigins] = useState<AllowedOriginDto[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Add origin form state
  const [showAddForm, setShowAddForm] = useState<boolean>(false);
  const [newOrigin, setNewOrigin] = useState<string>('');
  const [isAdding, setIsAdding] = useState<boolean>(false);
  const [addValidationError, setAddValidationError] = useState<string | null>(null);

  // Delete modal state
  const [originToDelete, setOriginToDelete] = useState<AllowedOriginDto | null>(null);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);

  const fetchOrigins = async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const response = await getAllowedOrigins(applicationId);
      if (response.data) {
        setOrigins(response.data.allowedOrigins);
      }
    } catch (err) {
      if (err instanceof ApiClientError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Failed to load allowed origins. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchOrigins();
  }, [applicationId]);

  const validateClientSide = (input: string): string | null => {
    const trimmed = input.trim();
    if (!trimmed) {
      return 'Allowed origin cannot be empty.';
    }

    if (trimmed.includes('*')) {
      return 'Wildcard origins are not permitted.';
    }

    if (trimmed.includes('#')) {
      return 'Allowed origins must not contain fragments (#).';
    }

    if (trimmed.includes('?')) {
      return 'Allowed origins must not contain query parameters (?).';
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

      if (parsed.pathname && parsed.pathname !== '/') {
        return 'Allowed origin must not contain a path (e.g. use https://app.example.com instead of https://app.example.com/login).';
      }

      if (parsed.username || parsed.password) {
        return 'Allowed origins must not contain credentials.';
      }
    } catch {
      return 'Invalid origin format. Example: https://app.example.com or http://localhost:3000';
    }

    return null;
  };

  const handleAddOrigin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddValidationError(null);
    setErrorMessage(null);
    setSuccessMessage(null);

    const clientError = validateClientSide(newOrigin);
    if (clientError) {
      setAddValidationError(clientError);
      return;
    }

    setIsAdding(true);
    try {
      const response = await addAllowedOrigin(applicationId, { origin: newOrigin.trim() });
      if (response.data) {
        setOrigins((prev) => [response.data!.allowedOrigin, ...prev]);
        setNewOrigin('');
        setShowAddForm(false);
        setSuccessMessage('Allowed origin registered successfully.');
      }
    } catch (err) {
      if (err instanceof ApiClientError) {
        setAddValidationError(err.message);
      } else {
        setAddValidationError('Failed to register allowed origin.');
      }
    } finally {
      setIsAdding(false);
    }
  };

  const handleDelete = async () => {
    if (!originToDelete) return;
    setIsDeleting(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      await deleteAllowedOrigin(applicationId, originToDelete.id);
      setOrigins((prev) => prev.filter((o) => o.id !== originToDelete.id));
      setSuccessMessage('Allowed origin removed successfully.');
      setOriginToDelete(null);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Failed to remove allowed origin.');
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
              <Radio className="w-5 h-5 text-green-600" />
              <h2 className="text-base font-bold text-gray-900">Allowed Origins</h2>
            </div>
            <p className="text-xs text-gray-500 mt-1">
              Trusted browser origins permitted to initiate client-side interactions and CORS requests with Alethia.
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
              <span>Add Origin</span>
            </button>
          )}
        </div>

        {/* Security Guidance Banner */}
        <div className="p-3.5 rounded-xl bg-blue-50/70 border border-blue-200 text-blue-900 text-xs flex items-start space-x-2.5">
          <ShieldAlert className="w-4 h-4 text-blue-600 flex-shrink-0 mt-0.5" />
          <div className="leading-relaxed">
            <strong>Origin Format:</strong> An origin consists strictly of <code className="font-mono">scheme + host + (optional port)</code>.
            Paths, query strings, and fragments are rejected. Examples: <code className="font-mono">https://app.example.com</code> or <code className="font-mono">http://localhost:3000</code>.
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
          <form onSubmit={handleAddOrigin} className="mt-6 p-4 rounded-xl border border-gray-200 bg-gray-50/70 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-gray-700">
              Register New Allowed Origin
            </h3>

            {addValidationError && (
              <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs flex items-start space-x-2">
                <AlertCircle className="w-3.5 h-3.5 flex-shrink-0 mt-0.5 text-red-500" />
                <span>{addValidationError}</span>
              </div>
            )}

            <div>
              <label htmlFor="origin-input" className="block text-xs font-medium text-gray-700 mb-1">
                Origin (e.g. https://app.example.com or http://localhost:3000)
              </label>
              <input
                id="origin-input"
                type="text"
                value={newOrigin}
                onChange={(e) => setNewOrigin(e.target.value)}
                placeholder="https://app.example.com"
                required
                className="w-full px-3 py-2 rounded-lg border border-gray-300 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-green-500 bg-white"
              />
            </div>

            <div className="flex justify-end space-x-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setShowAddForm(false);
                  setNewOrigin('');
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
                <span>Add Origin</span>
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
            <span className="text-xs text-gray-500">Loading allowed origins...</span>
          </div>
        ) : origins.length === 0 ? (
          <div className="p-8 text-center">
            <Radio className="w-10 h-10 text-gray-300 mx-auto mb-2" />
            <h4 className="text-sm font-bold text-gray-800">No allowed origins configured</h4>
            <p className="text-xs text-gray-500 mt-1 max-w-sm mx-auto">
              Add trusted browser origins to permit client-side authentication and resource access.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50 border-b border-gray-200 text-gray-500 font-semibold uppercase tracking-wider">
                <tr>
                  <th className="px-6 py-3.5">Allowed Origin</th>
                  <th className="px-6 py-3.5">Added On</th>
                  {!isReadOnly && <th className="px-6 py-3.5 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {origins.map((originItem) => (
                  <tr key={originItem.id} className="hover:bg-gray-50/60 transition-colors">
                    <td className="px-6 py-4 font-mono text-gray-900 select-all">
                      {originItem.origin}
                    </td>
                    <td className="px-6 py-4 text-gray-500">
                      {new Date(originItem.createdAt).toLocaleDateString()}
                    </td>
                    {!isReadOnly && (
                      <td className="px-6 py-4 text-right">
                        <button
                          type="button"
                          onClick={() => setOriginToDelete(originItem)}
                          className="text-red-600 hover:text-red-800 p-1 rounded hover:bg-red-50 transition-colors"
                          title="Delete allowed origin"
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
      {originToDelete && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-gray-100 animate-in fade-in zoom-in-95 duration-150">
            <h3 className="text-base font-bold text-gray-900 mb-2">Remove allowed origin?</h3>
            <p className="text-xs font-mono bg-gray-50 p-2.5 rounded-lg border border-gray-200 text-gray-800 break-all mb-3 select-all">
              {originToDelete.origin}
            </p>
            <p className="text-xs text-gray-600 mb-6 leading-relaxed">
              Removing this origin may prevent your application from making browser-based requests through Alethia.
            </p>
            <div className="flex justify-end space-x-2.5">
              <button
                type="button"
                onClick={() => setOriginToDelete(null)}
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

