import React from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useApp } from '../../context/AppContext';

export const ProtectedRoute: React.FC = () => {
  const { isAuthenticated, isAuthChecking } = useApp();
  const location = useLocation();

  if (isAuthChecking) {
    return (
      <div className="min-h-screen bg-[#F7FAF8] flex flex-col items-center justify-center p-6">
        <div className="w-10 h-10 border-4 border-[#063F83]/20 border-t-[#063F83] rounded-full animate-spin mb-4" />
        <p className="text-sm font-semibold text-[#152238]">Verifying your student session...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <Outlet />;
};
