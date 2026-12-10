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
  Copy,
  Check,
  Link2,
  Info,
} from 'lucide-react';
import {
  getAccessPolicy,
  updateAccessPolicy,
  listInvitations,
  createInvitation,
  revokeInvitation,
  ApplicationInvitationDto,
} from '../services/applicationPolicyService';
import { getApplication, getRedirectUris } from '../services/applicationService';
import { ApiClientError } from '../../../services/apiClient';

export interface ApplicationAccessPolicyManagerProps {
  applicationId: string;
  clientId?: string;
  appName?: string;
}

export const ApplicationAccessPolicyManager: React.FC<ApplicationAccessPolicyManagerProps> = ({
  applicationId,
  clientId,
  appName,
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

  // App & Redirect URI config for generating invitation URLs
  const [actualClientId, setActualClientId] = useState<string>(clientId || '');
  const [actualAppName, setActualAppName] = useState<string>(appName || 'Application');
  const [registeredRedirectUris, setRegisteredRedirectUris] = useState<string[]>([]);
  const [selectedRedirectUri, setSelectedRedirectUri] = useState<string>('');
  const [customRedirectUri, setCustomRedirectUri] = useState<string>('');
  const [isCustomRedirect, setIsCustomRedirect] = useState<boolean>(false);

  // Success / Generated Invite banner state
  const [lastCreatedInvitation, setLastCreatedInvitation] = useState<{
    invitation: ApplicationInvitationDto;
    url: string;
    redirectUri: string;
  } | null>(null);
  const [copiedLink, setCopiedLink] = useState<string | null>(null);
  const [expandedInviteId, setExpandedInviteId] = useState<string | null>(null);

  // Component lifecycle & feedback states
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    loadPolicy();
    loadInvitations();
    loadApplicationConfig();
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

  const loadApplicationConfig = async () => {
    try {
      if (!clientId) {
        const appRes = await getApplication(applicationId);
        if (appRes.data?.application) {
          setActualClientId(appRes.data.application.clientId);
          setActualAppName(appRes.data.application.name);
        }
      }
      const urisRes = await getRedirectUris(applicationId);
      if (urisRes.data?.redirectUris) {
        const uris = urisRes.data.redirectUris.map((u) => u.uri);
        setRegisteredRedirectUris(uris);
        if (uris.length > 0 && !selectedRedirectUri) {
          setSelectedRedirectUri(uris[0]);
        }
      }
    } catch {
      // Non-fatal
    }
  };

  const getEffectiveRedirectUri = () => {
    if (isCustomRedirect) {
      return customRedirectUri.trim();
    }
    return selectedRedirectUri || registeredRedirectUris[0] || '';
  };

  const buildInvitationUrl = (token: string, email: string, redirectUriOverride?: string) => {
    const origin = window.location.origin;
    const effectiveRedirectUri =
      redirectUriOverride !== undefined ? redirectUriOverride : getEffectiveRedirectUri();

    const params = new URLSearchParams();
    if (actualClientId) params.set('client_id', actualClientId);
    if (effectiveRedirectUri) params.set('redirect_uri', effectiveRedirectUri);
    params.set('response_type', 'code');
    params.set('scope', 'openid profile email');
    params.set('invitation_token', token);
    if (email) params.set('email', email);
    params.set('mode', 'signup');

    return `${origin}/oauth/authorize?${params.toString()}`;
  };

  const handleCopy = async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedLink(id);
      setTimeout(() => setCopiedLink(null), 2500);
    } catch {
      // Fallback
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
        const newInv = res.data;
        setInvitations([newInv, ...invitations]);
        const effRedirectUri = getEffectiveRedirectUri();
        const fullUrl = buildInvitationUrl(newInv.token, newInv.email, effRedirectUri);
        setLastCreatedInvitation({
          invitation: newInv,
          url: fullUrl,
          redirectUri: effRedirectUri,
        });
        setInviteEmail('');
        setSuccessMessage(`Invitation sent to ${newInv.email}`);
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
              {policyType === 'PUBLIC' && (
                <span className="w-2.5 h-2.5 rounded-full bg-indigo-600" />
              )}
            </div>
            <h3 className="font-semibold text-gray-900 text-sm mb-1">Public Access</h3>
            <p className="text-xs text-gray-500 leading-relaxed">
              Anyone with an Alethia account can authenticate and be automatically provisioned.
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-gray-100 flex items-center text-[11px] font-medium text-emerald-700">
            <Sparkles className="w-3.5 h-3.5 mr-1" />
            Automatic Just-In-Time Provisioning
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
              {policyType === 'INVITE_ONLY' && (
                <span className="w-2.5 h-2.5 rounded-full bg-indigo-600" />
              )}
            </div>
            <h3 className="font-semibold text-gray-900 text-sm mb-1">Invite Only</h3>
            <p className="text-xs text-gray-500 leading-relaxed">
              Only users with an active application invitation token can sign up and access.
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-gray-100 flex items-center text-[11px] font-medium text-amber-700">
            <Lock className="w-3.5 h-3.5 mr-1" />
            Restricted to Invited Users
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
                <Shield className="w-4 h-4" />
              </div>
              {policyType === 'DOMAIN_RESTRICTED' && (
                <span className="w-2.5 h-2.5 rounded-full bg-indigo-600" />
              )}
            </div>
            <h3 className="font-semibold text-gray-900 text-sm mb-1">Domain Restricted</h3>
            <p className="text-xs text-gray-500 leading-relaxed">
              Users must authenticate with an email matching an authorized organization domain.
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-gray-100 flex items-center text-[11px] font-medium text-blue-700">
            <Shield className="w-3.5 h-3.5 mr-1" />
            Enforces Corporate Email Domains
          </div>
        </button>
      </div>

      {/* Domain Configuration (for DOMAIN_RESTRICTED) */}
      {policyType === 'DOMAIN_RESTRICTED' && (
        <div className="p-6 bg-gray-50 border border-gray-200 rounded-2xl space-y-4">
          <div>
            <h4 className="font-semibold text-gray-900 text-sm">Allowed Email Domains</h4>
            <p className="text-gray-500 text-xs mt-0.5">
              Users whose emails match these domains will be authorized automatically.
            </p>
          </div>

          {/* Add Domain Input */}
          <div className="flex gap-2">
            <input
              type="text"
              value={newDomainInput}
              onChange={(e) => setNewDomainInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddDomain();
                }
              }}
              placeholder="e.g. acme.com or partner.org"
              className="flex-1 px-3.5 py-2 rounded-xl bg-white border border-gray-300 text-gray-900 text-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-sm"
            />
            <button
              type="button"
              onClick={handleAddDomain}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-medium text-sm transition-colors shadow-sm flex items-center space-x-1"
            >
              <Plus className="w-4 h-4" />
              <span>Add Domain</span>
            </button>
          </div>

          {/* Domain Chips */}
          <div className="flex flex-wrap gap-2 pt-2">
            {allowedDomains.length === 0 ? (
              <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-xl">
                ⚠️ Warning: No domains are configured. No users will be able to sign in under domain restriction until at least one domain is added.
              </p>
            ) : (
              allowedDomains.map((domain) => (
                <span
                  key={domain}
                  className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-xl bg-white border border-gray-200 text-xs font-medium text-gray-800 shadow-sm"
                >
                  <span className="font-mono text-indigo-600 font-semibold">@{domain}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveDomain(domain)}
                    className="text-gray-400 hover:text-red-600 transition-colors p-0.5 rounded-full hover:bg-red-50"
                    title={`Remove ${domain}`}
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
      <div className="flex items-center justify-between pt-2 border-t border-gray-100">
        <p className="text-xs text-gray-500">
          {policyType === 'PUBLIC' && 'Anyone can access this application.'}
          {policyType === 'INVITE_ONLY' &&
            'Only users who hold an active invitation or pre-granted membership can access this application.'}
          {policyType === 'DOMAIN_RESTRICTED' &&
            `Access is strictly restricted to ${allowedDomains.length} allowed domain(s).`}
        </p>
        <button
          type="button"
          onClick={handleSavePolicy}
          disabled={isSaving}
          className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-medium text-sm transition-colors shadow-sm disabled:opacity-50 flex items-center space-x-2"
        >
          {isSaving && <Loader2 className="w-4 h-4 animate-spin" />}
          <span>Save Access Policy</span>
        </button>
      </div>

      {/* Application Invitations Section */}
      {policyType === 'INVITE_ONLY' && (
        <div className="p-6 bg-gray-50 border border-gray-200 rounded-2xl space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="font-semibold text-gray-900 text-base">Application Invitations</h4>
              <p className="text-gray-500 text-xs mt-0.5">
                Generate secure invitations for users to create a password and access {actualAppName}.
              </p>
            </div>
            <span className="text-xs px-2.5 py-1 rounded-full bg-white text-gray-600 border border-gray-200 font-medium">
              {invitations.length} Total
            </span>
          </div>

          {/* Prominent Generated Invitation Link Card */}
          {lastCreatedInvitation && (
            <div className="p-5 bg-gradient-to-br from-indigo-50/90 to-emerald-50/80 border-2 border-indigo-200/90 rounded-2xl space-y-4 shadow-sm animate-in fade-in duration-200">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2.5">
                  <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-sm">
                    <Check className="w-4 h-4" />
                  </div>
                  <div>
                    <h5 className="font-bold text-gray-900 text-sm">
                      Invitation Generated for {lastCreatedInvitation.invitation.email}
                    </h5>
                    <p className="text-xs text-gray-500">
                      Expires on {new Date(lastCreatedInvitation.invitation.expiresAt).toLocaleDateString()} &bull; Return target: <span className="font-mono text-gray-700 font-medium">{lastCreatedInvitation.redirectUri || 'Default Redirect URI'}</span>
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setLastCreatedInvitation(null)}
                  className="text-gray-400 hover:text-gray-600 text-xs font-semibold px-2 py-1 rounded-lg hover:bg-white/60 transition"
                >
                  Dismiss
                </button>
              </div>

              {/* Complete Invitation Link Input with Copy Button */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-gray-700 uppercase tracking-wider flex items-center space-x-1.5">
                    <Link2 className="w-3.5 h-3.5 text-indigo-600" />
                    <span>Complete Invitation URL</span>
                  </span>
                  <span className="text-gray-500 text-[11px]">Send this link to the user via email</span>
                </div>
                <div className="flex items-center space-x-2">
                  <div className="flex-1 bg-white border border-indigo-200 rounded-xl px-3.5 py-2.5 text-xs font-mono text-gray-800 break-all select-all shadow-inner overflow-x-auto">
                    {lastCreatedInvitation.url}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopy(lastCreatedInvitation.url, 'last-created-url')}
                    className={`flex items-center space-x-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold shadow-sm transition-all whitespace-nowrap ${
                      copiedLink === 'last-created-url'
                        ? 'bg-emerald-600 text-white'
                        : 'bg-indigo-600 hover:bg-indigo-700 text-white'
                    }`}
                  >
                    {copiedLink === 'last-created-url' ? (
                      <>
                        <Check className="w-4 h-4" />
                        <span>Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4" />
                        <span>Copy Link</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Helpful Explanatory Box */}
              <div className="p-3 bg-white/80 rounded-xl border border-indigo-100 text-xs text-gray-600 flex items-start space-x-2">
                <Info className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" />
                <div className="leading-relaxed">
                  <span className="font-semibold text-gray-800">Next Step: </span>
                  Paste this URL in your welcome email to the user. When they click it, they will arrive directly on Alethia's Create Password page with their invitation pre-filled. Once they create their password, Alethia provisions their application account and automatically redirects them back to <code className="bg-indigo-50 text-indigo-700 px-1 py-0.5 rounded font-mono font-medium">{lastCreatedInvitation.redirectUri || 'your application callback'}</code> with the OAuth authorization code.
                </div>
              </div>
            </div>
          )}

          {/* Create Invite Form */}
          <form onSubmit={handleCreateInvitation} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1">
                  Recipient Email
                </label>
                <input
                  type="email"
                  required
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="collaborator@example.com"
                  className="w-full px-3.5 py-2 rounded-xl bg-white border border-gray-300 text-gray-900 text-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1">
                  Expiration
                </label>
                <select
                  value={inviteExpiryDays}
                  onChange={(e) => setInviteExpiryDays(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-white border border-gray-300 text-gray-800 text-sm focus:outline-none shadow-sm"
                >
                  <option value={1}>Expires in 1 day</option>
                  <option value={7}>Expires in 7 days</option>
                  <option value={30}>Expires in 30 days</option>
                </select>
              </div>
            </div>

            {/* Redirect URI configuration */}
            <div className="p-3.5 bg-white border border-gray-200 rounded-xl space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-gray-700 uppercase tracking-wider flex items-center space-x-1.5">
                  <Link2 className="w-3.5 h-3.5 text-indigo-600" />
                  <span>Redirect URI (Return Target)</span>
                </label>
                <span className="text-[11px] text-gray-500">
                  User redirects here after setting their password
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                <div className={isCustomRedirect ? 'md:col-span-1' : 'md:col-span-3'}>
                  <select
                    value={isCustomRedirect ? '__custom__' : selectedRedirectUri}
                    onChange={(e) => {
                      if (e.target.value === '__custom__') {
                        setIsCustomRedirect(true);
                        if (!customRedirectUri && selectedRedirectUri) {
                          setCustomRedirectUri(selectedRedirectUri);
                        }
                      } else {
                        setIsCustomRedirect(false);
                        setSelectedRedirectUri(e.target.value);
                      }
                    }}
                    className="w-full px-3 py-2 rounded-xl bg-gray-50 border border-gray-300 text-gray-800 text-sm focus:outline-none shadow-sm"
                  >
                    {registeredRedirectUris.map((uri) => (
                      <option key={uri} value={uri}>
                        {uri} (Registered)
                      </option>
                    ))}
                    <option value="__custom__">Custom Redirect URI...</option>
                  </select>
                </div>

                {isCustomRedirect && (
                  <div className="md:col-span-2">
                    <input
                      type="url"
                      value={customRedirectUri}
                      onChange={(e) => setCustomRedirectUri(e.target.value)}
                      placeholder="https://app.example.com/oauth/callback"
                      className="w-full px-3.5 py-2 rounded-xl bg-white border border-indigo-300 text-gray-900 text-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-sm"
                    />
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center justify-end">
              <button
                type="submit"
                disabled={isInviting || !inviteEmail.trim()}
                className="flex items-center justify-center space-x-1.5 px-5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-medium text-sm transition-colors shadow-sm disabled:opacity-50"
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
                <div key={inv._id} className="py-3.5 space-y-2">
                  <div className="flex items-center justify-between text-sm">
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

                    <div className="flex items-center space-x-2">
                      {inv.status === 'PENDING' && (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              handleCopy(buildInvitationUrl(inv.token, inv.email), `inv-url-${inv._id}`)
                            }
                            className={`inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg border text-xs font-medium transition shadow-sm ${
                              copiedLink === `inv-url-${inv._id}`
                                ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
                                : 'bg-white border-gray-300 hover:bg-gray-50 text-gray-700'
                            }`}
                            title="Copy complete invitation URL"
                          >
                            {copiedLink === `inv-url-${inv._id}` ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                                <span>Copied!</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5 text-gray-500" />
                                <span>Copy Link</span>
                              </>
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              setExpandedInviteId(expandedInviteId === inv._id ? null : inv._id)
                            }
                            className="px-2.5 py-1 rounded-lg border border-gray-200 hover:bg-gray-50 text-gray-600 text-xs font-medium transition"
                          >
                            {expandedInviteId === inv._id ? 'Hide URL' : 'View URL'}
                          </button>

                          <button
                            type="button"
                            onClick={() => handleRevokeInvitation(inv._id)}
                            className="px-2.5 py-1 rounded-lg border border-gray-300 hover:border-red-300 hover:bg-red-50 text-gray-600 hover:text-red-700 text-xs font-medium transition-colors shadow-sm"
                          >
                            Revoke
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Expanded Full URL Details */}
                  {expandedInviteId === inv._id && (
                    <div className="mt-2 p-3 bg-gray-100/70 border border-gray-200 rounded-xl space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-gray-700 flex items-center space-x-1">
                          <Link2 className="w-3 h-3 text-indigo-600" />
                          <span>Complete Invitation URL</span>
                        </span>
                        <span className="text-gray-500 font-mono text-[11px]">
                          redirect_uri={getEffectiveRedirectUri() || '(default)'}
                        </span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <div className="flex-1 bg-white border border-gray-200 rounded-lg px-2.5 py-1.5 text-xs font-mono text-gray-800 break-all select-all">
                          {buildInvitationUrl(inv.token, inv.email)}
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            handleCopy(
                              buildInvitationUrl(inv.token, inv.email),
                              `inv-expanded-${inv._id}`,
                            )
                          }
                          className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium rounded-lg flex items-center space-x-1 transition shadow-sm whitespace-nowrap"
                        >
                          {copiedLink === `inv-expanded-${inv._id}` ? (
                            <>
                              <Check className="w-3.5 h-3.5" />
                              <span>Copied!</span>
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
