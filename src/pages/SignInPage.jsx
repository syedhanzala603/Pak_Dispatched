import {useState} from 'react';
import {Link, Navigate, useLocation, useNavigate} from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Info,
  Lock,
  Mail,
  ShieldCheck,
  Truck,
} from 'lucide-react';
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

  // If already logged in (e.g. page refresh on /sign-in), redirect to permitted route or dashboard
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
      `Welcome back, ${result.user.name}. Redirecting to your workspace...`
    );

    navigate(targetPath, {replace: true});
  }

  function handleForgotSubmit(event) {
    event.preventDefault();
    if (!resetIdentifier.trim() || !isValidEmailOrPhone(resetIdentifier)) {
      setResetError('Enter a valid email or phone number to receive a demo reset link.');
      return;
    }
    setResetError('');
    setResetSent(true);
  }

  return (
    <section className="py-12 lg:py-20 bg-[#101722]">
      <div className="max-w-[1100px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          {/* Left Brand & Trust Panel */}
          <div className="lg:col-span-5 rounded-2xl bg-[#111C2A] text-[#F5F7FA] p-8 sm:p-10 flex flex-col justify-between border border-[#2D3B4D]">
            <div>
              <p className="font-mono text-xs font-medium text-[#F4B942]">
                {BRAND.name.toUpperCase()} · PORTAL ACCESS
              </p>
              <h1 className="mt-4 font-display text-3xl font-bold tracking-tight leading-tight text-[#F5F7FA]">
                Sign in to manage corridors, bids, and dispatches
              </h1>
              <p className="mt-4 text-sm text-[#AAB6C5] leading-relaxed">
                Access your shipper load board or verified carrier fleet desk across Pakistan&apos;s
                14 regional terminals.
              </p>
            </div>

            <div className="mt-10 pt-8 border-t border-[#2D3B4D] space-y-4">
              <div className="flex items-start gap-3">
                <ShieldCheck className="h-5 w-5 text-[#F4B942] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="text-sm font-semibold text-[#F5F7FA]">Verified Business Network</p>
                  <p className="text-xs text-[#AAB6C5] mt-0.5">
                    NTN &amp; CNIC screened shippers and highway operators.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Truck className="h-5 w-5 text-[#F4B942] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="text-sm font-semibold text-[#F5F7FA]">Demo Account Persistence</p>
                  <p className="text-xs text-[#AAB6C5] mt-0.5">
                    Sign in using an account created via Create Account (stored locally in your
                    browser).
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Right Form Card */}
          <div className="lg:col-span-7">
            <Card padding="lg" className="h-full">
              {!forgotMode ? (
                <div>
                  <div className="pb-6 border-b border-[#2D3B4D]">
                    <h2 className="font-display text-2xl font-bold text-[#F5F7FA]">
                      Sign In
                    </h2>
                    <p className="mt-1 text-sm text-[#AAB6C5]">
                      Enter your saved email or phone number and password to continue.
                    </p>
                  </div>

                  {requestedFrom ? (
                    <div
                      role="status"
                      className="mt-5 rounded-lg bg-[#2B2415] border border-[#5A4620] p-3.5 flex items-start gap-2.5 text-xs text-[#F4B942]"
                    >
                      <Info className="h-4 w-4 shrink-0 mt-0.5 text-[#F4B942]" aria-hidden="true" />
                      <span>
                        Please sign in to access{' '}
                        <strong className="font-mono text-[#F5F7FA]">{requestedFrom}</strong>.
                      </span>
                    </div>
                  ) : null}

                  {!hasRegisteredAccounts ? (
                    <div className="mt-5 rounded-lg bg-[#172231] border border-[#2D3B4D] p-3.5 flex items-start gap-2.5 text-xs text-[#AAB6C5]">
                      <Info className="h-4 w-4 shrink-0 mt-0.5 text-[#F4B942]" aria-hidden="true" />
                      <span>
                        No demo account has been registered on this browser yet.{' '}
                        <Link
                          to="/sign-up"
                          className="font-semibold text-[#F4B942] underline hover:text-[#F7C968]"
                        >
                          Create a Shipper or Carrier account
                        </Link>{' '}
                        first to test login.
                      </span>
                    </div>
                  ) : null}

                  <form onSubmit={handleSignInSubmit} noValidate className="mt-6 space-y-5">
                    {formBannerError ? (
                      <div
                        role="alert"
                        className="rounded-lg bg-[#31181D] border border-[#6E2C36] p-3.5 flex items-start gap-2.5 text-sm text-[#FCA5A5]"
                      >
                        <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                        <span>{formBannerError}</span>
                      </div>
                    ) : null}

                    {successMessage ? (
                      <div
                        role="status"
                        className="rounded-lg bg-[#0F2F2E] border border-[#1E5C58] p-3.5 flex items-start gap-2.5 text-sm text-[#5EEAD4]"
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
                      leftIcon={Mail}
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
                      leftIcon={Lock}
                      value={password}
                      onChange={(e) => handleFieldChange('password', e.target.value)}
                      error={errors.password}
                      autoComplete="current-password"
                      rightElement={
                        <button
                          type="button"
                          onClick={() => setShowPassword((prev) => !prev)}
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                          className="min-h-[36px] min-w-[36px] rounded-md inline-flex items-center justify-center text-[#8A99AD] hover:text-[#F5F7FA] hover:bg-[#172231] transition-colors cursor-pointer"
                        >
                          {showPassword ? (
                            <EyeOff className="h-4 w-4" aria-hidden="true" />
                          ) : (
                            <Eye className="h-4 w-4" aria-hidden="true" />
                          )}
                        </button>
                      }
                    />

                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <Checkbox
                        id="remember-me"
                        label="Remember me"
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
                        className="text-sm font-medium text-[#F4B942] hover:text-[#F7C968] transition-colors cursor-pointer"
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

                  <div className="mt-8 pt-6 border-t border-[#2D3B4D] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm">
                    <span className="text-[#AAB6C5]">New to Pak Dispatched?</span>
                    <Link
                      to="/sign-up"
                      className="font-semibold text-[#F4B942] hover:text-[#F7C968] inline-flex items-center gap-1.5 transition-colors"
                    >
                      <span>Create Account</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              ) : (
                <div>
                  <div className="pb-6 border-b border-[#2D3B4D]">
                    <h2 className="font-display text-2xl font-bold text-[#F5F7FA]">
                      Reset Your Password
                    </h2>
                    <p className="mt-1 text-sm text-[#AAB6C5]">
                      Enter your business email or phone number to simulate a password recovery
                      request.
                    </p>
                  </div>

                  <form onSubmit={handleForgotSubmit} noValidate className="mt-6 space-y-5">
                    <Input
                      id="reset-identifier"
                      type="text"
                      label="Registered Email or Phone Number"
                      placeholder="dispatch@company.pk or 0300-1234567"
                      required
                      leftIcon={Mail}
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
                        className="rounded-lg bg-[#0F2F2E] border border-[#1E5C58] p-4 flex items-start gap-2.5 text-sm text-[#5EEAD4]"
                      >
                        <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                        <div>
                          <p className="font-semibold text-[#F5F7FA]">Demo Recovery Instructions Ready</p>
                          <p className="mt-0.5 text-xs text-[#AAB6C5]">
                            In production, a reset code would be sent to{' '}
                            <span className="font-semibold text-[#F5F7FA]">{resetIdentifier}</span>.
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
