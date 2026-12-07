import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// /login and /signup: an already logged-in user goes straight to the employee list.
export default function PublicOnlyRoute() {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? <Navigate to="/employees" replace /> : <Outlet />;
}
