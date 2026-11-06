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
      // Ignored non-fatal error for invitations
    } finally {
      setIsLoadingInvitations(false);
    }
  };

  const handleAddDomain = () => {
    let raw = newDomainInput.trim().toLowerCase();
    if (!raw) return;

    // Normalization helper (matches backend DomainPolicyService)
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
      <div className="flex items-center justify-center p-12 text-slate-400">
        <Loader2 className="w-6 h-6 animate-spin mr-2" />
        <span>Loading access policy...</span>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Messages */}
      {successMessage && (
        <div className="p-4 rounded-xl bg-emerald-950/40 border border-emerald-500/30 text-emerald-200 text-sm flex items-center space-x-2">
          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
          <span>{successMessage}</span>
        </div>
      )}
      {errorMessage && (
        <div className="p-4 rounded-xl bg-red-950/40 border border-red-500/30 text-red-200 text-sm flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Policy Selection Cards */}
      <div className="space-y-4">
        <div>
          <h3 className="text-lg font-semibold text-white">Application Access Policy</h3>
          <p className="text-slate-400 text-sm">
            Control which users are eligible to sign in and be automatically provisioned for this application.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Public Access */}
          <button
            type="button"
            onClick={() => setPolicyType('PUBLIC')}
            className={`p-5 rounded-2xl border text-left transition-all flex flex-col justify-between ${
              policyType === 'PUBLIC'
                ? 'bg-indigo-950/30 border-indigo-500 ring-2 ring-indigo-500/20'
                : 'bg-slate-900 border-slate-800 hover:border-slate-700'
            }`}
          >
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-950/60 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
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
              <h4 className="font-semibold text-white text-base">Public Access</h4>
              <p className="text-slate-400 text-xs mt-1.5 leading-relaxed">
                Any authenticated Alethia user can access this application. First-time users are provisioned automatically.
              </p>
            </div>
            <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center text-xs text-emerald-400 font-medium">
              <Sparkles className="w-3.5 h-3.5 mr-1" />
              <span>Recommended for general apps</span>
            </div>
          </button>

          {/* Invite Only */}
          <button
            type="button"
            onClick={() => setPolicyType('INVITE_ONLY')}
            className={`p-5 rounded-2xl border text-left transition-all flex flex-col justify-between ${
              policyType === 'INVITE_ONLY'
                ? 'bg-indigo-950/30 border-indigo-500 ring-2 ring-indigo-500/20'
                : 'bg-slate-900 border-slate-800 hover:border-slate-700'
            }`}
          >
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="w-10 h-10 rounded-xl bg-amber-950/60 border border-amber-500/30 flex items-center justify-center text-amber-400">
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
              <h4 className="font-semibold text-white text-base">Invite Only</h4>
              <p className="text-slate-400 text-xs mt-1.5 leading-relaxed">
                Only users who hold an active invitation or pre-granted membership can access this application.
              </p>
            </div>
            <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center text-xs text-amber-400 font-medium">
              <Lock className="w-3.5 h-3.5 mr-1" />
              <span>Restricted membership</span>
            </div>
          </button>

          {/* Domain Restricted */}
          <button
            type="button"
            onClick={() => setPolicyType('DOMAIN_RESTRICTED')}
            className={`p-5 rounded-2xl border text-left transition-all flex flex-col justify-between ${
              policyType === 'DOMAIN_RESTRICTED'
                ? 'bg-indigo-950/30 border-indigo-500 ring-2 ring-indigo-500/20'
                : 'bg-slate-900 border-slate-800 hover:border-slate-700'
            }`}
          >
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="w-10 h-10 rounded-xl bg-blue-950/60 border border-blue-500/30 flex items-center justify-center text-blue-400">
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
              <h4 className="font-semibold text-white text-base">Domain Restricted</h4>
              <p className="text-slate-400 text-xs mt-1.5 leading-relaxed">
                Access is restricted to users whose verified email domain belongs to the configured whitelist.
              </p>
            </div>
            <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center text-xs text-blue-400 font-medium">
              <Shield className="w-3.5 h-3.5 mr-1" />
              <span>Corporate & internal apps</span>
            </div>
          </button>
        </div>
      </div>

      {/* Domain Configuration (Only shown when DOMAIN_RESTRICTED) */}
      {policyType === 'DOMAIN_RESTRICTED' && (
        <div className="p-6 bg-slate-900 border border-slate-800 rounded-2xl space-y-4">
          <div>
            <h4 className="font-semibold text-white text-base">Authorized Email Domains</h4>
            <p className="text-slate-400 text-xs mt-1">
              Specify the exact domains permitted to sign in (e.g., <code className="text-indigo-400 font-mono">company.com</code>).
            </p>
          </div>

          <div className="flex items-center space-x-2">
            <input
              type="text"
              value={newDomainInput}
              onChange={(e) => setNewDomainInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddDomain())}
              placeholder="e.g. acme.com or @acme.com"
              className="flex-1 px-4 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white text-sm placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
            />
            <button
              type="button"
              onClick={handleAddDomain}
              className="flex items-center space-x-1 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-sm transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Add Domain</span>
            </button>
          </div>

          {/* Chips */}
          <div className="flex flex-wrap gap-2 pt-2">
            {allowedDomains.length === 0 ? (
              <p className="text-xs text-amber-400/90 italic">
                No domains configured. Users will not be able to log in until at least one domain is added.
              </p>
            ) : (
              allowedDomains.map((domain) => (
                <span
                  key={domain}
                  className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-slate-800 border border-slate-700 text-slate-200 text-xs font-mono"
                >
                  <span>@{domain}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveDomain(domain)}
                    className="text-slate-400 hover:text-red-400 transition-colors"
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
          className="flex items-center space-x-2 px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm transition-all duration-150 shadow-lg shadow-indigo-600/20 disabled:opacity-50"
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
        <div className="p-6 bg-slate-900 border border-slate-800 rounded-2xl space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="font-semibold text-white text-base">Application Invitations</h4>
              <p className="text-slate-400 text-xs mt-1">
                Generate invitations for external users to access this application.
              </p>
            </div>
            <span className="text-xs px-2.5 py-1 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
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
                className="w-full px-4 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white text-sm placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
              />
            </div>
            <div className="flex items-center space-x-2">
              <select
                value={inviteExpiryDays}
                onChange={(e) => setInviteExpiryDays(Number(e.target.value))}
                className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white text-sm focus:outline-none"
              >
                <option value={1}>Expires in 1 day</option>
                <option value={7}>Expires in 7 days</option>
                <option value={30}>Expires in 30 days</option>
              </select>
              <button
                type="submit"
                disabled={isInviting}
                className="flex-1 flex items-center justify-center space-x-1 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-medium text-sm transition-colors disabled:opacity-50"
              >
                {isInviting ? <Loader2 className="w-4 h-4 animate-spin" /> : <UserPlus className="w-4 h-4" />}
                <span>Invite</span>
              </button>
            </div>
          </form>

          {/* Invitations List */}
          <div className="divide-y divide-slate-800 border-t border-slate-800 pt-4">
            {isLoadingInvitations ? (
              <div className="py-4 text-center text-xs text-slate-500">
                <Loader2 className="w-4 h-4 animate-spin inline mr-1" />
                Loading invitations...
              </div>
            ) : invitations.length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-500">
                No active invitations. Use the form above to invite users.
              </div>
            ) : (
              invitations.map((inv) => (
                <div key={inv._id} className="py-3 flex items-center justify-between text-sm">
                  <div className="space-y-0.5">
                    <div className="flex items-center space-x-2">
                      <span className="text-white font-medium">{inv.email}</span>
                      <span
                        className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                          inv.status === 'PENDING'
                            ? 'bg-amber-950/60 text-amber-400 border border-amber-500/30'
                            : inv.status === 'ACCEPTED'
                            ? 'bg-emerald-950/60 text-emerald-400 border border-emerald-500/30'
                            : 'bg-slate-800 text-slate-400 border border-slate-700'
                        }`}
                      >
                        {inv.status}
                      </span>
                    </div>
                    <div className="flex items-center space-x-2 text-xs text-slate-500">
                      <Clock className="w-3 h-3" />
                      <span>Expires {new Date(inv.expiresAt).toLocaleDateString()}</span>
                      <span>•</span>
                      <span className="font-mono text-slate-400">Token: {inv.token.slice(0, 10)}...</span>
                    </div>
                  </div>
                  {inv.status === 'PENDING' && (
                    <button
                      type="button"
                      onClick={() => handleRevokeInvitation(inv._id)}
                      className="px-3 py-1 rounded-lg border border-slate-700 hover:border-red-500/50 hover:bg-red-950/20 text-slate-400 hover:text-red-400 text-xs transition-colors"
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
