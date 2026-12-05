import { Link, Navigate, Outlet, useLocation } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { getPostLoginPath, useAuth } from '../../context/AuthContext.jsx';
import { useLanguage } from '../../context/LanguageContext.jsx';
import { Button, Card } from '../ui/index.js';

export function AdminGuard({ children }) {
  const { hasSession, user, loading, isAuthenticated } = useAuth();
  const { pick } = useLanguage();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center bg-[#F4F6F8]">
        <div className="text-center space-y-2">
          <div className="h-7 w-7 mx-auto rounded-full border-2 border-[#0B192C] border-t-[#E0A82E] animate-spin" />
          <p className="text-xs font-semibold text-[#475569]">
            {pick('Verifying administrator access...', 'ایڈمنسٹریٹر رسائی کی تصدیق ہو رہی ہے...')}
          </p>
        </div>
      </div>
    );
  }

  if (!hasSession || !user) {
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

  if (!user.isAdmin) {
    const backPath = isAuthenticated ? getPostLoginPath(user) : '/';

    return (
      <section className="py-16 bg-[#F4F6F8] min-h-[calc(100vh-4rem)]">
        <div className="max-w-[560px] mx-auto px-4">
          <Card padding="lg" surface="white" className="text-center space-y-4">
            <div className="mx-auto h-11 w-11 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C] flex items-center justify-center">
              <ShieldAlert className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h1 className="font-display text-xl font-bold text-[#0B192C]">
                {pick('Administrator Access Required', 'ایڈمنسٹریٹر رسائی درکار ہے')}
              </h1>
              <p className="mt-2 text-sm text-[#475569] leading-relaxed">
                {pick(
                  <>
                    Your signed-in account (<span className="font-mono text-[#0B192C] ltr-isolate">{user.email}</span>) does not have platform administrator permissions for Company Verification review.
                  </>,
                  <>
                    آپ کے سائن ان شدہ اکاؤنٹ (<span className="font-mono text-[#0B192C] ltr-isolate">{user.email}</span>) کو کمپنی تصدیقی پورٹل تک رسائی کے ایڈمن اختیارات حاصل نہیں ہیں۔
                  </>
                )}
              </p>
            </div>
            <div className="pt-2 flex justify-center gap-3">
              <Link to={backPath}>
                <Button variant="primary" size="md">
                  {pick('Return to Portal', 'پورٹل پر واپس جائیں')}
                </Button>
              </Link>
            </div>
          </Card>
        </div>
      </section>
    );
  }

  return children ? children : <Outlet />;
}

