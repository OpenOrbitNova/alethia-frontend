import { createBrowserRouter, Navigate } from 'react-router-dom';
import { RegisterPage } from '../features/authentication/pages/RegisterPage';
import { LoginPage } from '../features/authentication/pages/LoginPage';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <Navigate to="/login" replace />,
  },
  {
    path: '/register',
    element: <RegisterPage />,
  },
  {
    path: '/login',
    element: <LoginPage />,
  },
]);
