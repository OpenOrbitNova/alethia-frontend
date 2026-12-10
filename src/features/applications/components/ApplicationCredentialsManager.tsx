import React, { useState } from 'react';
import {
  Copy,
  Check,
  AlertTriangle,
  RotateCcw,
  ShieldAlert,
  Lock,
  Loader2,
  CheckCircle2,
  Calendar,
} from 'lucide-react';
import { ApplicationDto } from '../services/applicationService';
import { rotateClientSecret } from '../services/applicationCredentialsService';
import { ApiClientError } from '../../../services/apiClient';

interface ApplicationCredentialsManagerProps {
  application: ApplicationDto;
  onApplicationUpdated?: (updatedApp: Partial<ApplicationDto>) => void;
}

export const ApplicationCredentialsManager: React.FC<ApplicationCredentialsManagerProps> = ({
  application,
  onApplicationUpdated,
}) => {
  const [copiedClientId, setCopiedClientId] = useState(false);
  const [copiedNewSecret, setCopiedNewSecret] = useState(false);

  // Rotation confirmation modal
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [isRotating, setIsRotating] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // One-time secret display modal
  const [newlyIssuedSecret, setNewlyIssuedSecret] = useState<string | null>(null);
  const [hasAcknowledged, setHasAcknowledged] = useState(false);

  const handleCopy = async (text: string, type: 'clientId' | 'newSecret') => {
    try {
      await navigator.clipboard.writeText(text);
      if (type === 'clientId') {
        setCopiedClientId(true);
        setTimeout(() => setCopiedClientId(false), 2000);
      } else {
        setCopiedNewSecret(true);
        setTimeout(() => setCopiedNewSecret(false), 2000);
      }
    } catch {
      // Fallback
    }
  };

  const handleRotateConfirm = async () => {
    setIsRotating(true);
    setErrorMessage(null);

    try {
      const result = await rotateClientSecret(application.id);
      setShowConfirmModal(false);
      setNewlyIssuedSecret(result.clientSecret);
      setHasAcknowledged(false);

      if (onApplicationUpdated && result.clientSecretRotatedAt) {
        onApplicationUpdated({
          clientSecretRotatedAt: result.clientSecretRotatedAt,
        });
      }
    } catch (err) {
      if (err instanceof ApiClientError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Failed to rotate client secret. Please try again.');
      }
      setShowConfirmModal(false);
    } finally {
      setIsRotating(false);
    }
  };

  const handleDismissSecretModal = () => {
    // Plaintext secret is intentionally discarded from memory
    setNewlyIssuedSecret(null);
    setHasAcknowledged(false);
    setCopiedNewSecret(false);
  };

  return (
    <div className="bg-white rounded-2xl border border-gray-200 p-6 sm:p-8 shadow-sm space-y-8">
      {/* Header */}
      <div>
        <div className="flex items-center space-x-3 mb-1">
          <div className="w-8 h-8 rounded-lg bg-green-500/10 flex items-center justify-center text-green-600">
            <Lock className="w-4 h-4" />
          </div>
          <h2 className="text-base font-bold text-gray-900">OAuth / API Credentials</h2>
        </div>
        <p className="text-sm text-gray-500">
          Manage client identification and secure credentials for authenticating your backend
          applications.
        </p>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="p-4 rounded-xl bg-red-50 border border-red-200 flex items-start space-x-3 text-red-700"
        >
          <AlertTriangle className="w-5 h-5 flex-shrink-0 mt-0.5 text-red-500" />
          <div className="text-sm font-medium">{errorMessage}</div>
        </div>
      )}

      {/* Client ID Card */}
      <div className="bg-gray-50 rounded-xl p-5 border border-gray-200 space-y-2">
        <div className="flex items-center justify-between">
          <label className="text-xs font-semibold uppercase tracking-wider text-gray-500">
            Client ID (Public Identifier)
          </label>
          <span className="text-xs text-gray-400">Safe for frontend configuration</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <code
            data-testid="client-id-display"
            className="text-sm font-mono text-gray-900 bg-white px-3 py-2 rounded-lg border border-gray-200 flex-1 truncate select-all"
          >
            {application.clientId}
          </code>
          <button
            type="button"
            onClick={() => handleCopy(application.clientId, 'clientId')}
            className="flex items-center space-x-1.5 px-3.5 py-2 rounded-lg border border-gray-300 hover:bg-white text-xs font-medium text-gray-700 transition-colors shadow-sm flex-shrink-0"
            title="Copy Client ID"
          >
            {copiedClientId ? (
              <>
                <Check className="w-3.5 h-3.5 text-green-600" />
                <span className="text-green-600 font-semibold">Copied</span>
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

      {/* Client Secret Section */}
      <div className="border border-gray-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-gray-900">Client Secret</h3>
            <p className="text-xs text-gray-500 mt-0.5">
              Used by confidential backends to authenticate token requests with Alethia.
            </p>
          </div>
          <button
            type="button"
            data-testid="rotate-secret-button"
            onClick={() => setShowConfirmModal(true)}
            className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-200 transition-colors self-start sm:self-auto"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Rotate Client Secret</span>
          </button>
        </div>

        {/* Metadata info: Dates & Status */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-3 border-t border-gray-100">
          <div>
            <span className="text-xs font-medium text-gray-400 block mb-0.5 flex items-center space-x-1">
              <Calendar className="w-3 h-3 inline" />
              <span>Created Date</span>
            </span>
            <p className="text-xs font-semibold text-gray-700">
              {new Date(application.createdAt).toLocaleDateString(undefined, {
                year: 'numeric',
                month: 'short',
                day: 'numeric',
              })}
            </p>
          </div>

          <div>
            <span className="text-xs font-medium text-gray-400 block mb-0.5 flex items-center space-x-1">
              <RotateCcw className="w-3 h-3 inline" />
              <span>Last Rotated</span>
            </span>
            <p data-testid="last-rotated-date" className="text-xs font-semibold text-gray-700">
              {application.clientSecretRotatedAt
                ? new Date(application.clientSecretRotatedAt).toLocaleDateString(undefined, {
                    year: 'numeric',
                    month: 'short',
                    day: 'numeric',
                  })
                : 'Never rotated'}
            </p>
          </div>

          <div>
            <span className="text-xs font-medium text-gray-400 block mb-0.5 flex items-center space-x-1">
              <ShieldAlert className="w-3 h-3 inline" />
              <span>Storage Encryption</span>
            </span>
            <p className="text-xs font-semibold text-gray-700">Cryptographic Hash</p>
          </div>
        </div>

        {/* Security Warning Notice */}
        <div className="bg-amber-50/70 rounded-xl p-4 border border-amber-200 flex items-start space-x-3">
          <ShieldAlert className="w-5 h-5 flex-shrink-0 text-amber-600 mt-0.5" />
          <div className="text-xs text-amber-900 leading-relaxed space-y-1">
            <span className="font-semibold block text-amber-950">
              Client Secret is Confidential
            </span>
            <p>
              Your client secret is stored strictly as a one-way Argon2id cryptographic hash.
              Alethia cannot retrieve or display your existing plaintext secret.
            </p>
            <p>
              <strong>Never commit or expose client secrets</strong> in client-side code, SPAs,
              mobile binaries, or public GitHub repositories. Use PKCE for public clients.
            </p>
          </div>
        </div>
      </div>

      {/* Rotate Confirmation Modal */}
      {showConfirmModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-150"
        >
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-gray-100 space-y-4">
            <div className="flex items-center space-x-3 text-amber-600">
              <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-gray-900">Rotate Client Secret?</h3>
                <p className="text-xs text-gray-500">This action takes effect immediately.</p>
              </div>
            </div>

            <div className="text-xs text-gray-600 leading-relaxed bg-amber-50/60 p-3.5 rounded-xl border border-amber-100">
              Rotating the client secret will immediately invalidate the existing secret. Any
              backend services, daemons, or server-to-server integrations currently utilizing the
              current secret will fail authentication until updated.
            </div>

            <div className="flex items-center justify-end space-x-3 pt-2">
              <button
                type="button"
                disabled={isRotating}
                onClick={() => setShowConfirmModal(false)}
                className="px-4 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-100 rounded-xl transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                data-testid="confirm-rotate-button"
                disabled={isRotating}
                onClick={handleRotateConfirm}
                className="flex items-center space-x-1.5 px-4 py-2 text-xs font-semibold text-white bg-amber-600 hover:bg-amber-700 rounded-xl transition-colors shadow-sm disabled:opacity-50"
              >
                {isRotating ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Rotating...</span>
                  </>
                ) : (
                  <>
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Yes, Rotate Secret</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* One-Time Secret Reveal Modal */}
      {newlyIssuedSecret && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150"
        >
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-gray-100 space-y-6">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-xl bg-green-50 flex items-center justify-center text-green-600">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-gray-900">
                  New Client Secret Generated
                </h3>
                <p className="text-xs text-green-600 font-medium">
                  Previous secret was immediately invalidated
                </p>
              </div>
            </div>

            <div className="bg-red-50 border border-red-200 p-4 rounded-xl flex items-start space-x-3 text-red-800 text-xs leading-relaxed">
              <ShieldAlert className="w-5 h-5 flex-shrink-0 text-red-600 mt-0.5" />
              <div>
                <strong className="block text-red-950 font-bold mb-0.5">
                  Save this secret now!
                </strong>
                This is the <strong>only time</strong> this secret will be displayed. Alethia stores
                only a cryptographic hash and will never be able to reveal it again.
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-semibold uppercase tracking-wider text-gray-500 block">
                Plaintext Client Secret
              </label>
              <div className="flex items-center gap-2">
                <code
                  data-testid="new-secret-display"
                  className="font-mono text-xs sm:text-sm bg-gray-900 text-green-400 p-3 rounded-xl border border-gray-800 flex-1 break-all select-all shadow-inner"
                >
                  {newlyIssuedSecret}
                </code>
                <button
                  type="button"
                  data-testid="copy-new-secret-button"
                  onClick={() => handleCopy(newlyIssuedSecret, 'newSecret')}
                  className="flex items-center space-x-1 px-3.5 py-3 rounded-xl bg-gray-100 hover:bg-gray-200 text-xs font-semibold text-gray-800 transition-colors flex-shrink-0"
                  title="Copy new secret"
                >
                  {copiedNewSecret ? (
                    <>
                      <Check className="w-4 h-4 text-green-600" />
                      <span className="text-green-600">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <label className="flex items-start space-x-2.5 text-xs text-gray-700 cursor-pointer pt-2">
              <input
                type="checkbox"
                data-testid="acknowledge-checkbox"
                checked={hasAcknowledged}
                onChange={(e) => setHasAcknowledged(e.target.checked)}
                className="mt-0.5 rounded text-green-600 focus:ring-green-500 border-gray-300"
              />
              <span>
                I have securely stored this client secret in an environment variable or secrets
                vault.
              </span>
            </label>

            <div className="flex items-center justify-end space-x-3 pt-2">
              <button
                type="button"
                data-testid="done-secret-button"
                disabled={!hasAcknowledged}
                onClick={handleDismissSecretModal}
                className="w-full py-2.5 px-4 text-xs font-semibold text-white bg-green-600 hover:bg-green-700 rounded-xl transition-colors shadow-sm disabled:opacity-40 disabled:cursor-not-allowed"
              >
                I Have Stored the Secret — Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
