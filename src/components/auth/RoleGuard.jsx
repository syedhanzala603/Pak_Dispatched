import {Navigate, Outlet} from 'react-router-dom';
import {getDashboardPathForRole, useAuth} from '../../context/AuthContext.jsx';

export function RoleGuard({allowedRole, children}) {
  const {user, isAuthenticated} = useAuth();

  if (!isAuthenticated) {
    return <Navigate to="/sign-in" replace />;
  }

  if (user.accountType !== allowedRole) {
    return <Navigate to={getDashboardPathForRole(user.accountType)} replace />;
  }

  return children ? children : <Outlet />;
}
