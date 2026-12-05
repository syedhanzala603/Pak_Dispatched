import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { useLanguage } from '../../context/LanguageContext.jsx';

export function ProtectedRoute({ children, requireVerified = true }) {
  const { user, isAuthenticated, needsOnboarding, needsVerification, loading } = useAuth();
  const { pick } = useLanguage();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center bg-[#F4F6F8]">
        <div className="text-center space-y-2">
          <div className="h-7 w-7 mx-auto rounded-full border-2 border-[#0B192C] border-t-[#E0A82E] animate-spin" />
          <p className="text-xs font-semibold text-[#475569]">
            {pick('Verifying portal session...', 'پورٹل سیشن کی تصدیق ہو رہی ہے...')}
          </p>
        </div>
      </div>
    );
  }

  if (needsOnboarding) {
    return <Navigate to={user?.isAdmin ? '/admin' : '/sign-up'} replace />;
  }

  if (!isAuthenticated) {
    return (
      <Navigate
        to="/sign-in"
        replace
        state={{
          from: `${location.pathname}${location.search}${location.hash}`,
        }}
      />
    );
  }

  if (requireVerified && needsVerification) {
    return <Navigate to="/verification-status" replace />;
  }

  return children ? children : <Outlet />;
}

