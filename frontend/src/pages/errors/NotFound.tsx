import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';

const NotFound: React.FC = () => {
  const { isAuthenticated, user } = useAuth();

  // Determine where to redirect based on user role
  const homePath = isAuthenticated
    ? user?.role === 'admin'
      ? '/admin'
      : '/dashboard'
    : '/login';

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <h1 className="text-center text-3xl font-extrabold text-gray-900">
          404 - Page Not Found
        </h1>
        <div className="mt-8 text-center">
          <p className="text-gray-600 mb-6">
            The page you are looking for does not exist.
          </p>
          <Link to={homePath} className="btn-primary">
            Go to Home
          </Link>
        </div>
      </div>
    </div>
  );
};

export default NotFound;

