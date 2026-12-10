import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, AlertCircle } from 'lucide-react';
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
    <div className="py-8 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-6">
      {/* Header (Alexandria / Applications style) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <Link
              to={`/organizations/${idOrSlug}/applications/${applicationId}`}
              className="p-1 rounded-lg text-gray-400 hover:text-gray-900 hover:bg-gray-100 transition-colors mr-1"
              title="Back to Application"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <h1 className="text-xl lg:text-2xl font-bold text-gray-900 tracking-tight">
              {app?.name || 'Application'} · Users
            </h1>
          </div>
          <p className="text-xs text-gray-400 font-mono mt-0.5">/{app?.slug}</p>
          <p className="text-xs text-gray-500 mt-1 max-w-2xl leading-relaxed">
            Manage end-users, credentials, and identity isolation for this application.
          </p>
        </div>
      </div>

      <div>
        {errorMessage && (
          <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 flex items-start space-x-3 text-red-700">
            <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5 text-red-500" />
            <div className="text-sm font-medium">{errorMessage}</div>
          </div>
        )}

        {applicationId && <ApplicationUsersManager applicationId={applicationId} />}
      </div>
    </div>
  );
};

