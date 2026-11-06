import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  UserPlus,
  Search,
  Crown,
  Trash2,
  AlertCircle,
  Loader2,
  Shield,
  X,
  Building2,
} from 'lucide-react';
import {
  getOrganization,
  getOrganizationMembers,
  addOrganizationMember,
  updateOrganizationMemberRole,
  removeOrganizationMember,
  OrganizationDto,
  OrganizationMemberItem,
  OrganizationMemberRole,
} from '../services/organizationService';
import { ApiClientError } from '../../../services/apiClient';

export const MembersPage: React.FC = () => {
  const { idOrSlug } = useParams<{ idOrSlug: string }>();

  const [org, setOrg] = useState<OrganizationDto | null>(null);
  const [currentUserRole, setCurrentUserRole] = useState<OrganizationMemberRole | null>(null);
  const [members, setMembers] = useState<OrganizationMemberItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');

  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Add Member Modal State
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [addEmail, setAddEmail] = useState('');
  const [addRole, setAddRole] = useState<'ADMIN' | 'DEVELOPER' | 'VIEWER'>('DEVELOPER');
  const [isSubmittingAdd, setIsSubmittingAdd] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);

  // Remove Member Modal State
  const [memberToRemove, setMemberToRemove] = useState<OrganizationMemberItem | null>(null);
  const [isRemoving, setIsRemoving] = useState(false);
  const [removeError, setRemoveError] = useState<string | null>(null);

  const canManageMembers = currentUserRole === 'OWNER' || currentUserRole === 'ADMIN';

  const fetchData = async () => {
    if (!idOrSlug) return;
    setIsLoading(true);
    setErrorMessage(null);

    try {
      const [orgRes, membersRes] = await Promise.all([
        getOrganization(idOrSlug),
        getOrganizationMembers(idOrSlug),
      ]);

      if (orgRes.data) {
        setOrg(orgRes.data.organization);
        setCurrentUserRole(orgRes.data.role);
      }
      if (membersRes.data) {
        setMembers(membersRes.data.members);
      }
    } catch (err) {
      if (err instanceof ApiClientError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Failed to load organization members. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [idOrSlug]);

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!idOrSlug) return;
    setAddError(null);

    if (!addEmail.trim()) {
      setAddError('Email address is required');
      return;
    }

    setIsSubmittingAdd(true);

    try {
      const res = await addOrganizationMember(idOrSlug, {
        email: addEmail.trim().toLowerCase(),
        role: addRole,
      });

      if (res.data?.member) {
        setMembers((prev) => [...prev, res.data!.member]);
        setIsAddModalOpen(false);
        setAddEmail('');
        setAddRole('DEVELOPER');
      }
    } catch (err) {
      if (err instanceof ApiClientError) {
        setAddError(err.message);
      } else {
        setAddError('Failed to add member. Please try again.');
      }
    } finally {
      setIsSubmittingAdd(false);
    }
  };

  const handleRoleChange = async (
    member: OrganizationMemberItem,
    newRole: 'ADMIN' | 'DEVELOPER' | 'VIEWER',
  ) => {
    if (!idOrSlug || member.role === 'OWNER') return;

    try {
      const res = await updateOrganizationMemberRole(idOrSlug, member.id, { role: newRole });
      if (res.data?.member) {
        setMembers((prev) =>
          prev.map((m) => (m.id === member.id ? { ...m, role: res.data!.member.role } : m)),
        );
      }
    } catch (err) {
      if (err instanceof ApiClientError) {
        alert(err.message);
      } else {
        alert('Failed to update member role');
      }
    }
  };

  const handleRemoveMember = async () => {
    if (!idOrSlug || !memberToRemove) return;
    setIsRemoving(true);
    setRemoveError(null);

    try {
      await removeOrganizationMember(idOrSlug, memberToRemove.id);
      setMembers((prev) => prev.filter((m) => m.id !== memberToRemove.id));
      setMemberToRemove(null);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setRemoveError(err.message);
      } else {
        setRemoveError('Failed to remove member. Please try again.');
      }
    } finally {
      setIsRemoving(false);
    }
  };

  const filteredMembers = members.filter((m) => {
    const q = searchQuery.toLowerCase();
    return (
      m.user.email.toLowerCase().includes(q) ||
      m.user.displayName.toLowerCase().includes(q) ||
      m.role.toLowerCase().includes(q)
    );
  });

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Top Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <Link
              to={`/organizations/${idOrSlug}`}
              className="p-2 rounded-xl text-gray-500 hover:text-gray-900 hover:bg-gray-100 transition-colors"
              title="Back to Dashboard"
            >
              <ArrowLeft className="w-5 h-5" />
            </Link>

            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-green-600 rounded-xl flex items-center justify-center text-white shadow-md shadow-green-100">
                <Building2 className="w-5 h-5" />
              </div>
              <div>
                <h1 className="font-bold text-gray-900 text-base leading-none">
                  {org?.name || 'Organization Workspace'}
                </h1>
                <p className="text-xs font-mono text-gray-400 mt-0.5">
                  /{org?.slug || idOrSlug} / members
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            <Link
              to={`/organizations/${idOrSlug}`}
              className="text-xs font-medium text-gray-600 hover:text-gray-900 bg-gray-50 hover:bg-gray-100 border border-gray-200 px-3 py-1.5 rounded-xl transition-colors"
            >
              Back to Overview
            </Link>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Page Title & Add Member Action */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Organization Members</h2>
            <p className="text-sm text-gray-500 mt-0.5">
              Manage member roles and role-based access control (RBAC) permissions.
            </p>
          </div>

          {canManageMembers && (
            <button
              onClick={() => {
                setAddError(null);
                setAddEmail('');
                setAddRole('DEVELOPER');
                setIsAddModalOpen(true);
              }}
              className="inline-flex items-center px-4 py-2.5 bg-green-600 hover:bg-green-700 text-white font-medium text-sm rounded-xl transition-all shadow-md shadow-green-200"
            >
              <UserPlus className="w-4 h-4 mr-2" />
              Add Member
            </button>
          )}
        </div>

        {/* Global Error Banner */}
        {errorMessage && (
          <div className="p-4 bg-red-50 border border-red-200 rounded-2xl text-sm text-red-700 flex items-start space-x-2">
            <AlertCircle className="w-5 h-5 flex-shrink-0 text-red-500 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Loading State */}
        {isLoading && (
          <div className="flex flex-col items-center justify-center py-20 space-y-3">
            <Loader2 className="w-8 h-8 animate-spin text-green-600" />
            <p className="text-sm text-gray-500">Loading organization members...</p>
          </div>
        )}

        {/* Content Table Card */}
        {!isLoading && !errorMessage && (
          <div className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden">
            {/* Search Filter Header */}
            <div className="p-4 border-b border-gray-100 flex items-center justify-between">
              <div className="relative w-full max-w-xs">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search members..."
                  className="w-full pl-9 pr-3.5 py-1.5 text-xs rounded-xl border border-gray-200 bg-gray-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-green-100 focus:border-green-600 transition-all"
                />
              </div>
              <div className="text-xs text-gray-500 font-medium">
                {filteredMembers.length} {filteredMembers.length === 1 ? 'member' : 'members'}
              </div>
            </div>

            {/* Members List Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-gray-50 text-[11px] font-semibold text-gray-500 uppercase tracking-wider border-b border-gray-200">
                  <tr>
                    <th className="px-6 py-3.5">User</th>
                    <th className="px-6 py-3.5">Role</th>
                    <th className="px-6 py-3.5">Joined</th>
                    <th className="px-6 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredMembers.map((member) => {
                    const isOwner = member.role === 'OWNER';
                    const initials = member.user.displayName
                      ? member.user.displayName
                          .split(' ')
                          .map((n) => n[0])
                          .join('')
                          .toUpperCase()
                          .substring(0, 2)
                      : member.user.email.substring(0, 2).toUpperCase();

                    return (
                      <tr key={member.id} className="hover:bg-gray-50/50 transition-colors">
                        <td className="px-6 py-4">
                          <div className="flex items-center space-x-3">
                            <div className="w-9 h-9 bg-gray-100 text-gray-700 font-bold text-xs rounded-xl flex items-center justify-center border border-gray-200 flex-shrink-0">
                              {initials}
                            </div>
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-gray-900 truncate">
                                {member.user.displayName}
                              </p>
                              <p className="text-xs text-gray-500 truncate">{member.user.email}</p>
                            </div>
                          </div>
                        </td>

                        <td className="px-6 py-4">
                          {isOwner ? (
                            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              <Crown className="w-3 h-3 mr-1 text-emerald-600" />
                              Owner
                            </span>
                          ) : canManageMembers ? (
                            <select
                              value={member.role}
                              onChange={(e) =>
                                handleRoleChange(
                                  member,
                                  e.target.value as 'ADMIN' | 'DEVELOPER' | 'VIEWER',
                                )
                              }
                              className="text-xs font-medium rounded-lg border border-gray-200 bg-white px-2.5 py-1 text-gray-700 focus:outline-none focus:ring-2 focus:ring-green-100 focus:border-green-600"
                            >
                              <option value="ADMIN">Admin</option>
                              <option value="DEVELOPER">Developer</option>
                              <option value="VIEWER">Viewer</option>
                            </select>
                          ) : (
                            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-700">
                              {member.role}
                            </span>
                          )}
                        </td>

                        <td className="px-6 py-4 text-xs text-gray-500">
                          {new Date(member.createdAt).toLocaleDateString(undefined, {
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric',
                          })}
                        </td>

                        <td className="px-6 py-4 text-right">
                          {!isOwner && canManageMembers ? (
                            <button
                              onClick={() => {
                                setRemoveError(null);
                                setMemberToRemove(member);
                              }}
                              className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                              title="Remove Member"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          ) : isOwner ? (
                            <span className="text-[11px] text-gray-400 font-mono">Protected</span>
                          ) : null}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              {filteredMembers.length === 0 && (
                <div className="py-12 text-center text-sm text-gray-500">
                  No members matched your search query.
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      {/* Add Member Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-gray-100 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div className="flex items-center space-x-2">
                <div className="p-2 bg-green-50 text-green-600 rounded-xl">
                  <UserPlus className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-gray-900">Add Organization Member</h3>
              </div>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {addError && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-start space-x-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5 text-red-500" />
                <span>{addError}</span>
              </div>
            )}

            <form onSubmit={handleAddMember} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
                  Alethia Account Email <span className="text-red-500">*</span>
                </label>
                <input
                  type="email"
                  value={addEmail}
                  onChange={(e) => setAddEmail(e.target.value)}
                  placeholder="developer@example.com"
                  disabled={isSubmittingAdd}
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-gray-200 bg-gray-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-green-100 focus:border-green-600 transition-all"
                />
                <p className="text-[11px] text-gray-500 mt-1">
                  The user must already have a registered Alethia account.
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
                  Assigned RBAC Role
                </label>
                <select
                  value={addRole}
                  onChange={(e) =>
                    setAddRole(e.target.value as 'ADMIN' | 'DEVELOPER' | 'VIEWER')
                  }
                  disabled={isSubmittingAdd}
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-gray-200 bg-gray-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-green-100 focus:border-green-600 transition-all"
                >
                  <option value="DEVELOPER">Developer (Manage applications & credentials)</option>
                  <option value="ADMIN">Admin (Manage members, applications & settings)</option>
                  <option value="VIEWER">Viewer (Read-only access)</option>
                </select>
              </div>

              <div className="flex items-center justify-end space-x-3 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  disabled={isSubmittingAdd}
                  className="px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 rounded-xl transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingAdd}
                  className="px-4 py-2 text-sm font-medium text-white bg-green-600 hover:bg-green-700 rounded-xl transition-all shadow-md shadow-green-200 flex items-center space-x-2"
                >
                  {isSubmittingAdd ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Adding...</span>
                    </>
                  ) : (
                    <span>Add Member</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Remove Member Confirmation Dialog */}
      {memberToRemove && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-gray-100 space-y-4">
            <div className="w-12 h-12 bg-red-50 text-red-600 rounded-full flex items-center justify-center mx-auto mb-2">
              <Shield className="w-6 h-6" />
            </div>

            <div className="text-center">
              <h3 className="text-base font-bold text-gray-900">Remove Member</h3>
              <p className="text-xs text-gray-500 mt-1">
                Are you sure you want to remove{' '}
                <span className="font-semibold text-gray-800">
                  {memberToRemove.user.displayName || memberToRemove.user.email}
                </span>{' '}
                from this organization?
              </p>
              <p className="text-[11px] text-red-600 bg-red-50 p-2 rounded-lg mt-2 font-medium">
                They will immediately lose access to all resources within this workspace.
              </p>
            </div>

            {removeError && (
              <div className="p-2.5 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700">
                {removeError}
              </div>
            )}

            <div className="flex items-center space-x-3 pt-2">
              <button
                type="button"
                onClick={() => setMemberToRemove(null)}
                disabled={isRemoving}
                className="w-1/2 py-2 px-3 border border-gray-300 hover:bg-gray-50 text-gray-700 font-medium text-xs rounded-xl transition-all"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleRemoveMember}
                disabled={isRemoving}
                className="w-1/2 py-2 px-3 bg-red-600 hover:bg-red-700 text-white font-medium text-xs rounded-xl transition-all flex items-center justify-center space-x-1.5 shadow-md shadow-red-200"
              >
                {isRemoving ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Removing...</span>
                  </>
                ) : (
                  <span>Remove Member</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
