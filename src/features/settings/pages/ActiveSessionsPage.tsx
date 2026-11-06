import React, { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Laptop,
  Smartphone,
  Tablet,
  Globe,
  ShieldCheck,
  AlertTriangle,
  LogOut,
  RefreshCw,
  CheckCircle2,
  ArrowLeft,
  AppWindow,
  Clock,
  MapPin,
  Calendar,
} from 'lucide-react';
import { useAuth } from '../../authentication/context/AuthContext';
import {
  getSessions,
  revokeSession,
  revokeAllSessions,
  SessionItem,
} from '../services/sessionService';

export const ActiveSessionsPage: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [sessions, setSessions] = useState<SessionItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Modal states
  const [sessionToRevoke, setSessionToRevoke] = useState<SessionItem | null>(null);
  const [isRevoking, setIsRevoking] = useState<boolean>(false);
  const [showRevokeAllModal, setShowRevokeAllModal] = useState<boolean>(false);
  const [isRevokingAll, setIsRevokingAll] = useState<boolean>(false);

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }
    loadSessions();
  }, [user, navigate]);

  const loadSessions = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getSessions();
      setSessions(data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load active sessions');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmRevoke = async () => {
    if (!sessionToRevoke) return;

    try {
      setIsRevoking(true);
      setError(null);
      const res = await revokeSession(sessionToRevoke.sessionId);

      if (res.isCurrentSession) {
        await logout();
        navigate('/login');
        return;
      }

      setSessions((prev) => prev.filter((s) => s.sessionId !== sessionToRevoke.sessionId));
      setSuccessMessage('Session revoked successfully.');
      setSessionToRevoke(null);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to revoke session');
    } finally {
      setIsRevoking(false);
    }
  };

  const handleConfirmRevokeAll = async () => {
    try {
      setIsRevokingAll(true);
      setError(null);
      await revokeAllSessions(false);
      await logout();
      navigate('/login');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to revoke all sessions');
      setIsRevokingAll(false);
      setShowRevokeAllModal(false);
    }
  };

  const formatRelativeTime = (dateStr: string): string => {
    try {
      const date = new Date(dateStr);
      const diffMs = Date.now() - date.getTime();
      const diffSec = Math.floor(diffMs / 1000);
      const diffMin = Math.floor(diffSec / 60);
      const diffHour = Math.floor(diffMin / 60);
      const diffDay = Math.floor(diffHour / 24);

      if (diffSec < 60) return 'Just now';
      if (diffMin < 60) return `${diffMin}m ago`;
      if (diffHour < 24) return `${diffHour}h ago`;
      if (diffDay === 1) return 'Yesterday';
      return `${diffDay}d ago`;
    } catch {
      return dateStr;
    }
  };

  const formatDate = (dateStr: string): string => {
    try {
      return new Date(dateStr).toLocaleString(undefined, {
        dateStyle: 'medium',
        timeStyle: 'short',
      });
    } catch {
      return dateStr;
    }
  };

  const getDeviceIcon = (type: string) => {
    switch (type) {
      case 'mobile':
        return <Smartphone className="w-5 h-5 text-gray-600" />;
      case 'tablet':
        return <Tablet className="w-5 h-5 text-gray-600" />;
      case 'desktop':
        return <Laptop className="w-5 h-5 text-gray-600" />;
      default:
        return <Globe className="w-5 h-5 text-gray-600" />;
    }
  };

  const currentSession = sessions.find((s) => s.current);
  const otherSessions = sessions.filter((s) => !s.current);

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Top Navigation */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <Link to="/dashboard" className="w-10 h-10 bg-green-600 rounded-xl flex items-center justify-center text-white shadow-md shadow-green-100 hover:bg-green-700 transition-colors">
              <ShieldCheck className="w-6 h-6" />
            </Link>
            <div>
              <span className="font-bold text-gray-900 text-lg">Alethia</span>
              <span className="ml-2 text-xs font-semibold px-2 py-0.5 bg-green-50 text-green-700 rounded-full border border-green-200">
                Security
              </span>
            </div>
          </div>

          <div className="flex items-center space-x-4">
            <Link
              to="/dashboard"
              className="inline-flex items-center text-sm font-medium text-gray-600 hover:text-gray-900"
            >
              <ArrowLeft className="w-4 h-4 mr-1.5" />
              Back to Dashboard
            </Link>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Page Title & Actions */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Active Sessions</h1>
            <p className="text-sm text-gray-500 mt-1">
              Manage your active logins across browsers and devices. Terminate unrecognized sessions to protect your account.
            </p>
          </div>

          <div className="flex items-center space-x-3">
            <button
              onClick={loadSessions}
              disabled={loading}
              className="p-2 border border-gray-300 rounded-xl text-gray-600 hover:text-gray-900 hover:bg-gray-100 transition-colors"
              title="Refresh sessions list"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              onClick={() => setShowRevokeAllModal(true)}
              disabled={loading || sessions.length === 0}
              className="inline-flex items-center px-4 py-2 border border-red-300 text-sm font-medium rounded-xl text-red-700 bg-white hover:bg-red-50 transition-colors shadow-sm disabled:opacity-50"
            >
              <LogOut className="w-4 h-4 mr-2 text-red-600" />
              Log out of all devices
            </button>
          </div>
        </div>

        {/* Notifications */}
        {error && (
          <div className="p-4 bg-red-50 border border-red-200 rounded-2xl flex items-center text-red-700 text-sm">
            <AlertTriangle className="w-5 h-5 mr-3 flex-shrink-0" />
            <span className="flex-1">{error}</span>
            <button onClick={() => setError(null)} className="text-red-500 hover:text-red-700 text-xs font-semibold ml-2">
              Dismiss
            </button>
          </div>
        )}

        {successMessage && (
          <div className="p-4 bg-green-50 border border-green-200 rounded-2xl flex items-center text-green-700 text-sm">
            <CheckCircle2 className="w-5 h-5 mr-3 flex-shrink-0" />
            <span className="flex-1">{successMessage}</span>
            <button onClick={() => setSuccessMessage(null)} className="text-green-500 hover:text-green-700 text-xs font-semibold ml-2">
              Dismiss
            </button>
          </div>
        )}

        {/* Loading State */}
        {loading && (
          <div className="bg-white border border-gray-200 rounded-2xl p-12 text-center shadow-sm space-y-4">
            <RefreshCw className="w-8 h-8 text-green-600 animate-spin mx-auto" />
            <p className="text-sm font-medium text-gray-600">Loading active sessions...</p>
          </div>
        )}

        {/* Empty State */}
        {!loading && sessions.length === 0 && (
          <div className="bg-white border border-gray-200 rounded-2xl p-12 text-center shadow-sm space-y-3">
            <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center mx-auto text-gray-400">
              <Globe className="w-6 h-6" />
            </div>
            <h3 className="text-base font-semibold text-gray-900">No active sessions found</h3>
            <p className="text-sm text-gray-500 max-w-sm mx-auto">
              You do not have any active sessions recorded.
            </p>
          </div>
        )}

        {!loading && sessions.length > 0 && (
          <div className="space-y-6">
            {/* Current Session Card */}
            {currentSession && (
              <div className="bg-white border-2 border-green-500/60 rounded-2xl p-6 shadow-sm relative overflow-hidden">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="flex items-start space-x-4">
                    <div className="p-3 bg-green-50 rounded-xl text-green-600 border border-green-200 mt-0.5">
                      {getDeviceIcon(currentSession.device.type)}
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center space-x-2">
                        <span className="font-semibold text-gray-900 text-base">
                          {currentSession.device.browser} · {currentSession.device.os}
                        </span>
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-green-100 text-green-800 border border-green-200">
                          Current session
                        </span>
                      </div>

                      {currentSession.application ? (
                        <div className="flex items-center text-xs font-medium text-gray-700 space-x-1.5">
                          <AppWindow className="w-3.5 h-3.5 text-gray-400" />
                          <span>App: {currentSession.application.name}</span>
                        </div>
                      ) : (
                        <div className="flex items-center text-xs font-medium text-gray-500 space-x-1.5">
                          <ShieldCheck className="w-3.5 h-3.5 text-gray-400" />
                          <span>Alethia Identity Dashboard</span>
                        </div>
                      )}

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-500 pt-1">
                        {currentSession.ipAddress && (
                          <span className="inline-flex items-center">
                            <MapPin className="w-3.5 h-3.5 mr-1 text-gray-400" />
                            {currentSession.ipAddress}
                          </span>
                        )}
                        <span className="inline-flex items-center">
                          <Clock className="w-3.5 h-3.5 mr-1 text-gray-400" />
                          Active {formatRelativeTime(currentSession.lastActiveAt)}
                        </span>
                        <span className="inline-flex items-center">
                          <Calendar className="w-3.5 h-3.5 mr-1 text-gray-400" />
                          Expires {formatDate(currentSession.expiresAt)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={() => setSessionToRevoke(currentSession)}
                    className="self-start sm:self-center px-3.5 py-1.5 border border-red-200 text-xs font-medium rounded-xl text-red-600 hover:bg-red-50 hover:border-red-300 transition-colors"
                  >
                    Revoke
                  </button>
                </div>
              </div>
            )}

            {/* Other Active Sessions Section */}
            {otherSessions.length > 0 && (
              <div className="space-y-4">
                <h2 className="text-sm font-semibold uppercase tracking-wider text-gray-500">
                  Other Devices & Sessions ({otherSessions.length})
                </h2>

                <div className="space-y-3">
                  {otherSessions.map((s) => (
                    <div
                      key={s.sessionId}
                      className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm hover:border-gray-300 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="flex items-start space-x-4">
                        <div className="p-3 bg-gray-50 rounded-xl text-gray-600 border border-gray-200">
                          {getDeviceIcon(s.device.type)}
                        </div>
                        <div className="space-y-1">
                          <span className="font-semibold text-gray-900 text-base block">
                            {s.device.browser} · {s.device.os}
                          </span>

                          {s.application ? (
                            <div className="flex items-center text-xs font-medium text-gray-700 space-x-1.5">
                              <AppWindow className="w-3.5 h-3.5 text-gray-400" />
                              <span>App: {s.application.name}</span>
                            </div>
                          ) : (
                            <div className="flex items-center text-xs font-medium text-gray-500 space-x-1.5">
                              <ShieldCheck className="w-3.5 h-3.5 text-gray-400" />
                              <span>Alethia Dashboard</span>
                            </div>
                          )}

                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-500 pt-1">
                            {s.ipAddress && (
                              <span className="inline-flex items-center">
                                <MapPin className="w-3.5 h-3.5 mr-1 text-gray-400" />
                                {s.ipAddress}
                              </span>
                            )}
                            <span className="inline-flex items-center">
                              <Clock className="w-3.5 h-3.5 mr-1 text-gray-400" />
                              Active {formatRelativeTime(s.lastActiveAt)}
                            </span>
                            <span className="inline-flex items-center">
                              <Calendar className="w-3.5 h-3.5 mr-1 text-gray-400" />
                              Expires {formatDate(s.expiresAt)}
                            </span>
                          </div>
                        </div>
                      </div>

                      <button
                        onClick={() => setSessionToRevoke(s)}
                        className="self-start sm:self-center px-3.5 py-1.5 border border-red-200 text-xs font-medium rounded-xl text-red-600 hover:bg-red-50 hover:border-red-300 transition-colors"
                      >
                        Revoke
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Revoke Single Session Confirmation Modal */}
      {sessionToRevoke && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/40 backdrop-blur-sm">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-gray-100 space-y-4">
            <div className="flex items-center space-x-3 text-red-600">
              <div className="w-10 h-10 rounded-xl bg-red-50 flex items-center justify-center">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-bold text-gray-900">Revoke Session?</h3>
            </div>

            <p className="text-sm text-gray-600">
              Are you sure you want to terminate this session on{' '}
              <span className="font-semibold text-gray-900">
                {sessionToRevoke.device.browser} · {sessionToRevoke.device.os}
              </span>
              ?
            </p>

            {sessionToRevoke.current && (
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-800 text-xs font-medium">
                Warning: You are revoking your current session. You will be signed out immediately and redirected to the login page.
              </div>
            )}

            <div className="flex items-center justify-end space-x-3 pt-3">
              <button
                type="button"
                onClick={() => setSessionToRevoke(null)}
                disabled={isRevoking}
                className="px-4 py-2 border border-gray-300 text-sm font-medium rounded-xl text-gray-700 bg-white hover:bg-gray-50 transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmRevoke}
                disabled={isRevoking}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-sm font-medium rounded-xl transition-colors shadow-sm disabled:opacity-50 inline-flex items-center"
              >
                {isRevoking ? (
                  <>
                    <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                    Revoking...
                  </>
                ) : (
                  'Revoke session'
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Revoke All Sessions Confirmation Modal (Logout Everywhere) */}
      {showRevokeAllModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/40 backdrop-blur-sm">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-gray-100 space-y-4">
            <div className="flex items-center space-x-3 text-red-600">
              <div className="w-10 h-10 rounded-xl bg-red-50 flex items-center justify-center">
                <LogOut className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-bold text-gray-900">Log out everywhere?</h3>
            </div>

            <p className="text-sm text-gray-600">
              This will sign you out of all active sessions across all devices and browsers. Any apps or refresh tokens using these sessions will be immediately terminated.
            </p>

            <p className="text-xs text-gray-500 font-medium">
              You will need to sign in again on all your devices.
            </p>

            <div className="flex items-center justify-end space-x-3 pt-3">
              <button
                type="button"
                onClick={() => setShowRevokeAllModal(false)}
                disabled={isRevokingAll}
                className="px-4 py-2 border border-gray-300 text-sm font-medium rounded-xl text-gray-700 bg-white hover:bg-gray-50 transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmRevokeAll}
                disabled={isRevokingAll}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-sm font-medium rounded-xl transition-colors shadow-sm disabled:opacity-50 inline-flex items-center"
              >
                {isRevokingAll ? (
                  <>
                    <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                    Signing out...
                  </>
                ) : (
                  'Log out everywhere'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

