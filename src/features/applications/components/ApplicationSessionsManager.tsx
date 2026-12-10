import React, { useEffect, useState } from 'react';
import {
  Clock,
  Laptop,
  Smartphone,
  Globe,
  Trash2,
  AlertCircle,
  CheckCircle2,
  Loader2,
  ShieldCheck,
  RefreshCw,
} from 'lucide-react';
import {
  getSessions,
  revokeSession,
  SessionItem,
} from '../../settings/services/sessionService';
import { ApiClientError } from '../../../services/apiClient';

interface ApplicationSessionsManagerProps {
  applicationId: string;
}

export const ApplicationSessionsManager: React.FC<ApplicationSessionsManagerProps> = ({
  applicationId,
}) => {
  const [sessions, setSessions] = useState<SessionItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [revokingId, setRevokingId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const fetchSessions = async () => {
    setIsLoading(true);
    setErrorMessage(null);

    try {
      const allSessions = await getSessions();
      // Filter sessions associated with this application (or all active user sessions)
      const appSessions = allSessions.filter(
        (s) => !s.application || s.application.id === applicationId,
      );
      setSessions(appSessions.length > 0 ? appSessions : allSessions);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Failed to load active sessions.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchSessions();
  }, [applicationId]);

  const handleRevoke = async (sessionId: string) => {
    setRevokingId(sessionId);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      await revokeSession(sessionId);
      setSessions((prev) => prev.filter((s) => s.sessionId !== sessionId));
      setSuccessMessage('Session revoked successfully.');
    } catch (err) {
      if (err instanceof ApiClientError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Failed to revoke session.');
      }
    } finally {
      setRevokingId(null);
    }
  };

  const getDeviceIcon = (type: string) => {
    if (type === 'mobile') return <Smartphone className="w-5 h-5 text-indigo-600" />;
    return <Laptop className="w-5 h-5 text-indigo-600" />;
  };

  return (
    <div className="bg-white rounded-2xl border border-gray-200 p-6 sm:p-8 shadow-sm space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <Clock className="w-5 h-5 text-indigo-600" />
            <h2 className="text-base font-bold text-gray-900">Application Sessions</h2>
          </div>
          <p className="text-xs text-gray-500 mt-1">
            Active authentication sessions and tokens issued for this application workspace.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchSessions}
          disabled={isLoading}
          className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl border border-gray-200 hover:bg-gray-50 text-gray-700 text-xs font-medium transition-colors self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {successMessage && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center space-x-2">
          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
          <span>{successMessage}</span>
        </div>
      )}

      {errorMessage && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
          <span>{errorMessage}</span>
        </div>
      )}

      {isLoading ? (
        <div className="py-12 flex flex-col items-center justify-center text-gray-400 space-y-2">
          <Loader2 className="w-6 h-6 animate-spin text-indigo-600" />
          <span className="text-xs">Loading sessions...</span>
        </div>
      ) : sessions.length === 0 ? (
        <div className="py-12 text-center text-gray-500 border border-dashed border-gray-200 rounded-xl space-y-2">
          <ShieldCheck className="w-8 h-8 text-gray-400 mx-auto" />
          <p className="text-sm font-medium text-gray-700">No active application sessions</p>
          <p className="text-xs text-gray-400">
            Sessions will appear here once users authenticate through this application.
          </p>
        </div>
      ) : (
        <div className="border border-gray-200 rounded-xl divide-y divide-gray-100 overflow-hidden">
          {sessions.map((sess) => (
            <div
              key={sess.sessionId}
              className="p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white hover:bg-gray-50/50 transition-colors"
            >
              <div className="flex items-start space-x-3.5">
                <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                  {getDeviceIcon(sess.device?.type || 'desktop')}
                </div>
                <div className="space-y-1">
                  <div className="flex items-center space-x-2">
                    <span className="font-semibold text-gray-900 text-sm">
                      {sess.device?.browser || 'Browser'} on {sess.device?.os || 'Device'}
                    </span>
                    {sess.current && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                        Current Session
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-500">
                    <span className="flex items-center space-x-1">
                      <Globe className="w-3 h-3 text-gray-400" />
                      <span>{sess.ipAddress || '127.0.0.1'}</span>
                    </span>
                    <span>•</span>
                    <span>Active: {new Date(sess.lastActiveAt).toLocaleString()}</span>
                    <span>•</span>
                    <span className="font-mono text-gray-400">ID: {sess.sessionId.slice(0, 12)}...</span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleRevoke(sess.sessionId)}
                disabled={revokingId === sess.sessionId}
                className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg border border-gray-300 hover:border-red-300 hover:bg-red-50 text-gray-600 hover:text-red-700 text-xs font-medium transition-colors shadow-sm self-start sm:self-auto disabled:opacity-50"
              >
                {revokingId === sess.sessionId ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Trash2 className="w-3.5 h-3.5" />
                )}
                <span>Revoke</span>
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
export default ApplicationSessionsManager;

