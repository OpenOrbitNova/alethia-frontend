import React, { useEffect, useState } from 'react';
import {
  Shield,
  Globe,
  Mail,
  UserPlus,
  Trash2,
  Plus,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Clock,
  Sparkles,
  Lock,
} from 'lucide-react';
import {
  getAccessPolicy,
  updateAccessPolicy,
  listInvitations,
  createInvitation,
  revokeInvitation,
  ApplicationInvitationDto,
} from '../services/applicationPolicyService';
import { ApiClientError } from '../../../services/apiClient';

interface ApplicationAccessPolicyManagerProps {
  applicationId: string;
}

export const ApplicationAccessPolicyManager: React.FC<ApplicationAccessPolicyManagerProps> = ({
  applicationId,
}) => {
  const [policyType, setPolicyType] = useState<'PUBLIC' | 'INVITE_ONLY' | 'DOMAIN_RESTRICTED'>('PUBLIC');
  const [allowedDomains, setAllowedDomains] = useState<string[]>([]);
  const [newDomainInput, setNewDomainInput] = useState('');

  // Invitations state
  const [invitations, setInvitations] = useState<ApplicationInvitationDto[]>([]);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteExpiryDays, setInviteExpiryDays] = useState<number>(7);
  const [isInviting, setIsInviting] = useState(false);
  const [isLoadingInvitations, setIsLoadingInvitations] = useState(false);

  // Component lifecycle & feedback states
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    loadPolicy();
    loadInvitations();
  }, [applicationId]);

  const loadPolicy = async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const res = await getAccessPolicy(applicationId);
      if (res.data) {
        setPolicyType(res.data.type);
        setAllowedDomains(res.data.allowedDomains || []);
      }
    } catch (err) {
      if (err instanceof ApiClientError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Failed to load application access policy.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const loadInvitations = async () => {
    setIsLoadingInvitations(true);
    try {
      const res = await listInvitations(applicationId);
      if (res.data) {
        setInvitations(res.data);
      }
    } catch {
      // Non-fatal error
    } finally {
      setIsLoadingInvitations(false);
    }
  };

  const handleAddDomain = () => {
    let raw = newDomainInput.trim().toLowerCase();
    if (!raw) return;

    try {
      if (raw.includes('://')) {
        raw = new URL(raw).hostname;
      }
    } catch {
      // Keep raw
    }
    raw = raw.replace(/^@+/, '').split(':')[0].split('/')[0].trim();

    if (!raw.includes('.') || raw.startsWith('.') || raw.endsWith('.')) {
      setErrorMessage('Please enter a valid domain name (e.g., acme.com).');
      return;
    }

    if (allowedDomains.includes(raw)) {
      setErrorMessage(`Domain "${raw}" is already in the allowed list.`);
      return;
    }

    setAllowedDomains([...allowedDomains, raw]);
    setNewDomainInput('');
    setErrorMessage(null);
  };

  const handleRemoveDomain = (domainToRemove: string) => {
    setAllowedDomains(allowedDomains.filter((d) => d !== domainToRemove));
  };

  const handleSavePolicy = async () => {
    setIsSaving(true);
    setSuccessMessage(null);
    setErrorMessage(null);

    try {
      const res = await updateAccessPolicy(applicationId, {
        type: policyType,
        allowedDomains: policyType === 'DOMAIN_RESTRICTED' ? allowedDomains : undefined,
      });

      if (res.data) {
        setPolicyType(res.data.type);
        setAllowedDomains(res.data.allowedDomains || []);
        setSuccessMessage('Application access policy updated successfully.');
      }
    } catch (err) {
      if (err instanceof ApiClientError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Failed to update access policy.');
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleCreateInvitation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.trim()) return;

    setIsInviting(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      const res = await createInvitation(applicationId, {
        email: inviteEmail.trim(),
        expiresDays: inviteExpiryDays,
      });

      if (res.data) {
        setInvitations([res.data, ...invitations]);
        setInviteEmail('');
        setSuccessMessage(`Invitation sent to ${res.data.email}`);
      }
    } catch (err) {
      if (err instanceof ApiClientError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Failed to create invitation.');
      }
    } finally {
      setIsInviting(false);
    }
  };

  const handleRevokeInvitation = async (invitationId: string) => {
    try {
      await revokeInvitation(applicationId, invitationId);
      setInvitations(
        invitations.map((inv) =>
          inv._id === invitationId ? { ...inv, status: 'REVOKED' } : inv,
        ),
      );
      setSuccessMessage('Invitation revoked.');
    } catch (err) {
      if (err instanceof ApiClientError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Failed to revoke invitation.');
      }
    }
  };

  if (isLoading) {
    return (
      <div className="bg-white rounded-2xl border border-gray-200 p-12 flex flex-col items-center justify-center space-y-3">
        <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
        <p className="text-sm text-gray-500 font-medium">Loading access policy...</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-gray-200 p-6 sm:p-8 shadow-sm space-y-8">
      {/* Header */}
      <div>
        <div className="flex items-center space-x-3 mb-1">
          <div className="w-8 h-8 rounded-lg bg-indigo-50 flex items-center justify-center text-indigo-600">
            <Shield className="w-4 h-4" />
          </div>
          <h2 className="text-base font-bold text-gray-900">Application Access Policy</h2>
        </div>
        <p className="text-sm text-gray-500">
          Control which users are eligible to sign in and be automatically provisioned for this application.
        </p>
      </div>

      {/* Messages */}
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

      {/* Policy Selection Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Public Access */}
        <button
          type="button"
          onClick={() => setPolicyType('PUBLIC')}
          className={`p-5 rounded-2xl border text-left transition-all flex flex-col justify-between ${
            policyType === 'PUBLIC'
              ? 'bg-indigo-50/50 border-indigo-600 ring-2 ring-indigo-500/20'
              : 'bg-white border-gray-200 hover:border-gray-300'
          }`}
        >
          <div>
            <div className="flex items-center justify-between mb-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600">
                <Globe className="w-5 h-5" />
              </div>
              <input
                type="radio"
                name="policyType"
                checked={policyType === 'PUBLIC'}
                onChange={() => setPolicyType('PUBLIC')}
                className="text-indigo-600 focus:ring-indigo-500 h-4 w-4"
              />
            </div>
            <h4 className="font-semibold text-gray-900 text-base">Public Access</h4>
            <p className="text-gray-500 text-xs mt-1.5 leading-relaxed">
              Any authenticated Alethia user can access this application. First-time users are provisioned automatically.
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-gray-100 flex items-center text-xs text-emerald-700 font-medium">
            <Sparkles className="w-3.5 h-3.5 mr-1 text-emerald-600" />
            <span>Recommended for general apps</span>
          </div>
        </button>

        {/* Invite Only */}
        <button
          type="button"
          onClick={() => setPolicyType('INVITE_ONLY')}
          className={`p-5 rounded-2xl border text-left transition-all flex flex-col justify-between ${
            policyType === 'INVITE_ONLY'
              ? 'bg-indigo-50/50 border-indigo-600 ring-2 ring-indigo-500/20'
              : 'bg-white border-gray-200 hover:border-gray-300'
          }`}
        >
          <div>
            <div className="flex items-center justify-between mb-3">
              <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600">
                <Mail className="w-5 h-5" />
              </div>
              <input
                type="radio"
                name="policyType"
                checked={policyType === 'INVITE_ONLY'}
                onChange={() => setPolicyType('INVITE_ONLY')}
                className="text-indigo-600 focus:ring-indigo-500 h-4 w-4"
              />
            </div>
            <h4 className="font-semibold text-gray-900 text-base">Invite Only</h4>
            <p className="text-gray-500 text-xs mt-1.5 leading-relaxed">
              Only users who hold an active invitation or pre-granted membership can access this application.
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-gray-100 flex items-center text-xs text-amber-700 font-medium">
            <Lock className="w-3.5 h-3.5 mr-1 text-amber-600" />
            <span>Restricted membership</span>
          </div>
        </button>

        {/* Domain Restricted */}
        <button
          type="button"
          onClick={() => setPolicyType('DOMAIN_RESTRICTED')}
          className={`p-5 rounded-2xl border text-left transition-all flex flex-col justify-between ${
            policyType === 'DOMAIN_RESTRICTED'
              ? 'bg-indigo-50/50 border-indigo-600 ring-2 ring-indigo-500/20'
              : 'bg-white border-gray-200 hover:border-gray-300'
          }`}
        >
          <div>
            <div className="flex items-center justify-between mb-3">
              <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600">
                <Shield className="w-5 h-5" />
              </div>
              <input
                type="radio"
                name="policyType"
                checked={policyType === 'DOMAIN_RESTRICTED'}
                onChange={() => setPolicyType('DOMAIN_RESTRICTED')}
                className="text-indigo-600 focus:ring-indigo-500 h-4 w-4"
              />
            </div>
            <h4 className="font-semibold text-gray-900 text-base">Domain Restricted</h4>
            <p className="text-gray-500 text-xs mt-1.5 leading-relaxed">
              Access is restricted to users whose verified email domain belongs to the configured whitelist.
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-gray-100 flex items-center text-xs text-blue-700 font-medium">
            <Shield className="w-3.5 h-3.5 mr-1 text-blue-600" />
            <span>Corporate & internal apps</span>
          </div>
        </button>
      </div>

      {/* Domain Configuration (Only shown when DOMAIN_RESTRICTED) */}
      {policyType === 'DOMAIN_RESTRICTED' && (
        <div className="p-6 bg-gray-50 border border-gray-200 rounded-2xl space-y-4">
          <div>
            <h4 className="font-semibold text-gray-900 text-sm">Authorized Email Domains</h4>
            <p className="text-gray-500 text-xs mt-0.5">
              Specify the exact domains permitted to sign in (e.g., <code className="text-indigo-600 font-mono">company.com</code>).
            </p>
          </div>

          <div className="flex items-center space-x-2">
            <input
              type="text"
              value={newDomainInput}
              onChange={(e) => setNewDomainInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddDomain())}
              placeholder="e.g. acme.com or @acme.com"
              className="flex-1 px-3.5 py-2 rounded-xl bg-white border border-gray-300 text-gray-900 text-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 shadow-sm"
            />
            <button
              type="button"
              onClick={handleAddDomain}
              className="flex items-center space-x-1 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-medium text-sm transition-colors shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span>Add Domain</span>
            </button>
          </div>

          {/* Chips */}
          <div className="flex flex-wrap gap-2 pt-1">
            {allowedDomains.length === 0 ? (
              <p className="text-xs text-amber-700 italic">
                No domains configured. Users will not be able to log in until at least one domain is added.
              </p>
            ) : (
              allowedDomains.map((domain) => (
                <span
                  key={domain}
                  className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-white border border-gray-300 text-gray-800 text-xs font-mono shadow-sm"
                >
                  <span>@{domain}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveDomain(domain)}
                    className="text-gray-400 hover:text-red-600 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </span>
              ))
            )}
          </div>
        </div>
      )}

      {/* Save Button for Policy */}
      <div className="flex justify-end pt-2">
        <button
          type="button"
          onClick={handleSavePolicy}
          disabled={isSaving}
          className="flex items-center space-x-2 px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm transition-all shadow-sm disabled:opacity-50"
        >
          {isSaving ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Saving Policy...</span>
            </>
          ) : (
            <span>Save Access Policy</span>
          )}
        </button>
      </div>

      {/* Invitations Management (Shown when INVITE_ONLY) */}
      {policyType === 'INVITE_ONLY' && (
        <div className="p-6 bg-gray-50 border border-gray-200 rounded-2xl space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="font-semibold text-gray-900 text-base">Application Invitations</h4>
              <p className="text-gray-500 text-xs mt-0.5">
                Generate invitations for external users to access this application.
              </p>
            </div>
            <span className="text-xs px-2.5 py-1 rounded-full bg-white text-gray-600 border border-gray-200 font-medium">
              {invitations.length} Total
            </span>
          </div>

          {/* Create Invite Form */}
          <form onSubmit={handleCreateInvitation} className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="md:col-span-2">
              <input
                type="email"
                required
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                placeholder="collaborator@example.com"
                className="w-full px-3.5 py-2 rounded-xl bg-white border border-gray-300 text-gray-900 text-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-sm"
              />
            </div>
            <div className="flex items-center space-x-2">
              <select
                value={inviteExpiryDays}
                onChange={(e) => setInviteExpiryDays(Number(e.target.value))}
                className="px-3 py-2 rounded-xl bg-white border border-gray-300 text-gray-800 text-sm focus:outline-none shadow-sm"
              >
                <option value={1}>Expires in 1 day</option>
                <option value={7}>Expires in 7 days</option>
                <option value={30}>Expires in 30 days</option>
              </select>
              <button
                type="submit"
                disabled={isInviting}
                className="flex-1 flex items-center justify-center space-x-1 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-medium text-sm transition-colors shadow-sm disabled:opacity-50"
              >
                {isInviting ? <Loader2 className="w-4 h-4 animate-spin" /> : <UserPlus className="w-4 h-4" />}
                <span>Invite</span>
              </button>
            </div>
          </form>

          {/* Invitations List */}
          <div className="divide-y divide-gray-200 border-t border-gray-200 pt-3">
            {isLoadingInvitations ? (
              <div className="py-4 text-center text-xs text-gray-500">
                <Loader2 className="w-4 h-4 animate-spin inline mr-1 text-indigo-600" />
                Loading invitations...
              </div>
            ) : invitations.length === 0 ? (
              <div className="py-6 text-center text-xs text-gray-500">
                No active invitations. Use the form above to invite users.
              </div>
            ) : (
              invitations.map((inv) => (
                <div key={inv._id} className="py-3 flex items-center justify-between text-sm">
                  <div className="space-y-0.5">
                    <div className="flex items-center space-x-2">
                      <span className="text-gray-900 font-medium">{inv.email}</span>
                      <span
                        className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                          inv.status === 'PENDING'
                            ? 'bg-amber-50 text-amber-700 border border-amber-200'
                            : inv.status === 'ACCEPTED'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-gray-100 text-gray-600 border border-gray-200'
                        }`}
                      >
                        {inv.status}
                      </span>
                    </div>
                    <div className="flex items-center space-x-2 text-xs text-gray-500">
                      <Clock className="w-3.5 h-3.5 text-gray-400" />
                      <span>Expires {new Date(inv.expiresAt).toLocaleDateString()}</span>
                      <span>•</span>
                      <span className="font-mono text-gray-500">Token: {inv.token.slice(0, 10)}...</span>
                    </div>
                  </div>
                  {inv.status === 'PENDING' && (
                    <button
                      type="button"
                      onClick={() => handleRevokeInvitation(inv._id)}
                      className="px-3 py-1 rounded-lg border border-gray-300 hover:border-red-300 hover:bg-red-50 text-gray-600 hover:text-red-700 text-xs font-medium transition-colors shadow-sm"
                    >
                      Revoke
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};
export default ApplicationAccessPolicyManager;
