import { useSelector } from 'react-redux';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import Loader from './Loader';

function SellerRoute() {
  const { user, loading } = useSelector((state) => state.auth);
  const location = useLocation();

  if (loading) return <Loader />;

  if (!user) {
    return <Navigate to="/seller/login" state={{ from: location }} replace />;
  }

  if (user.role !== 'seller') {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}

export default SellerRoute;

