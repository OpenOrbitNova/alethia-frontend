import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, KeyRound, Loader2, AlertCircle } from 'lucide-react';
import { AuthenticationMethodsManager } from '../components/AuthenticationMethodsManager';
import { getApplication, ApplicationDto } from '../services/applicationService';
import { ApiClientError } from '../../../services/apiClient';

export const AuthenticationPage: React.FC = () => {
  const { idOrSlug, applicationId } = useParams<{ idOrSlug: string; applicationId: string }>();
  const [app, setApp] = useState<ApplicationDto | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!applicationId) return;
    const load = async () => {
      try {
        const response = await getApplication(applicationId);
        if (response.data) {
          setApp(response.data.application);
        }
      } catch (err) {
        if (err instanceof ApiClientError) {
          setErrorMessage(err.message);
        } else {
          setErrorMessage('Failed to load application');
        }
      } finally {
        setIsLoading(false);
      }
    };
    load();
  }, [applicationId]);

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col justify-start">
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <Link
              to={`/organizations/${idOrSlug}/applications/${applicationId}`}
              className="p-1.5 rounded-lg text-gray-500 hover:text-gray-900 hover:bg-gray-100 transition-colors"
              title="Back to Application"
            >
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div className="flex items-center space-x-2.5">
              <div className="w-8 h-8 rounded-lg bg-green-500/10 flex items-center justify-center text-green-600">
                <KeyRound className="w-4 h-4" />
              </div>
              <div>
                <h1 className="text-base font-bold text-gray-900 leading-tight">
                  {app?.name || 'Application'} · Authentication Methods
                </h1>
                <p className="text-xs text-gray-400 font-mono">/{app?.slug}</p>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 flex-1">
        {errorMessage && (
          <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 flex items-start space-x-3 text-red-700">
            <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5 text-red-500" />
            <div className="text-sm font-medium">{errorMessage}</div>
          </div>
        )}

        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-20 space-y-3">
            <Loader2 className="w-8 h-8 text-green-600 animate-spin" />
            <p className="text-sm text-gray-500 font-medium">Loading application...</p>
          </div>
        ) : applicationId ? (
          <AuthenticationMethodsManager applicationId={applicationId} />
        ) : null}
      </main>
    </div>
  );
};

