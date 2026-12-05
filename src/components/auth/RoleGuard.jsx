import { Navigate, Outlet } from 'react-router-dom';
import { getDashboardPathForRole, useAuth } from '../../context/AuthContext.jsx';
import { useLanguage } from '../../context/LanguageContext.jsx';

export function RoleGuard({ allowedRole, children }) {
  const { user, isAuthenticated, needsOnboarding, needsVerification, loading } = useAuth();
  const { pick } = useLanguage();

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center bg-[#F4F6F8]">
        <div className="text-center space-y-2">
          <div className="h-7 w-7 mx-auto rounded-full border-2 border-[#0B192C] border-t-[#E0A82E] animate-spin" />
          <p className="text-xs font-semibold text-[#475569]">
            {pick('Loading workspace permissions...', 'ورک اسپیس کے اختیارات لوڈ ہو رہے ہیں...')}
          </p>
        </div>
      </div>
    );
  }

  if (needsOnboarding) {
    return <Navigate to="/sign-up" replace />;
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/sign-in" replace />;
  }

  if (needsVerification) {
    return <Navigate to="/verification-status" replace />;
  }

  if (user.accountType !== allowedRole) {
    return <Navigate to={getDashboardPathForRole(user.accountType)} replace />;
  }

  return children ? children : <Outlet />;
}

