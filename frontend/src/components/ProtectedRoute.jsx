import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ allowedRoles }) {
  const { isAuthenticated, user } = useAuth();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user?.role)) {
    const home =
      user?.role === 'ADMIN'
        ? '/admin/dashboard'
        : user?.role === 'TEACHER'
          ? '/teacher/dashboard'
          : '/dashboard';
    return <Navigate to={home} replace />;
  }

  return <Outlet />;
}
