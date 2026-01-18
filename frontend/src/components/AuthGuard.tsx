import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { getAuthToken } from '../api/api';

const AuthGuard: React.FC = () => {
  const token = getAuthToken();

  if (!token) {
    // User not authenticated, redirect to login page
    return <Navigate to="/login" replace />;
  }

  // User is authenticated, render the child routes
  return <Outlet />;
};

export default AuthGuard;
