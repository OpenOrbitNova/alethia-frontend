import { createBrowserRouter, Navigate } from 'react-router-dom';
import { RegisterPage } from '../features/authentication/pages/RegisterPage';
import { LoginPage } from '../features/authentication/pages/LoginPage';
import { DashboardPage } from '../features/dashboard/pages/DashboardPage';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <Navigate to="/dashboard" replace />,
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
]);
