import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { BrowserRouter } from 'react-router-dom';
import { ActiveSessionsPage } from '../../src/features/settings/pages/ActiveSessionsPage';
import * as sessionService from '../../src/features/settings/services/sessionService';
import * as authService from '../../src/features/authentication/services/authService';
import { AuthProvider } from '../../src/features/authentication/context/AuthContext';

describe('Epic 18: Active Sessions UI (ALE-FE-018, ALE-FE-019, ALE-FE-020)', () => {
  const mockUser = {
    id: 'usr_active123',
    email: 'faizan@example.com',
    firstName: 'Faizan',
    displayName: 'Faizan Khan',
    status: 'ACTIVE',
  };

  const mockSessions: sessionService.SessionItem[] = [
    {
      sessionId: 'ses_current_desktop_1',
      device: {
        type: 'desktop',
        browser: 'Chrome',
        os: 'macOS',
      },
      ipAddress: '127.0.0.1',
      createdAt: new Date().toISOString(),
      lastActiveAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 86400000).toISOString(),
      status: 'ACTIVE',
      current: true,
    },
    {
      sessionId: 'ses_mobile_iphone_2',
      application: {
        id: 'app_storefront',
        name: 'Acme Storefront',
      },
      device: {
        type: 'mobile',
        browser: 'Safari',
        os: 'iOS',
      },
      ipAddress: '192.168.1.10',
      createdAt: new Date(Date.now() - 3600000).toISOString(),
      lastActiveAt: new Date(Date.now() - 1800000).toISOString(),
      expiresAt: new Date(Date.now() + 86400000).toISOString(),
      status: 'ACTIVE',
      current: false,
    },
  ];

  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(authService, 'getMe').mockResolvedValue({
      status: 'success',
      data: {
        user: mockUser,
        session: { sessionId: 'ses_current_desktop_1', expiresAt: '2026-11-07T00:00:00Z' },
      },
    });
  });

  describe('ALE-FE-018: Active Sessions Presentation', () => {
    it('renders list of active sessions with human-readable device info and current session indicator', async () => {
      vi.spyOn(sessionService, 'getSessions').mockResolvedValue(mockSessions);

      render(
        <BrowserRouter>
          <AuthProvider>
            <ActiveSessionsPage />
          </AuthProvider>
        </BrowserRouter>,
      );

      await waitFor(() => {
        expect(screen.getByText(/Chrome · macOS/i)).toBeInTheDocument();
        expect(screen.getByText('Current session')).toBeInTheDocument();
        expect(screen.getByText(/Safari · iOS/i)).toBeInTheDocument();
        expect(screen.getByText(/App: Acme Storefront/i)).toBeInTheDocument();
        expect(screen.getByText('127.0.0.1')).toBeInTheDocument();
        expect(screen.getByText('192.168.1.10')).toBeInTheDocument();
      });
    });

    it('displays empty state when no active sessions are returned', async () => {
      vi.spyOn(sessionService, 'getSessions').mockResolvedValue([]);

      render(
        <BrowserRouter>
          <AuthProvider>
            <ActiveSessionsPage />
          </AuthProvider>
        </BrowserRouter>,
      );

      await waitFor(() => {
        expect(screen.getByText(/No active sessions found/i)).toBeInTheDocument();
      });
    });
  });

  describe('ALE-FE-019: Revoke Session UI', () => {
    it('opens confirmation modal, cancels without API call, and revokes upon confirmation', async () => {
      vi.spyOn(sessionService, 'getSessions').mockResolvedValue(mockSessions);
      const revokeSpy = vi.spyOn(sessionService, 'revokeSession').mockResolvedValue({
        message: 'Revoked',
        sessionId: 'ses_mobile_iphone_2',
        isCurrentSession: false,
      });

      render(
        <BrowserRouter>
          <AuthProvider>
            <ActiveSessionsPage />
          </AuthProvider>
        </BrowserRouter>,
      );

      await waitFor(() => {
        expect(screen.getByText(/Safari · iOS/i)).toBeInTheDocument();
      });

      // Click revoke on the second session (Safari · iOS)
      const revokeButtons = screen.getAllByRole('button', { name: /^Revoke$/i });
      fireEvent.click(revokeButtons[1]);

      // Verify modal is open
      expect(screen.getByText(/Revoke Session\?/i)).toBeInTheDocument();
      expect(screen.getByText(/Are you sure you want to terminate this session on/i)).toBeInTheDocument();

      // Test Cancel button closes modal
      const cancelBtn = screen.getByRole('button', { name: /cancel/i });
      fireEvent.click(cancelBtn);
      expect(screen.queryByText(/Revoke Session\?/i)).not.toBeInTheDocument();
      expect(revokeSpy).not.toHaveBeenCalled();

      // Click revoke again and confirm
      const revokeButtonsAgain = screen.getAllByRole('button', { name: /^Revoke$/i });
      fireEvent.click(revokeButtonsAgain[1]);

      const confirmBtn = screen.getByRole('button', { name: /revoke session/i });
      fireEvent.click(confirmBtn);

      await waitFor(() => {
        expect(revokeSpy).toHaveBeenCalledWith('ses_mobile_iphone_2');
        expect(screen.getByText(/Session revoked successfully/i)).toBeInTheDocument();
        expect(screen.queryByText(/Safari · iOS/i)).not.toBeInTheDocument();
      });
    });
  });

  describe('ALE-FE-020: Logout Everywhere UI', () => {
    it('opens modal on Log out of all devices and calls revokeAllSessions', async () => {
      vi.spyOn(sessionService, 'getSessions').mockResolvedValue(mockSessions);
      const revokeAllSpy = vi.spyOn(sessionService, 'revokeAllSessions').mockResolvedValue({
        message: 'All revoked',
        revokedCount: 2,
        currentSessionRevoked: true,
      });
      const logoutUserSpy = vi.spyOn(authService, 'logoutUser').mockResolvedValue({
        status: 'success',
        data: { message: 'Logged out' },
      });

      render(
        <BrowserRouter>
          <AuthProvider>
            <ActiveSessionsPage />
          </AuthProvider>
        </BrowserRouter>,
      );

      await waitFor(() => {
        expect(screen.getByText(/Active Sessions/i)).toBeInTheDocument();
      });

      const logoutEverywhereBtn = screen.getByRole('button', { name: /log out of all devices/i });
      fireEvent.click(logoutEverywhereBtn);

      // Verify modal
      expect(screen.getByText(/Log out everywhere\?/i)).toBeInTheDocument();
      expect(screen.getByText(/This will sign you out of all active sessions/i)).toBeInTheDocument();

      const confirmBtn = screen.getByRole('button', { name: /log out everywhere/i });
      fireEvent.click(confirmBtn);

      await waitFor(() => {
        expect(revokeAllSpy).toHaveBeenCalledWith(false);
        expect(logoutUserSpy).toHaveBeenCalled();
      });
    });
  });
});

