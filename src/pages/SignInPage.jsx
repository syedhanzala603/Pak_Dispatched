import {useState} from 'react';
import {Link, Navigate, useLocation, useNavigate} from 'react-router-dom';
import {AlertCircle, ArrowRight, CheckCircle2, Eye, EyeOff, Info} from 'lucide-react';
import {Button, Card, Checkbox, Input} from '../components/ui/index.js';
import {
  canAccessPath,
  getDashboardPathForRole,
  useAuth,
} from '../context/AuthContext.jsx';
import {BRAND} from '../styles/tokens.js';

function isValidEmailOrPhone(value) {
  const trimmed = value.trim();
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const digitsOnly = trimmed.replace(/[\s\-+()]/g, '');
  const phoneRegex = /^(92|0)?3\d{9}$|^\d{10,13}$/;
  return emailRegex.test(trimmed) || phoneRegex.test(digitsOnly);
}

export function SignInPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const {isAuthenticated, user, hasRegisteredAccounts, login} = useAuth();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [errors, setErrors] = useState({});
  const [formBannerError, setFormBannerError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  // Forgot password inline demo state
  const [forgotMode, setForgotMode] = useState(false);
  const [resetIdentifier, setResetIdentifier] = useState('');
  const [resetError, setResetError] = useState('');
  const [resetSent, setResetSent] = useState(false);

  const requestedFrom = location.state?.from;

  if (isAuthenticated && user && !successMessage) {
    const destination =
      requestedFrom && canAccessPath(user.accountType, requestedFrom)
        ? requestedFrom
        : getDashboardPathForRole(user.accountType);
    return <Navigate to={destination} replace />;
  }

  function handleFieldChange(field, value) {
    if (field === 'identifier') setIdentifier(value);
    if (field === 'password') setPassword(value);
    if (errors[field]) {
      setErrors((prev) => ({...prev, [field]: ''}));
    }
    if (formBannerError) setFormBannerError('');
  }

  function handleSignInSubmit(event) {
    event.preventDefault();
    const nextErrors = {};

    if (!identifier.trim()) {
      nextErrors.identifier = 'Enter your registered email or mobile number.';
    } else if (!isValidEmailOrPhone(identifier)) {
      nextErrors.identifier =
        'Enter a valid email address or Pakistani phone number (e.g. 0300-1234567).';
    }

    if (!password) {
      nextErrors.password = 'Enter your password.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      setFormBannerError('Please enter your email/phone and password.');
      return;
    }

    const result = login(identifier, password);
    if (!result.ok) {
      setErrors({});
      setFormBannerError(result.error);
      return;
    }

    setErrors({});
    setFormBannerError('');

    const targetPath =
      requestedFrom && canAccessPath(result.user.accountType, requestedFrom)
        ? requestedFrom
        : getDashboardPathForRole(result.user.accountType);

    setSuccessMessage(
      `Signed in as ${result.user.name}. Redirecting to your workspace...`
    );

    navigate(targetPath, {replace: true});
  }

  function handleForgotSubmit(event) {
    event.preventDefault();
    if (!resetIdentifier.trim() || !isValidEmailOrPhone(resetIdentifier)) {
      setResetError('Enter a valid email or phone number to preview a password reset.');
      return;
    }
    setResetError('');
    setResetSent(true);
  }

  return (
    <section className="py-12 lg:py-16 bg-[#F4F6F8] min-h-[calc(100vh-4rem)]">
      <div className="max-w-[1060px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
          {/* Left Deep Navy Corporate Panel */}
          <div className="lg:col-span-5 rounded-[4px] bg-[#0B192C] text-white border border-[#223650] overflow-hidden flex flex-col justify-between">
            <div>
              <div className="aspect-[16/9] w-full overflow-hidden border-b border-[#223650]">
                <img
                  src="/src/assets/images/corp_highway_convoy_1795869264032.jpg"
                  alt="Commercial container semi-trucks operating on a divided expressway in Pakistan"
                  className="w-full h-full object-cover object-center"
                />
              </div>
              <div className="p-6 sm:p-8">
                <p className="font-display text-xs font-semibold text-[#E0A82E]">
                  {BRAND.name} · Dispatch Portal
                </p>
                <h1 className="mt-3 font-display text-2xl font-bold tracking-tight leading-snug text-white">
                  Sign in to manage freight lanes, quotes, and active dispatches
                </h1>
                <p className="mt-3 text-sm text-[#CBD5E1] leading-relaxed">
                  Access your Shipper load workspace or Carrier fleet portal across
                  Pakistan&apos;s intercity freight corridors.
                </p>
              </div>
            </div>

            <div className="px-6 sm:px-8 py-5 border-t border-[#223650] bg-[#0F233C] space-y-2.5 text-xs text-[#CBD5E1]">
              <div className="flex items-center justify-between gap-3">
                <span className="text-[#94A3B8]">Account Storage</span>
                <span className="font-mono text-white">Browser Local Demo</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-[#94A3B8]">Portal Roles</span>
                <span className="font-mono text-white">Shipper · Carrier</span>
              </div>
              <p className="pt-2 border-t border-[#223650] text-[11px] text-[#94A3B8] leading-relaxed">
                Sign in with an account registered via Get Started on this browser. No external
                server or database is connected.
              </p>
            </div>
          </div>

          {/* Right White Form Card */}
          <div className="lg:col-span-7">
            <Card padding="lg" surface="white" className="h-full">
              {!forgotMode ? (
                <div>
                  <div className="pb-5 border-b border-[#E2E8F0]">
                    <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0B192C]">
                      Sign In
                    </h2>
                    <p className="mt-1 text-sm text-[#475569]">
                      Enter your saved email or phone number and password to continue.
                    </p>
                  </div>

                  {requestedFrom ? (
                    <div
                      role="status"
                      className="mt-5 rounded-[4px] bg-[#FEF9EC] border border-[#F3D78B] px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-[#854D0E]"
                    >
                      <Info className="h-4 w-4 shrink-0 mt-0.5 text-[#B45309]" aria-hidden="true" />
                      <span>
                        Please sign in to access{' '}
                        <strong className="font-mono text-[#0B192C]">{requestedFrom}</strong>.
                      </span>
                    </div>
                  ) : null}

                  {!hasRegisteredAccounts ? (
                    <div className="mt-5 rounded-[4px] bg-[#F4F6F8] border border-[#D8E0E8] px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-[#475569]">
                      <Info className="h-4 w-4 shrink-0 mt-0.5 text-[#B47B14]" aria-hidden="true" />
                      <span>
                        No demo account is registered on this browser yet.{' '}
                        <Link
                          to="/sign-up"
                          className="font-bold text-[#0B192C] underline hover:text-[#B47B14]"
                        >
                          Create a Shipper or Carrier account
                        </Link>{' '}
                        first to test portal access.
                      </span>
                    </div>
                  ) : null}

                  <form onSubmit={handleSignInSubmit} noValidate className="mt-6 space-y-4">
                    {formBannerError ? (
                      <div
                        role="alert"
                        className="rounded-[4px] bg-[#FEF2F2] border border-[#FECACA] px-3.5 py-2.5 flex items-start gap-2.5 text-sm text-[#B91C1C]"
                      >
                        <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                        <span>{formBannerError}</span>
                      </div>
                    ) : null}

                    {successMessage ? (
                      <div
                        role="status"
                        className="rounded-[4px] bg-[#F0FDFA] border border-[#99F6E4] px-3.5 py-2.5 flex items-start gap-2.5 text-sm text-[#0F766E]"
                      >
                        <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                        <span className="font-medium">{successMessage}</span>
                      </div>
                    ) : null}

                    <Input
                      id="signin-identifier"
                      name="identifier"
                      type="text"
                      label="Email or Phone Number"
                      placeholder="dispatch@company.pk or 0300-1234567"
                      required
                      value={identifier}
                      onChange={(e) => handleFieldChange('identifier', e.target.value)}
                      error={errors.identifier}
                      autoComplete="username"
                    />

                    <Input
                      id="signin-password"
                      name="password"
                      type={showPassword ? 'text' : 'password'}
                      label="Password"
                      placeholder="Enter your password"
                      required
                      value={password}
                      onChange={(e) => handleFieldChange('password', e.target.value)}
                      error={errors.password}
                      autoComplete="current-password"
                      rightElement={
                        <button
                          type="button"
                          onClick={() => setShowPassword((prev) => !prev)}
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                          className="min-h-[34px] min-w-[34px] rounded-[4px] inline-flex items-center justify-center text-[#64748B] hover:text-[#0B192C] hover:bg-[#F4F6F8] transition-colors cursor-pointer"
                        >
                          {showPassword ? (
                            <EyeOff className="h-4 w-4" aria-hidden="true" />
                          ) : (
                            <Eye className="h-4 w-4" aria-hidden="true" />
                          )}
                        </button>
                      }
                    />

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                      <Checkbox
                        id="remember-me"
                        label="Remember session"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                      />

                      <button
                        type="button"
                        onClick={() => {
                          setForgotMode(true);
                          setResetIdentifier(identifier);
                          setResetError('');
                          setResetSent(false);
                        }}
                        className="text-xs font-semibold text-[#0B192C] hover:text-[#B47B14] transition-colors cursor-pointer"
                      >
                        Forgot password?
                      </button>
                    </div>

                    <div className="pt-2">
                      <Button
                        type="submit"
                        variant="accent"
                        size="lg"
                        fullWidth
                        rightIcon={ArrowRight}
                      >
                        Sign In
                      </Button>
                    </div>
                  </form>

                  <div className="mt-7 pt-5 border-t border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm">
                    <span className="text-[#475569]">New to Pak Dispatched?</span>
                    <Link
                      to="/sign-up"
                      className="font-bold text-[#0B192C] hover:text-[#B47B14] inline-flex items-center gap-1.5 transition-colors"
                    >
                      <span>Create Account</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              ) : (
                <div>
                  <div className="pb-5 border-b border-[#E2E8F0]">
                    <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0B192C]">
                      Reset Password
                    </h2>
                    <p className="mt-1 text-sm text-[#475569]">
                      Enter your business email or phone number to preview a password recovery
                      request.
                    </p>
                  </div>

                  <form onSubmit={handleForgotSubmit} noValidate className="mt-6 space-y-4">
                    <Input
                      id="reset-identifier"
                      type="text"
                      label="Registered Email or Phone Number"
                      placeholder="dispatch@company.pk or 0300-1234567"
                      required
                      value={resetIdentifier}
                      onChange={(e) => {
                        setResetIdentifier(e.target.value);
                        if (resetError) setResetError('');
                        if (resetSent) setResetSent(false);
                      }}
                      error={resetError}
                    />

                    {resetSent ? (
                      <div
                        role="status"
                        className="rounded-[4px] bg-[#F0FDFA] border border-[#99F6E4] px-3.5 py-3 flex items-start gap-2.5 text-sm text-[#0F766E]"
                      >
                        <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                        <div>
                          <p className="font-semibold text-[#0B192C]">
                            Demo Recovery Instructions Ready
                          </p>
                          <p className="mt-0.5 text-xs text-[#475569]">
                            In a live deployment, a recovery code would be sent to{' '}
                            <span className="font-semibold text-[#0B192C]">{resetIdentifier}</span>.
                          </p>
                        </div>
                      </div>
                    ) : null}

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                      <Button
                        type="button"
                        variant="ghost"
                        onClick={() => setForgotMode(false)}
                      >
                        Back to Sign In
                      </Button>
                      <Button type="submit" variant="accent" rightIcon={ArrowRight}>
                        Send Reset Link
                      </Button>
                    </div>
                  </form>
                </div>
              )}
            </Card>
          </div>
        </div>
      </div>
    </section>
  );
}
