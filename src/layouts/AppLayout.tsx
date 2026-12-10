import React, { useState } from 'react';
import { Outlet, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  ShieldCheck,
  LayoutDashboard,
  Building2,
  KeyRound,
  Users,
  History,
  BookOpen,
  Settings,
  LogOut,
  ChevronDown,
  PlusCircle,
} from 'lucide-react';
import { useAuth } from '../features/authentication/context/AuthContext';
import { useWorkspace } from '../features/organizations/context/WorkspaceContext';
import { CreateOrganizationModal } from '../features/organizations/components/CreateOrganizationModal';

export const AppLayout: React.FC = () => {
  const { user, logout } = useAuth();
  const { organizations, currentOrganization, currentRole, switchOrganization } = useWorkspace();
  const location = useLocation();
  const navigate = useNavigate();

  const [showOrgDropdown, setShowOrgDropdown] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const navItems = [
    {
      name: 'Dashboard',
      path: '/dashboard',
      icon: LayoutDashboard,
      isActive: location.pathname === '/dashboard',
    },
    {
      name: 'Applications',
      path: '/applications',
      icon: KeyRound,
      isActive: location.pathname.startsWith('/applications'),
    },
    {
      name: 'Members',
      path: '/members',
      icon: Users,
      isActive:
        location.pathname.startsWith('/members') ||
        location.pathname.includes('/members'),
    },
    {
      name: 'Audit Logs',
      path: '/audit-logs',
      icon: History,
      isActive:
        location.pathname.startsWith('/audit-logs') ||
        location.pathname.startsWith('/audit'),
    },
    {
      name: 'Integration Guide',
      path: '/integration-guide',
      icon: BookOpen,
      isActive: location.pathname.startsWith('/integration-guide'),
    },
    {
      name: 'Settings',
      path: '/settings/security',
      icon: Settings,
      isActive: location.pathname.startsWith('/settings'),
    },
  ];

  const displayName =
    user?.displayName ||
    [user?.firstName, user?.lastName].filter(Boolean).join(' ') ||
    user?.username ||
    user?.email?.split('@')[0] ||
    'User';

  const userIdentifier = user?.email || user?.username || '';
  const initial = (displayName[0] || 'U').toUpperCase();

  return (
    <div className="h-screen w-screen overflow-hidden bg-gray-50 flex">
      {/* Sidebar: Occupies complete screen height (100vh) */}
      <aside
        aria-label="Sidebar Navigation"
        className="w-64 bg-white border-r border-gray-200 flex flex-col justify-between p-4 shrink-0 h-full overflow-hidden"
      >
        <div className="flex flex-col space-y-4 overflow-hidden">
          {/* Brand header */}
          <div className="flex items-center space-x-3 px-2 py-1">
            <div className="w-9 h-9 bg-emerald-600 rounded-xl flex items-center justify-center text-white shadow-sm shadow-emerald-200 shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <span className="font-bold text-gray-900 text-lg tracking-tight">Alethia</span>
              <p className="text-[10px] font-semibold text-emerald-700 uppercase tracking-wider">
                IAM Console
              </p>
            </div>
          </div>

          {/* Alexandria-style Active Workspace Selector */}
          <div className="pt-2 pb-2 border-y border-gray-100">
            <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block mb-1.5 px-1">
              Active Workspace
            </label>
            <div className="relative">
              <button
                type="button"
                id="workspace-switcher-button"
                aria-label="Switch Active Workspace"
                onClick={() => setShowOrgDropdown(!showOrgDropdown)}
                className="w-full flex items-center justify-between p-2 rounded-xl bg-gray-50 border border-gray-200 hover:bg-gray-100 text-left transition shadow-sm"
              >
                <div className="flex items-center space-x-2.5 truncate">
                  <div className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                    <Building2 className="w-3.5 h-3.5" />
                  </div>
                  <div className="truncate">
                    <div className="text-xs font-bold text-gray-900 truncate">
                      {currentOrganization?.name || 'Workspace'}
                    </div>
                    <div className="text-[10px] text-gray-500 font-medium capitalize">
                      {currentRole ? `${currentRole.toLowerCase()} • ` : ''}
                      /{currentOrganization?.slug || 'tenant'}
                    </div>
                  </div>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-gray-400 shrink-0 ml-1" />
              </button>

              {showOrgDropdown && (
                <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-2xl shadow-xl py-1.5 z-50 border border-gray-200">
                  <div className="max-h-48 overflow-y-auto">
                    {organizations.map((item) => {
                      const isSelected = item.organization.id === currentOrganization?.id;
                      return (
                        <button
                          key={item.organization.id}
                          type="button"
                          onClick={() => {
                            switchOrganization(item.organization.slug);
                            setShowOrgDropdown(false);
                          }}
                          className={`w-full text-left px-3 py-2 text-xs flex items-center justify-between hover:bg-gray-50 transition ${
                            isSelected
                              ? 'bg-emerald-50 text-emerald-800 font-bold'
                              : 'text-gray-700'
                          }`}
                        >
                          <span className="truncate">{item.organization.name}</span>
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-gray-100 text-gray-600 ml-2 font-mono border border-gray-200">
                            {item.role}
                          </span>
                        </button>
                      );
                    })}
                    {organizations.length === 0 && (
                      <div className="px-3 py-2 text-xs text-gray-400 text-center">
                        No organizations found
                      </div>
                    )}
                  </div>
                  <div className="border-t border-gray-100 mt-1 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setShowOrgDropdown(false);
                        setShowCreateModal(true);
                      }}
                      className="w-full text-left px-3 py-2 text-xs text-emerald-700 hover:bg-emerald-50 flex items-center space-x-2 font-semibold"
                    >
                      <PlusCircle className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Create Organization</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Navigation Menu */}
          <div className="flex-1 overflow-y-auto pr-1">
            <div className="px-2 mb-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
                Menu
              </p>
            </div>

            <nav className="space-y-1" aria-label="Main Navigation">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = item.isActive;
                return (
                  <NavLink
                    key={item.name}
                    to={item.path}
                    className={`flex items-center space-x-3 px-3 py-2 rounded-xl text-xs font-medium transition-all ${
                      active
                        ? 'bg-emerald-50 text-emerald-800 font-bold shadow-sm shadow-emerald-50'
                        : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100/80'
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 ${
                        active ? 'text-emerald-700' : 'text-gray-400 group-hover:text-gray-600'
                      }`}
                    />
                    <span>{item.name}</span>
                  </NavLink>
                );
              })}
            </nav>
          </div>
        </div>

        {/* User profile & Logout pinned at bottom of sidebar within viewport (Alexandria style) */}
        <div className="pt-3 border-t border-gray-100 shrink-0">
          <div className="flex items-center justify-between p-2 rounded-2xl bg-gray-50 border border-gray-200">
            <div className="flex items-center space-x-2.5 truncate mr-2">
              <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-800 font-bold text-xs flex items-center justify-center border border-emerald-200 shrink-0">
                {initial}
              </div>
              <div className="truncate">
                <div className="text-xs font-semibold text-gray-900 truncate" title={displayName}>
                  {displayName}
                </div>
                <div className="text-[10px] text-gray-500 truncate" title={userIdentifier}>
                  {userIdentifier}
                </div>
              </div>
            </div>
            {/* Gray Logout Button inside user card */}
            <button
              type="button"
              onClick={handleLogout}
              title="Sign Out"
              aria-label="Sign Out"
              className="p-1.5 text-gray-400 hover:text-red-600 bg-white hover:bg-red-50 border border-gray-200 hover:border-red-200 rounded-xl transition shadow-xs shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Column */}
      <div className="flex-1 flex flex-col h-full min-w-0 overflow-hidden">
        {/* Static Header: Fixed at top of main area, does not change, contains Alethia */}
        <header className="bg-white border-b border-gray-200 h-16 flex-shrink-0 z-10 px-6 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <span className="font-bold text-gray-900 text-xl tracking-tight">Alethia</span>
            <span className="hidden sm:inline-flex text-[11px] font-semibold px-2 py-0.5 bg-emerald-50 text-emerald-700 rounded-full border border-emerald-200 uppercase tracking-wider">
              Identity & Access Management
            </span>
          </div>

          <div className="flex items-center space-x-3">
            <div className="hidden md:flex items-center space-x-2 text-xs text-gray-500 font-medium">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>Production Console</span>
            </div>
          </div>
        </header>

        {/* Scrollable Main Content Area */}
        <main className="flex-1 h-full overflow-y-auto bg-gray-50 min-w-0">
          <Outlet />
        </main>
      </div>

      {/* Alexandria-style Create Organization Modal */}
      <CreateOrganizationModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
      />
    </div>
  );
};
