import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Users, AlertCircle } from 'lucide-react';
import { ApplicationUsersManager } from '../components/ApplicationUsersManager';
import { getApplication, ApplicationDto } from '../services/applicationService';
import { ApiClientError } from '../../../services/apiClient';

export const ApplicationUsersPage: React.FC = () => {
  const { idOrSlug, applicationId } = useParams<{ idOrSlug: string; applicationId: string }>();
  const [app, setApp] = useState<ApplicationDto | null>(null);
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
                <Users className="w-4 h-4" />
              </div>
              <div>
                <h1 className="text-base font-bold text-gray-900 leading-tight">
                  {app?.name || 'Application'} · Users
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

        {applicationId && <ApplicationUsersManager applicationId={applicationId} />}
      </main>
    </div>
  );
};

