import { createContext, useContext, useState, useEffect } from 'react';

const AdminContext = createContext();
const API = (import.meta.env.VITE_DEV_PROXY === 'true')
  ? ''
  : (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080');

export const useAdmin = () => {
  const context = useContext(AdminContext);
  if (!context) {
    throw new Error('useAdmin must be used within an AdminProvider');
  }
  return context;
};

export const AdminProvider = ({ children }) => {
  const [admin, setAdmin] = useState(null);
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);
  const [notifications, setNotifications] = useState([]);

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const response = await fetch(`${API}/api/v1/brand-users/me`, {
          credentials: 'include',
        });
        if (response.ok) {
          const data = await response.json();
          setAdmin(data);
          setIsAdminAuthenticated(true);
        } else {
          setAdmin(null);
          setIsAdminAuthenticated(false);
        }
      } catch (error) {
        setAdmin(null);
        setIsAdminAuthenticated(false);
      } finally {
        setLoading(false);
      }
    };
    checkAuth();
  }, []);

  const adminSignup = async (signupData) => {
    try {
      const response = await fetch(`${API}/api/v1/brand-users/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(signupData),
      });
      const data = await response.json();
      if (!response.ok) {
        return { success: false, message: data.message || 'Signup failed' };
      }
      if (data.success && data.user) {
        setAdmin(data.user);
        setIsAdminAuthenticated(true);
        return { success: true, admin: data.user };
      }
      return { success: false, message: data.message || 'Signup failed' };
    } catch (error) {
      return { success: false, message: error.message || 'Network error occurred' };
    }
  };

  const adminLogin = async (email, password) => {
    try {
      const response = await fetch(`${API}/api/v1/brand-users/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email, password }),
      });
      if (!response.ok) {
        return { success: false, message: 'Invalid credentials' };
      }
      const data = await response.json();
      if (data.success && data.user) {
        setAdmin(data.user);
        setIsAdminAuthenticated(true);
        return { success: true, admin: data.user };
      }
      return { success: false, message: data.message || 'Login failed' };
    } catch (error) {
      return { success: false, message: error.message };
    }
  };

  const adminLogout = async () => {
    try {
      await fetch(`${API}/api/v1/brand-users/logout`, {
        method: 'POST',
        credentials: 'include',
      });
    } catch {}
    setAdmin(null);
    setIsAdminAuthenticated(false);
    setNotifications([]);
  };

  const markNotificationAsRead = async () => {};
  const markAllNotificationsAsRead = async () => {};
  const addNotification = async () => {};
  const getUnreadCount = () => notifications.filter(n => !n.read).length;

  const updateAdminProfile = async (updates) => {
    if (!admin) return { success: false, message: 'No admin logged in' };
    try {
      const response = await fetch(`${API}/api/v1/brand-users/${admin.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(updates),
      });
      if (!response.ok) {
        const error = await response.text();
        return { success: false, message: error || 'Failed to update profile' };
      }
      const updated = await response.json();
      setAdmin(updated);
      return { success: true, admin: updated };
    } catch (error) {
      return { success: false, message: error.message };
    }
  };

  return (
    <AdminContext.Provider
      value={{
        admin,
        isAdminAuthenticated,
        loading,
        adminSignup,
        adminLogin,
        adminLogout,
        updateAdminProfile,
        notifications,
        markNotificationAsRead,
        markAllNotificationsAsRead,
        addNotification,
        getUnreadCount,
      }}
    >
      {children}
    </AdminContext.Provider>
  );
};
