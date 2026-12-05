import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Info,
  ShieldCheck,
} from 'lucide-react';
import { Button, Card, Input } from '../components/ui/index.js';
import {
  canAccessPath,
  getPostLoginPath,
  isInAppMobileBrowser,
  useAuth,
} from '../context/AuthContext.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';
import { BRAND } from '../styles/tokens.js';

export function SignInPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { pick } = useLanguage();
  const {
    isAuthenticated,
    needsOnboarding,
    user,
    loading,
    signInWithEmail,
    signInWithGoogle,
  } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submittingMethod, setSubmittingMethod] = useState('');
  const [formBannerError, setFormBannerError] = useState('');
  const [googleOnlyPrompt, setGoogleOnlyPrompt] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const alertBannerRef = useRef(null);
  const inAppBrowser = isInAppMobileBrowser();

  useEffect(() => {
    if (formBannerError && alertBannerRef.current) {
      alertBannerRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [formBannerError]);

  const requestedFrom = location.state?.from;

  if (!loading && user?.isAdmin && !requestedFrom) {
    return <Navigate to="/admin" replace />;
  }

  if (!loading && user?.isAdmin && (requestedFrom?.startsWith('/admin') || needsOnboarding)) {
    return <Navigate to="/admin" replace />;
  }

  if (!loading && needsOnboarding) {
    return <Navigate to="/sign-up" replace />;
  }

  if (!loading && isAuthenticated && user && !successMessage) {
    const canResumeRequested =
      requestedFrom &&
      (requestedFrom.startsWith('/admin')
        ? user.isAdmin
        : (user.isAdmin || user.verificationStatus === 'Verified') &&
          canAccessPath(user.accountType, requestedFrom));
    const destination = canResumeRequested ? requestedFrom : getPostLoginPath(user);
    return <Navigate to={destination} replace />;
  }

  function handlePostSignIn(signedInUser) {
    if (
      signedInUser.isAdmin &&
      (!requestedFrom || requestedFrom.startsWith('/admin') || !signedInUser.onboarded)
    ) {
      setSuccessMessage(
        pick(
          `Signed in as Administrator (${signedInUser.email}). Opening Admin Portal...`,
          `بطور ایڈمنسٹریٹر (${signedInUser.email}) سائن ان ہو گیا۔ ایڈمن پورٹل کھولا جا رہا ہے...`
        )
      );
      navigate('/admin', { replace: true });
      return;
    }

    if (!signedInUser.onboarded) {
      navigate('/sign-up', { replace: true });
      return;
    }

    if (!signedInUser.isAdmin && signedInUser.verificationStatus !== 'Verified') {
      setSuccessMessage(
        pick(
          `Signed in as ${signedInUser.name}. Opening your Verification Status Tracker...`,
          `${signedInUser.name} کے طور پر سائن ان ہو گیا۔ تصدیقی اسٹیٹس ٹریکر کھولا جا رہا ہے...`
        )
      );
      navigate('/verification-status', { replace: true });
      return;
    }

    const targetPath =
      requestedFrom &&
      (requestedFrom.startsWith('/admin')
        ? signedInUser.isAdmin
        : canAccessPath(signedInUser.accountType, requestedFrom))
        ? requestedFrom
        : getPostLoginPath(signedInUser);

    setSuccessMessage(
      pick(
        `Signed in as ${signedInUser.name}. Redirecting to your workspace...`,
        `${signedInUser.name} کے طور پر سائن ان ہو گیا۔ آپ کے ورک اسپیس کی طرف منتقل کیا جا رہا ہے...`
      )
    );
    navigate(targetPath, { replace: true });
  }

  async function handleEmailSignIn(event) {
    event.preventDefault();
    setFormBannerError('');

    const cleanEmail = email.trim();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setFormBannerError(pick('Enter a valid email address.', 'درست ای میل ایڈریس درج کریں۔'));
      return;
    }
    if (!password) {
      setFormBannerError(pick('Enter your password.', 'اپنا پاس ورڈ درج کریں۔'));
      return;
    }

    setSubmittingMethod('email');
    setGoogleOnlyPrompt(false);
    const result = await signInWithEmail({ email: cleanEmail, password });
    setSubmittingMethod('');

    if (!result.ok) {
      setFormBannerError(result.error);
      if (result.code === 'GOOGLE_ONLY' || (result.error && result.error.includes('Google Sign-In'))) {
        setGoogleOnlyPrompt(true);
      }
      return;
    }

    handlePostSignIn(result.user);
  }

  async function handleGoogleSignIn() {
    setFormBannerError('');
    setSubmittingMethod('google');
    const result = await signInWithGoogle();
    setSubmittingMethod('');

    if (!result.ok) {
      setFormBannerError(result.error);
      return;
    }

    handlePostSignIn(result.user);
  }

  const isBusy = Boolean(submittingMethod) || loading;

  return (
    <section className="py-12 lg:py-16 bg-[#F4F6F8] min-h-[calc(100vh-4rem)]">
      <div className="max-w-[1060px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
          {/* Left Deep Navy Corporate Panel */}
          <div className="group lg:col-span-5 rounded-2xl bg-[#0B192C] text-white border border-[#223650] overflow-hidden flex flex-col justify-between shadow-[0_14px_34px_-12px_rgba(11,25,44,0.35)]">
            <div>
              <div className="aspect-[16/9] w-full overflow-hidden border-b border-[#223650]">
                <img
                  src="/src/assets/images/corp_highway_convoy_1795869264032.jpg"
                  alt={pick(
                    'Commercial container semi-trucks operating on a divided expressway in Pakistan',
                    'پاکستان کی موٹروے پر رواں تجارتی کنٹینر ٹرک'
                  )}
                  className="w-full h-full object-cover object-center transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03]"
                />
              </div>
              <div className="p-6 sm:p-8">
                <p className="font-display text-xs font-semibold text-[#E0A82E]">
                  {pick(`${BRAND.name} · Dispatch Portal`, 'پاک ڈسپیچڈ · ڈسپیچ پورٹل')}
                </p>
                <h1 className="mt-3 font-display text-2xl font-bold tracking-tight leading-snug text-white">
                  {pick(
                    'Sign in to manage freight lanes, quotes, and active dispatches',
                    'فریٹ روٹس، بولیوں اور فعال ڈسپیچز کے انتظام کے لیے سائن ان کریں'
                  )}
                </h1>
                <p className="mt-3 text-sm text-[#CBD5E1] leading-relaxed">
                  {pick(
                    "Access your Shipper load workspace or Carrier fleet portal across Pakistan's intercity freight corridors.",
                    'پاکستان کے بین الاضلاعی فریٹ کوریڈورز پر اپنے شپر لوڈ ورک اسپیس یا کیریئر فلیٹ پورٹل تک رسائی حاصل کریں۔'
                  )}
                </p>
              </div>
            </div>

            <div className="px-6 sm:px-8 py-5 border-t border-[#223650] bg-[#0F233C] space-y-2.5 text-xs text-[#CBD5E1]">
              <div className="flex items-center justify-between gap-3">
                <span className="text-[#94A3B8]">{pick('Sign-In Methods', 'لاگ ان کے طریقے')}</span>
                <span className="font-mono text-white">
                  {pick('Email & Password · Google', 'ای میل اور پاس ورڈ · گوگل')}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-[#94A3B8]">{pick('Portal Roles', 'پورٹل کردار')}</span>
                <span className="font-mono text-white">
                  {pick('Shipper · Carrier · Admin', 'شپر · کیریئر · ایڈمن')}
                </span>
              </div>
              <p className="pt-2 border-t border-[#223650] text-[11px] text-[#94A3B8] leading-relaxed">
                {pick(
                  'Sign in with your registered company email and password, or use Google Sign-In for instant portal access.',
                  'اپنے رجسٹرڈ کمپنی ای میل اور پاس ورڈ سے سائن ان کریں، یا فوری رسائی کے لیے گوگل سائن ان استعمال کریں۔'
                )}
              </p>
            </div>
          </div>

          {/* Right White Card */}
          <div className="lg:col-span-7">
            <Card padding="lg" surface="white" className="h-full flex flex-col justify-between">
              <div>
                <div className="pb-5 border-b border-[#E2E8F0]">
                  <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0B192C]">
                    {pick('Sign In to Pak Dispatched', 'پاک ڈسپیچڈ میں سائن ان کریں')}
                  </h2>
                  <p className="mt-1 text-sm text-[#475569]">
                    {pick(
                      'Enter your email and password, or continue with your Google account.',
                      'اپنا ای میل اور پاس ورڈ درج کریں، یا اپنے گوگل اکاؤنٹ سے جاری رکھیں۔'
                    )}
                  </p>
                </div>

                {requestedFrom ? (
                  <div
                    role="status"
                    className="mt-5 rounded-lg bg-[#FEF9EC] border border-[#F3D78B] px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-[#854D0E]"
                  >
                    <Info className="h-4 w-4 shrink-0 mt-0.5 text-[#B45309]" aria-hidden="true" />
                    <span>
                      {pick('Please sign in to access', 'رسائی کے لیے براہ کرم سائن ان کریں:')}{' '}
                      <strong className="font-mono text-[#0B192C] ltr-isolate">{requestedFrom}</strong>.
                    </span>
                  </div>
                ) : null}

                {inAppBrowser ? (
                  <div
                    role="note"
                    className="mt-5 rounded-lg bg-[#FEF9EC] border border-[#F3D78B] px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-[#854D0E]"
                  >
                    <Info className="h-4 w-4 shrink-0 mt-0.5 text-[#B45309]" aria-hidden="true" />
                    <span>
                      {pick(
                        'You appear to be using an in-app browser (such as WhatsApp or Facebook). For Continue with Google, tap the menu and choose Open in Chrome / Safari.',
                        'ایسا لگتا ہے آپ واٹس ایپ یا فیس بک کے اندرونی براؤزر میں ہیں۔ گوگل سائن ان کے لیے مینو کھول کر Open in Chrome / Safari منتخب کریں۔'
                      )}
                    </span>
                  </div>
                ) : null}

                {formBannerError ? (
                  <div
                    ref={alertBannerRef}
                    role="alert"
                    className="mt-5 rounded-lg bg-[#FEF2F2] border border-[#FECACA] px-3.5 py-3 space-y-2.5 text-sm text-[#B91C1C]"
                  >
                    <div className="flex items-start gap-2.5">
                      <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{formBannerError}</span>
                    </div>
                    {googleOnlyPrompt ? (
                      <div className="ps-6">
                        <Button
                          type="button"
                          variant="primary"
                          size="sm"
                          disabled={isBusy}
                          onClick={handleGoogleSignIn}
                          rightIcon={ArrowRight}
                        >
                          {submittingMethod === 'google'
                            ? pick('Connecting Google...', 'گوگل سے منسلک ہو رہا ہے...')
                            : pick('Continue with Google Now', 'ابھی گوگل کے ساتھ جاری رکھیں')}
                        </Button>
                      </div>
                    ) : null}
                  </div>
                ) : null}

                {successMessage ? (
                  <div
                    role="status"
                    className="mt-5 rounded-lg bg-[#F0FDFA] border border-[#99F6E4] px-3.5 py-2.5 flex items-start gap-2.5 text-sm text-[#0F766E]"
                  >
                    <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                    <span className="font-medium">{successMessage}</span>
                  </div>
                ) : null}

                <form onSubmit={handleEmailSignIn} noValidate className="mt-6 space-y-4">
                  <Input
                    id="signin-email"
                    type="email"
                    label={pick('Email Address', 'ای میل ایڈریس')}
                    placeholder="operations@company.pk"
                    autoComplete="email"
                    dir="ltr"
                    required
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (formBannerError) setFormBannerError('');
                    }}
                  />

                  <div className="space-y-1.5">
                    <label
                      htmlFor="signin-password"
                      className="block text-xs font-semibold text-[#0F1E33]"
                    >
                      {pick('Password', 'پاس ورڈ')} <span className="text-[#B91C1C]">*</span>
                    </label>
                    <div className="relative">
                      <input
                        id="signin-password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="current-password"
                        dir="ltr"
                        placeholder={pick('Enter your password', 'اپنا پاس ورڈ درج کریں')}
                        value={password}
                        onChange={(e) => {
                          setPassword(e.target.value);
                          if (formBannerError) setFormBannerError('');
                        }}
                        className="w-full min-h-[42px] px-3.5 pe-10 rounded-lg bg-white border border-[#CBD5E1] text-sm text-[#0F1E33] placeholder:text-[#64748B] focus:outline-none focus:border-[#0B192C] focus:ring-2 focus:ring-[#0B192C]/10 transition-all duration-150"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={
                          showPassword
                            ? pick('Hide password', 'پاس ورڈ چھپائیں')
                            : pick('Show password', 'پاس ورڈ دکھائیں')
                        }
                        className="absolute end-2.5 top-1/2 -translate-y-1/2 h-7 w-7 rounded-md inline-flex items-center justify-center text-[#64748B] hover:text-[#0B192C] cursor-pointer"
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <Eye className="h-4 w-4" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="pt-1">
                    <Button
                      type="submit"
                      variant="accent"
                      size="lg"
                      fullWidth
                      disabled={isBusy}
                      rightIcon={ArrowRight}
                    >
                      {submittingMethod === 'email'
                        ? pick('Signing in...', 'سائن ان ہو رہا ہے...')
                        : pick('Sign In with Email', 'ای میل سے سائن ان کریں')}
                    </Button>
                  </div>
                </form>

                <div className="my-5 flex items-center gap-3">
                  <div className="h-px flex-1 bg-[#E2E8F0]" />
                  <span className="text-xs font-semibold text-[#64748B]">{pick('OR', 'یا')}</span>
                  <div className="h-px flex-1 bg-[#E2E8F0]" />
                </div>

                <Button
                  type="button"
                  variant="secondary"
                  size="lg"
                  fullWidth
                  disabled={isBusy}
                  onClick={handleGoogleSignIn}
                  rightIcon={ArrowRight}
                >
                  {submittingMethod === 'google'
                    ? pick('Signing in with Google...', 'گوگل کے ذریعے سائن ان ہو رہا ہے...')
                    : pick('Continue with Google', 'گوگل کے ساتھ جاری رکھیں')}
                </Button>

                <div className="mt-5 rounded-lg bg-[#F4F6F8] border border-[#D8E0E8] px-3.5 py-3 flex items-start gap-2.5 text-xs text-[#475569]">
                  <ShieldCheck className="h-4 w-4 text-[#0F766E] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>
                    {pick(
                      'Both Email/Password and Google accounts are protected with server-verified sessions and role-based portal access.',
                      'ای میل/پاس ورڈ اور گوگل دونوں اکاؤنٹس سرور سے تصدیق شدہ سیشن اور کردار پر مبنی پورٹل سیکیورٹی سے محفوظ ہیں۔'
                    )}
                  </span>
                </div>
              </div>

              <div className="mt-7 pt-5 border-t border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm">
                <span className="text-[#475569]">
                  {pick('Registering a new company or fleet?', 'نئی کمپنی یا فلیٹ رجسٹر کر رہے ہیں؟')}
                </span>
                <Link
                  to="/sign-up"
                  className="font-bold text-[#0B192C] hover:text-[#B47B14] inline-flex items-center gap-1.5 transition-colors"
                >
                  <span>{pick('Create Shipper or Carrier Account', 'شپر یا کیریئر اکاؤنٹ بنائیں')}</span>
                  <ArrowRight className="h-4 w-4 pd-rtl-flip" aria-hidden="true" />
                </Link>
              </div>
            </Card>
          </div>
        </div>
      </div>
    </section>
  );
}
