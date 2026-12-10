import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  UserDto,
  SessionDto,
  LoginRequest,
  LoginResponseData,
  loginUser,
  logoutUser,
  getMe,
} from '../services/authService';

export interface AuthContextType {
  user: UserDto | null;
  session: SessionDto | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (credentials: LoginRequest) => Promise<LoginResponseData>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  setSessionData: (data: { user: UserDto; session: SessionDto } | null) => void;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserDto | null>(null);
  const [session, setSession] = useState<SessionDto | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const refreshUser = useCallback(async () => {
    try {
      const response = await getMe();
      if (response.data) {
        setUser(response.data.user);
        setSession(response.data.session);
      }
    } catch {
      setUser(null);
      setSession(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = async (credentials: LoginRequest): Promise<LoginResponseData> => {
    const response = await loginUser(credentials);
    if (response.data) {
      setUser(response.data.user);
      setSession(response.data.session);
      return response.data;
    }
    throw new Error('Login failed: Invalid server response');
  };

  const logout = async (): Promise<void> => {
    try {
      await logoutUser();
    } finally {
      setUser(null);
      setSession(null);
    }
  };

  const setSessionData = (data: { user: UserDto; session: SessionDto } | null) => {
    if (data) {
      setUser(data.user);
      setSession(data.session);
    } else {
      setUser(null);
      setSession(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        isAuthenticated: !!user && !!session,
        isLoading,
        login,
        logout,
        refreshUser,
        setSessionData,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

export function useOptionalAuth(): AuthContextType | null {
  return useContext(AuthContext) || null;
}
