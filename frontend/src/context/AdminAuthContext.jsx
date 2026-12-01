import React, { createContext, useContext, useEffect, useState } from 'react';
import { apiRequest } from '../utils/api';

const AdminAuthContext = createContext(null);

export const ADMIN_TOKEN_KEY = 'mullai_admin_token';

export function AdminAuthProvider({ children }) {
  const [admin, setAdmin] = useState(null);
  const [adminLoading, setAdminLoading] = useState(true);

  useEffect(() => {
    const verifyAdminSession = async () => {
      let token = null;
      try {
        token = localStorage.getItem(ADMIN_TOKEN_KEY);
      } catch {
        token = null;
      }

      if (!token) {
        setAdminLoading(false);
        return;
      }

      try {
        const me = await apiRequest('/admin/me', { tokenType: 'admin' });
        setAdmin(me);
      } catch {
        try {
          localStorage.removeItem(ADMIN_TOKEN_KEY);
        } catch {
          // ignore
        }
        setAdmin(null);
      } finally {
        setAdminLoading(false);
      }
    };

    verifyAdminSession();
  }, []);

  const adminLogin = async (email, password) => {
    const data = await apiRequest('/admin/login', {
      method: 'POST',
      tokenType: 'admin',
      body: { email, password },
    });
    if (data.token) {
      try {
        localStorage.setItem(ADMIN_TOKEN_KEY, data.token);
      } catch {
        // ignore
      }
    }
    setAdmin(data.admin);
    return data.admin;
  };

  const adminLogout = () => {
    setAdmin(null);
    try {
      localStorage.removeItem(ADMIN_TOKEN_KEY);
    } catch {
      // ignore
    }
  };

  const changeAdminPassword = async (currentPassword, newPassword, confirmPassword) => {
    return apiRequest('/admin/change-password', {
      method: 'PUT',
      tokenType: 'admin',
      body: { currentPassword, newPassword, confirmPassword },
    });
  };

  return (
    <AdminAuthContext.Provider
      value={{
        admin,
        adminLoading,
        isAdminAuthenticated: Boolean(admin),
        adminLogin,
        adminLogout,
        changeAdminPassword,
      }}
    >
      {children}
    </AdminAuthContext.Provider>
  );
}

export const useAdminAuth = () => {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) throw new Error('useAdminAuth must be used within AdminAuthProvider');
  return ctx;
};

