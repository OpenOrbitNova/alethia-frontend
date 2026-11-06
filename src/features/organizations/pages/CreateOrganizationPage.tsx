import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Building2, ArrowLeft, Loader2, AlertCircle, Globe } from 'lucide-react';
import { createOrganization } from '../services/organizationService';
import { ApiClientError } from '../../../services/apiClient';

export function slugifyText(text: string): string {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .substring(0, 50);
}

export const CreateOrganizationPage: React.FC = () => {
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [isSlugCustomized, setIsSlugCustomized] = useState(false);
  const [description, setDescription] = useState('');

  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});

  const handleNameChange = (val: string) => {
    setName(val);
    if (!isSlugCustomized) {
      setSlug(slugifyText(val));
    }
  };

  const handleSlugChange = (val: string) => {
    setIsSlugCustomized(true);
    setSlug(val.toLowerCase().replace(/[^a-z0-9-]/g, ''));
  };

  const validate = (): boolean => {
    const errors: Record<string, string> = {};

    if (!name.trim()) {
      errors.name = 'Organization name is required';
    } else if (name.trim().length < 2) {
      errors.name = 'Name must be at least 2 characters';
    }

    if (slug.trim()) {
      if (slug.trim().length < 2) {
        errors.slug = 'Slug must be at least 2 characters';
      } else if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug.trim())) {
        errors.slug = 'Slug can only contain lowercase alphanumeric characters and single hyphens';
      }
    }

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!validate()) {
      return;
    }

    setIsLoading(true);

    try {
      const response = await createOrganization({
        name: name.trim(),
        slug: slug.trim() || undefined,
        description: description.trim() || undefined,
      });

      if (response.data?.organization?.slug) {
        navigate(`/organizations/${response.data.organization.slug}`);
      } else {
        navigate('/organizations');
      }
    } catch (err) {
      if (err instanceof ApiClientError) {
        if (err.code === 'ORGANIZATION_SLUG_CONFLICT' || err.statusCode === 409) {
          setErrorMessage('This organization slug is already taken. Please choose another.');
        } else {
          setErrorMessage(err.message);
        }
      } else {
        setErrorMessage('Failed to create organization. Please verify your connection.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        {/* Back Link */}
        <Link
          to="/organizations"
          className="inline-flex items-center text-xs font-semibold text-gray-500 hover:text-gray-800 transition-colors mb-4"
        >
          <ArrowLeft className="w-3.5 h-3.5 mr-1" />
          Back to organizations
        </Link>

        <div className="text-center">
          <div className="inline-flex items-center justify-center w-12 h-12 bg-green-600 rounded-2xl text-white shadow-lg shadow-green-200 mb-3">
            <Building2 className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">
            Create an Organization
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Establish a new multi-tenant workspace. You will automatically become its Owner.
          </p>
        </div>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md px-4 sm:px-0">
        <div className="bg-white py-8 px-6 shadow-xl shadow-gray-200/50 rounded-3xl border border-gray-100 sm:px-8">
          <form onSubmit={handleSubmit} className="space-y-5">
            {errorMessage && (
              <div className="flex items-start p-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700 space-x-2">
                <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5 text-red-500" />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* Organization Name */}
            <div>
              <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
                Organization Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => handleNameChange(e.target.value)}
                placeholder="Acme Technologies"
                disabled={isLoading}
                className={`w-full px-3.5 py-2.5 text-sm rounded-xl border bg-gray-50/50 focus:bg-white focus:outline-none focus:ring-2 transition-all ${
                  validationErrors.name
                    ? 'border-red-300 focus:ring-red-200 focus:border-red-500'
                    : 'border-gray-200 focus:ring-green-100 focus:border-green-600'
                }`}
              />
              {validationErrors.name && (
                <p className="text-xs text-red-600 mt-1">{validationErrors.name}</p>
              )}
            </div>

            {/* Organization Slug */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider">
                  Organization Slug
                </label>
                <span className="text-[11px] text-gray-400">URL-safe identifier</span>
              </div>
              <div className="relative">
                <input
                  type="text"
                  value={slug}
                  onChange={(e) => handleSlugChange(e.target.value)}
                  placeholder="acme-technologies"
                  disabled={isLoading}
                  className={`w-full px-3.5 py-2.5 text-sm rounded-xl border bg-gray-50/50 focus:bg-white focus:outline-none focus:ring-2 font-mono transition-all ${
                    validationErrors.slug
                      ? 'border-red-300 focus:ring-red-200 focus:border-red-500'
                      : 'border-gray-200 focus:ring-green-100 focus:border-green-600'
                  }`}
                />
              </div>
              {validationErrors.slug ? (
                <p className="text-xs text-red-600 mt-1">{validationErrors.slug}</p>
              ) : (
                <p className="text-xs text-gray-500 mt-1 flex items-center">
                  <Globe className="w-3 h-3 mr-1 text-gray-400" />
                  Workspace path:{' '}
                  <span className="font-mono text-gray-700 ml-1">
                    /organizations/{slug || 'my-org'}
                  </span>
                </p>
              )}
            </div>

            {/* Description */}
            <div>
              <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
                Description <span className="text-gray-400 font-normal lowercase">(optional)</span>
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Workspace for production applications and engineering members."
                rows={3}
                disabled={isLoading}
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-gray-200 bg-gray-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-green-100 focus:border-green-600 transition-all"
              />
            </div>

            {/* Form Actions */}
            <div className="flex items-center space-x-3 pt-2">
              <Link
                to="/organizations"
                className="w-1/3 py-2.5 px-4 text-center border border-gray-300 hover:bg-gray-50 text-gray-700 font-medium text-sm rounded-xl transition-all"
              >
                Cancel
              </Link>
              <button
                type="submit"
                disabled={isLoading}
                className="w-2/3 py-2.5 px-4 bg-green-600 hover:bg-green-700 disabled:opacity-60 text-white font-medium text-sm rounded-xl transition-all shadow-md shadow-green-200 flex items-center justify-center space-x-2"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Creating...</span>
                  </>
                ) : (
                  <span>Create Workspace</span>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

