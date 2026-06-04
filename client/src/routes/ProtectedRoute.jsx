import React, { useContext } from 'react';
import { Navigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import Loader from '../components/Loader';

const ProtectedRoute = ({ children }) => {
  const { user, token, loading } = useContext(AuthContext);

  // If the AuthContext is still attempting to rehydrate state on initial load, show a loading indicator
  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen bg-gray-50 dark:bg-gray-900 transition-colors">
        <Loader message="Verifying session..." />
      </div>
    );
  }

  // If there is no token, redirect the user to the login page immediately
  if (!token) {
    return <Navigate to="/login" replace />;
  }

  // If authenticated, render the child component (e.g., Dashboard)
  return children;
};

export default ProtectedRoute;
