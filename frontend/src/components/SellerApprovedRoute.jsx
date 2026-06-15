import { useSelector } from 'react-redux';
import { Navigate, Outlet } from 'react-router-dom';
import Loader from './Loader';

function SellerApprovedRoute() {
  const { user, loading } = useSelector((state) => state.auth);

  if (loading) return <Loader />;

  if (!user) return <Navigate to="/seller/login" replace />;
  if (user.role !== 'seller') return <Navigate to="/" replace />;
  if (!user.isApprovedSeller) return <Navigate to="/seller" replace />;

  return <Outlet />;
}

export default SellerApprovedRoute;

