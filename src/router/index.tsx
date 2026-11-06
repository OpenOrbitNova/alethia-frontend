import { createBrowserRouter, Navigate } from 'react-router-dom';
import { RegisterPage } from '../features/authentication/pages/RegisterPage';
import { LoginPage } from '../features/authentication/pages/LoginPage';
import { DashboardPage } from '../features/dashboard/pages/DashboardPage';
import { OrganizationListPage } from '../features/organizations/pages/OrganizationListPage';
import { CreateOrganizationPage } from '../features/organizations/pages/CreateOrganizationPage';
import { OrganizationDashboardPage } from '../features/organizations/pages/OrganizationDashboardPage';
import { MembersPage } from '../features/organizations/pages/MembersPage';
import { ApplicationsListPage } from '../features/applications/pages/ApplicationsListPage';
import { CreateApplicationPage } from '../features/applications/pages/CreateApplicationPage';
import { ApplicationDetailPage } from '../features/applications/pages/ApplicationDetailPage';
import { AuthenticationPage } from '../features/applications/pages/AuthenticationPage';
import { RedirectUrisPage } from '../features/applications/pages/RedirectUrisPage';
import { AllowedOriginsPage } from '../features/applications/pages/AllowedOriginsPage';
import { ApplicationUsersPage } from '../features/applications/pages/ApplicationUsersPage';
import { HostedAuthorizationPage } from '../features/oauth/pages/HostedAuthorizationPage';
import { HostedLoginPage } from '../features/oauth/pages/HostedLoginPage';
import { ActiveSessionsPage } from '../features/settings/pages/ActiveSessionsPage';
import { SecurityDashboardPage } from '../features/settings/pages/SecurityDashboardPage';
import { LoginHistoryPage } from '../features/settings/pages/LoginHistoryPage';
import { ConnectedAccountsPage } from '../features/settings/pages/ConnectedAccountsPage';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <Navigate to="/organizations" replace />,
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
    path: '/dashboard',
    element: <DashboardPage />,
  },
  {
    path: '/organizations',
    element: <OrganizationListPage />,
  },
  {
    path: '/organizations/new',
    element: <CreateOrganizationPage />,
  },
  {
    path: '/organizations/:idOrSlug',
    element: <OrganizationDashboardPage />,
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
    path: '/oauth/authorize',
    element: <HostedAuthorizationPage />,
  },
  {
    path: '/hosted-login',
    element: <HostedLoginPage />,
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
]);
