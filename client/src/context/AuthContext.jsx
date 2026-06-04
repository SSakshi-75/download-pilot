import React, { createContext, useState, useEffect } from 'react';
import api from '../api/apiClient';

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('token') || null);
  const [loading, setLoading] = useState(true);

  // Restore user state on page load
  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      try {
        setUser(JSON.parse(storedUser));
      } catch (error) {
        console.error("Failed to parse stored user", error);
      }
    }
    setLoading(false);
  }, []);

  // Register a new user
  const register = async (name, contact, password) => {
    try {
      const response = await api.post('/auth/register', { name, contact, password });
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: error.message };
    }
  };

  // Login user and store data
  const login = async (contact, password) => {
    try {
      const response = await api.post('/auth/login', { contact, password });
      
      const { user: userData, token: jwtToken } = response.data;
      
      setUser(userData);
      setToken(jwtToken);
      
      // Store locally so the UI knows they are logged in on refresh
      localStorage.setItem('user', JSON.stringify(userData));
      localStorage.setItem('token', jwtToken);

      return response.data;
    } catch (error) {
      throw error.response?.data || { message: error.message };
    }
  };

  // Logout user and clear data
  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('user');
    localStorage.removeItem('token');
    
    // Note: If you add a /logout endpoint on the server later to clear the HTTP-only cookie,
    // you should call it here (e.g., await api.post('/auth/logout'); )
  };

  return (
    <AuthContext.Provider value={{ user, token, register, login, logout, loading }}>
      {!loading && children}
    </AuthContext.Provider>
  );
};
