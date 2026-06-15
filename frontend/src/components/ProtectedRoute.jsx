import { useSelector } from 'react-redux';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import Loader from './Loader';

function ProtectedRoute() {
  const { user, accessToken, loading } = useSelector((state) => state.auth);
  const location = useLocation();

  if (loading) return <Loader />;

  // Require both user object and a valid access token.
  if (!user || !accessToken) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <Outlet />;
}

export default ProtectedRoute;

