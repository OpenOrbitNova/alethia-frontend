import { createBrowserRouter, Navigate } from 'react-router-dom';
import { AppLayout } from '../layouts/AppLayout';
import { RegisterPage } from '../features/authentication/pages/RegisterPage';
import { LoginPage } from '../features/authentication/pages/LoginPage';
import { DashboardPage } from '../features/dashboard/pages/DashboardPage';
import { MembersPage } from '../features/organizations/pages/MembersPage';
import { AuditLogsPage } from '../features/organizations/pages/AuditLogsPage';
import { ApplicationsListPage } from '../features/applications/pages/ApplicationsListPage';
import { IntegrationGuidePage } from '../features/applications/pages/IntegrationGuidePage';
import { CreateApplicationPage } from '../features/applications/pages/CreateApplicationPage';
import { ApplicationDetailPage } from '../features/applications/pages/ApplicationDetailPage';
import { AuthenticationPage } from '../features/applications/pages/AuthenticationPage';
import { RedirectUrisPage } from '../features/applications/pages/RedirectUrisPage';
import { AllowedOriginsPage } from '../features/applications/pages/AllowedOriginsPage';
import { ApplicationUsersPage } from '../features/applications/pages/ApplicationUsersPage';
import { HostedAuthorizationPage } from '../features/oauth/pages/HostedAuthorizationPage';
import { ActiveSessionsPage } from '../features/settings/pages/ActiveSessionsPage';
import { SecurityDashboardPage } from '../features/settings/pages/SecurityDashboardPage';
import { LoginHistoryPage } from '../features/settings/pages/LoginHistoryPage';
import { ConnectedAccountsPage } from '../features/settings/pages/ConnectedAccountsPage';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <Navigate to="/dashboard" replace />,
  },
  {
    element: <AppLayout />,
    children: [
      {
        path: '/dashboard',
        element: <DashboardPage />,
      },
      {
        path: '/applications',
        element: <ApplicationsListPage />,
      },
      {
        path: '/members',
        element: <MembersPage />,
      },
      {
        path: '/audit-logs',
        element: <AuditLogsPage />,
      },
      {
        path: '/audit',
        element: <Navigate to="/audit-logs" replace />,
      },
      {
        path: '/integration-guide',
        element: <IntegrationGuidePage />,
      },
      {
        path: '/docs',
        element: <Navigate to="/integration-guide" replace />,
      },
      // Legacy organization routes redirect to dashboard or unified pages
      {
        path: '/organizations',
        element: <Navigate to="/dashboard" replace />,
      },
      {
        path: '/organizations/new',
        element: <Navigate to="/dashboard" replace />,
      },
      {
        path: '/organizations/:idOrSlug',
        element: <Navigate to="/dashboard" replace />,
      },
      {
        path: '/organizations/:idOrSlug/members',
        element: <MembersPage />,
      },
      {
        path: '/organizations/:idOrSlug/applications',
        element: <ApplicationsListPage />,
      },
      {
        path: '/organizations/:idOrSlug/applications/new',
        element: <CreateApplicationPage />,
      },
      {
        path: '/organizations/:idOrSlug/applications/:applicationId',
        element: <ApplicationDetailPage />,
      },
      {
        path: '/organizations/:idOrSlug/applications/:applicationId/authentication',
        element: <AuthenticationPage />,
      },
      {
        path: '/organizations/:idOrSlug/applications/:applicationId/redirect-uris',
        element: <RedirectUrisPage />,
      },
      {
        path: '/organizations/:idOrSlug/applications/:applicationId/allowed-origins',
        element: <AllowedOriginsPage />,
      },
      {
        path: '/organizations/:idOrSlug/applications/:applicationId/users',
        element: <ApplicationUsersPage />,
      },
      {
        path: '/settings',
        element: <Navigate to="/settings/security" replace />,
      },
      {
        path: '/settings/security',
        element: <SecurityDashboardPage />,
      },
      {
        path: '/settings/security/sessions',
        element: <ActiveSessionsPage />,
      },
      {
        path: '/settings/security/login-history',
        element: <LoginHistoryPage />,
      },
      {
        path: '/settings/security/connected-accounts',
        element: <ConnectedAccountsPage />,
      },
    ],
  },
  {
    path: '/register',
    element: <RegisterPage />,
  },
  {
    path: '/login',
    element: <LoginPage />,
  },
  {
    path: '/apps/:applicationId/login',
    element: <LoginPage />,
  },
  {
    path: '/oauth/authorize',
    element: <HostedAuthorizationPage />,
  },
  {
    path: '/hosted-login',
    element: <HostedAuthorizationPage />,
  },
]);
