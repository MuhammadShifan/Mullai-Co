import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest } from '../utils/api';

const AuthContext = createContext(null);

const normalizeUser = (u) =>
  u
    ? {
        ...u,
        phone: u.mobile || u.phone || '',
        name: u.name || `Customer (${String(u.mobile || u.phone || '').slice(-4)})`,
        joinedAt: u.joinedAt || 'Member since 2026',
      }
    : null;

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [loginPromptMessage, setLoginPromptMessage] = useState('');
  const [loginRedirectTo, setLoginRedirectTo] = useState('');
  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [addresses, setAddresses] = useState([]);

  const openLoginModal = useCallback(({ message = '', redirectTo = '' } = {}) => {
    setLoginPromptMessage(message);
    setLoginRedirectTo(redirectTo);
    setIsLoginModalOpen(true);
  }, []);

  // Clear legacy localStorage orders key
  useEffect(() => {
    try {
      localStorage.removeItem('mullai_orders');
    } catch {
      // ignore
    }
  }, []);

  // Restore session from JWT token if present
  useEffect(() => {
    const restoreSession = async () => {
      let token = null;
      try {
        token = localStorage.getItem('mullai_token');
      } catch {
        return;
      }
      if (!token) return;

      try {
        const me = await apiRequest('/auth/me');
        setUser(normalizeUser(me));
        if (Array.isArray(me.savedAddresses)) {
          setAddresses(me.savedAddresses);
        }
      } catch {
        try {
          localStorage.removeItem('mullai_token');
        } catch {
          // ignore
        }
      }
    };
    restoreSession();
  }, []);

  const fetchAllOrders = useCallback(async () => {
    let hasAdminToken = false;
    try {
      hasAdminToken = Boolean(localStorage.getItem('mullai_admin_token'));
    } catch {
      hasAdminToken = false;
    }
    if (!hasAdminToken) {
      setOrders([]);
      setOrdersLoading(false);
      return;
    }
    try {
      setOrdersLoading(true);
      const data = await apiRequest('/orders', { tokenType: 'admin' });
      setOrders(Array.isArray(data) ? data : []);
    } catch {
      setOrders([]);
    } finally {
      setOrdersLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAllOrders();
  }, [fetchAllOrders]);

  const sendOtp = async (mobile) => {
    return apiRequest('/auth/send-otp', {
      method: 'POST',
      body: { mobile },
    });
  };

  const verifyOtp = async (mobile, otp, name = '') => {
    const data = await apiRequest('/auth/verify-otp', {
      method: 'POST',
      body: { mobile, otp, name },
    });
    if (data.token) {
      try {
        localStorage.setItem('mullai_token', data.token);
      } catch {
        // ignore storage errors
      }
    }
    setUser(normalizeUser(data.user));
    if (Array.isArray(data.user?.savedAddresses)) {
      setAddresses(data.user.savedAddresses);
    }
    setIsLoginModalOpen(false);
    return data.user;
  };

  const logout = () => {
    setUser(null);
    setAddresses([]);
    try {
      localStorage.removeItem('mullai_token');
    } catch {
      // ignore
    }
  };

  const createOrder = async (orderPayload) => {
    const created = await apiRequest('/orders', {
      method: 'POST',
      body: orderPayload,
    });
    setOrders((prev) => [created, ...prev]);
    return created;
  };

  const updateOrderStatus = async (orderDbId, orderStatus) => {
    const updated = await apiRequest(`/orders/${orderDbId}`, {
      method: 'PATCH',
      body: { orderStatus },
    });
    setOrders((prev) =>
      prev.map((o) => ((o._id || o.id) === orderDbId ? updated : o))
    );
    return updated;
  };

  const addAddress = (newAddr) => {
    setAddresses((prev) => [
      ...prev,
      { ...newAddr, id: `addr-${Date.now()}`, isDefault: prev.length === 0 },
    ]);
  };

  const updateUserProfile = async (payload) => {
    const updated = await apiRequest('/users/profile', {
      method: 'PUT',
      body: payload,
      tokenType: 'customer',
    });
    const normalized = normalizeUser(updated);
    setUser(normalized);
    try {
      if (normalized?.savedDeliveryDetails) {
        localStorage.setItem(
          'mullai_saved_delivery',
          JSON.stringify(normalized.savedDeliveryDetails)
        );
      }
    } catch {
      // ignore storage errors
    }
    return normalized;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        isLoginModalOpen,
        setIsLoginModalOpen,
        loginPromptMessage,
        setLoginPromptMessage,
        loginRedirectTo,
        setLoginRedirectTo,
        openLoginModal,
        sendOtp,
        verifyOtp,
        logout,
        orders,
        ordersLoading,
        fetchAllOrders,
        createOrder,
        updateOrderStatus,
        addresses,
        addAddress,
        updateUserProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
