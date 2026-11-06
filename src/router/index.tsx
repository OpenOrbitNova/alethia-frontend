import { createBrowserRouter, Navigate } from 'react-router-dom';
import { RegisterPage } from '../features/authentication/pages/RegisterPage';
import { LoginPage } from '../features/authentication/pages/LoginPage';
import { DashboardPage } from '../features/dashboard/pages/DashboardPage';
import { OrganizationListPage } from '../features/organizations/pages/OrganizationListPage';
import { CreateOrganizationPage } from '../features/organizations/pages/CreateOrganizationPage';
import { OrganizationDashboardPage } from '../features/organizations/pages/OrganizationDashboardPage';
import { MembersPage } from '../features/organizations/pages/MembersPage';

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
]);
