import React, { createContext, useState, useEffect } from 'react';
import { User, LoginCredentials, LoginResponse } from '../types';
import api from '../services/api';

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  login: (credentials: LoginCredentials, isAdmin: boolean) => Promise<void>;
  requestLoginLink: (email: string) => Promise<void>;
  verifyLoginLink: (token: string, email: string) => Promise<void>;
  logout: () => void;
}

export const AuthContext = createContext<AuthContextType>({
  user: null,
  isAuthenticated: false,
  isLoading: true,
  error: null,
  login: async () => {},
  requestLoginLink: async () => {},
  verifyLoginLink: async () => {},
  logout: () => {}
});

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Check if user is already logged in
  useEffect(() => {
    const checkAuthStatus = async () => {
      try {
        setIsLoading(true);
        
        // Try to get current admin
        try {
          const adminResponse = await api.get('/auth/admin/me');
          if (adminResponse.data.status === 'success') {
            setUser({
              ...adminResponse.data.data.admin,
              role: 'admin'
            });
            setIsAuthenticated(true);
            return;
          }
        } catch (error) {
          // Not an admin, try customer
        }

        // Try to get current customer
        try {
          const customerResponse = await api.get('/auth/customer/me');
          if (customerResponse.data.status === 'success') {
            setUser({
              ...customerResponse.data.data.customer,
              role: 'customer'
            });
            setIsAuthenticated(true);
            return;
          }
        } catch (error) {
          // Not a customer either
        }

        // No valid session found
        setUser(null);
        setIsAuthenticated(false);
      } catch (error) {
        console.error('Error checking auth status:', error);
        setUser(null);
        setIsAuthenticated(false);
      } finally {
        setIsLoading(false);
      }
    };

    checkAuthStatus();
  }, []);

  // Login function
  const login = async (credentials: LoginCredentials, isAdmin: boolean) => {
    try {
      setError(null);
      setIsLoading(true);

      const endpoint = isAdmin ? '/auth/admin/login' : '/auth/customer/login';
      const response = await api.post<LoginResponse>(endpoint, credentials);

      if (response.data.status === 'success') {
        if (isAdmin && response.data.data.admin) {
          setUser({
            ...response.data.data.admin,
            role: 'admin'
          });
        } else if (!isAdmin && response.data.data.customer) {
          setUser({
            ...response.data.data.customer,
            role: 'customer'
          });
        }
        setIsAuthenticated(true);
      }
    } catch (error: any) {
      console.error('Login error:', error);
      setError(error.response?.data?.message || 'An error occurred during login');
      setIsAuthenticated(false);
    } finally {
      setIsLoading(false);
    }
  };

  // Request login link function
  const requestLoginLink = async (email: string) => {
    try {
      setError(null);
      setIsLoading(true);

      await api.post('/auth/customer/request-login-link', { email });
    } catch (error: any) {
      console.error('Request login link error:', error);
      setError(error.response?.data?.message || 'An error occurred while requesting login link');
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  // Verify login link function
  const verifyLoginLink = async (token: string, email: string) => {
    try {
      setError(null);
      setIsLoading(true);

      const response = await api.get<LoginResponse>(
        `/auth/customer/verify-login-link?token=${token}&email=${encodeURIComponent(email)}`
      );

      if (response.data.status === 'success' && response.data.data.customer) {
        setUser({
          ...response.data.data.customer,
          role: 'customer'
        });
        setIsAuthenticated(true);
      }
    } catch (error: any) {
      console.error('Verify login link error:', error);
      setError(error.response?.data?.message || 'Invalid or expired login link');
      setIsAuthenticated(false);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  // Logout function
  const logout = async () => {
    try {
      setIsLoading(true);

      // Determine which logout endpoint to use
      const endpoint = user?.role === 'admin' ? '/auth/admin/logout' : '/auth/customer/logout';
      await api.post(endpoint);

      // Clear user state
      setUser(null);
      setIsAuthenticated(false);
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated,
        isLoading,
        error,
        login,
        requestLoginLink,
        verifyLoginLink,
        logout
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

