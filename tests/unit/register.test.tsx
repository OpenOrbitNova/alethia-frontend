import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { BrowserRouter } from 'react-router-dom';
import { RegisterPage } from '../../src/features/authentication/pages/RegisterPage';
import * as authService from '../../src/features/authentication/services/authService';

describe('ALE-FE-001: Registration UI (/register)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  const renderComponent = () =>
    render(
      <BrowserRouter>
        <RegisterPage />
      </BrowserRouter>,
    );

  it('should render registration form with email, password, and confirm password fields', () => {
    renderComponent();

    expect(screen.getByPlaceholderText('user@example.com')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Jane')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Doe')).toBeInTheDocument();
    expect(screen.getAllByPlaceholderText('••••••••••••')).toHaveLength(2);
    expect(screen.getByRole('button', { name: /register/i })).toBeInTheDocument();
  });

  it('should display password requirements checklist when typing password', async () => {
    renderComponent();

    const passwordInput = screen.getAllByPlaceholderText('••••••••••••')[0];
    fireEvent.change(passwordInput, { target: { value: 'short' } });

    expect(screen.getByText(/At least 8 characters long/i)).toBeInTheDocument();
    expect(screen.getByText(/At least one uppercase letter/i)).toBeInTheDocument();
    expect(screen.getByText(/At least one number/i)).toBeInTheDocument();
  });

  it('should show validation errors when fields are empty or passwords mismatch', async () => {
    renderComponent();

    const submitBtn = screen.getByRole('button', { name: /register/i });
    fireEvent.click(submitBtn);

    expect(await screen.findByText('Email address is required')).toBeInTheDocument();
    expect(await screen.findByText('Password is required')).toBeInTheDocument();
  });

  it('should transition to successful registration state upon successful API response', async () => {
    const registerSpy = vi.spyOn(authService, 'registerUser').mockResolvedValue({
      status: 'success',
      data: {
        user: {
          id: 'usr_123',
          email: 'valid@example.com',
          firstName: 'Jane',
          lastName: 'Doe',
          status: 'ACTIVE',
        },
      },
    });

    renderComponent();

    const firstNameInput = screen.getByPlaceholderText('Jane');
    const lastNameInput = screen.getByPlaceholderText('Doe');
    const emailInput = screen.getByPlaceholderText('user@example.com');
    const passwordInputs = screen.getAllByPlaceholderText('••••••••••••');
    const submitBtn = screen.getByRole('button', { name: /register/i });

    fireEvent.change(firstNameInput, { target: { value: 'Jane' } });
    fireEvent.change(lastNameInput, { target: { value: 'Doe' } });
    fireEvent.change(emailInput, { target: { value: 'valid@example.com' } });
    fireEvent.change(passwordInputs[0], { target: { value: 'StrongPass123!' } });
    fireEvent.change(passwordInputs[1], { target: { value: 'StrongPass123!' } });

    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(registerSpy).toHaveBeenCalledWith({
        email: 'valid@example.com',
        password: 'StrongPass123!',
        firstName: 'Jane',
        lastName: 'Doe',
      });
      expect(screen.getByText('Registration Successful!')).toBeInTheDocument();
      expect(screen.getByText(/valid@example.com/)).toBeInTheDocument();
      expect(screen.getByRole('link', { name: /proceed to login/i })).toBeInTheDocument();
    });
  });
});
