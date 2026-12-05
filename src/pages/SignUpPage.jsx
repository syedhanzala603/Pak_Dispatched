import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  Info,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import { Button, Card, Input, Select, TransportTypeMultiSelect } from '../components/ui/index.js';
import { KycDocumentUpload } from '../components/verification/KycDocumentUpload.jsx';
import { getPostLoginPath, isInAppMobileBrowser, useAuth } from '../context/AuthContext.jsx';
import { PAKISTAN_CITIES } from '../data/freightData.js';
import { BRAND } from '../styles/tokens.js';

const INITIAL_SHIPPER = {
  businessName: '',
  contactPerson: '',
  email: '',
  phone: '',
  city: '',
  businessAddress: '',
  ntnNumber: '',
  registrationNumber: '',
  verificationDoc: null,
};

const INITIAL_CARRIER = {
  companyName: '',
  contactPerson: '',
  email: '',
  phone: '',
  city: '',
  businessAddress: '',
  transportType: '',
  vehicleCount: '',
  ntnNumber: '',
  registrationNumber: '',
  verificationDoc: null,
};

function isValidPakistanPhone(value) {
  const digits = value.replace(/[\s\-+()]/g, '');
  return /^(92|0)?3\d{9}$|^\d{10,13}$/.test(digits);
}

export function SignUpPage({ defaultAccountType = '' }) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const {
    isAuthenticated,
    hasSession,
    firebaseUser,
    user,
    loading,
    signInWithGoogle,
    registerWithEmail,
    completeOnboarding,
    logout,
  } = useAuth();

  const initialTypeParam = searchParams.get('type') || defaultAccountType;
  const resolvedInitialType =
    initialTypeParam === 'shipper' || initialTypeParam === 'carrier' ? initialTypeParam : '';

  const [accountType, setAccountType] = useState(resolvedInitialType || 'shipper');
  const [step, setStep] = useState(resolvedInitialType && hasSession ? 2 : 1);

  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [shipperForm, setShipperForm] = useState(INITIAL_SHIPPER);
  const [carrierForm, setCarrierForm] = useState(INITIAL_CARRIER);
  const [errors, setErrors] = useState({});
  const [bannerError, setBannerError] = useState('');
  const [submittingMethod, setSubmittingMethod] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const alertBannerRef = useRef(null);
  const inAppBrowser = isInAppMobileBrowser();

  useEffect(() => {
    if (bannerError && alertBannerRef.current) {
      alertBannerRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [bannerError]);

  useEffect(() => {
    const param = searchParams.get('type') || defaultAccountType;
    if (param === 'shipper' || param === 'carrier') {
      setAccountType(param);
      if (hasSession) {
        setStep(2);
      }
      setErrors({});
      setBannerError('');
    }
  }, [searchParams, defaultAccountType, hasSession]);

  useEffect(() => {
    if (!hasSession && !user) return;
    const prefillName = user?.contactPerson || firebaseUser?.displayName || '';
    const prefillEmail = user?.email || firebaseUser?.email || '';

    setShipperForm((prev) => ({
      ...prev,
      contactPerson: prev.contactPerson || prefillName,
      email: prefillEmail || prev.email,
    }));
    setCarrierForm((prev) => ({
      ...prev,
      contactPerson: prev.contactPerson || prefillName,
      email: prefillEmail || prev.email,
    }));
  }, [hasSession, firebaseUser, user]);

  if (!loading && isAuthenticated && user && !successMessage) {
    return <Navigate to={getPostLoginPath(user)} replace />;
  }

  function handleSelectType(type) {
    setAccountType(type);
    setErrors({});
    setBannerError('');
    setSuccessMessage('');
  }

  async function handleEmailRegister(event) {
    event.preventDefault();
    setBannerError('');
    const nextErrors = {};

    const cleanEmail = regEmail.trim();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      nextErrors.regEmail = 'Enter a valid email address.';
    }
    if (!regPassword || regPassword.length < 8) {
      nextErrors.regPassword = 'Password must be at least 8 characters.';
    }
    if (regPassword !== regConfirmPassword) {
      nextErrors.regConfirmPassword = 'Passwords do not match.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setSubmittingMethod('email');
    const result = await registerWithEmail({
      email: cleanEmail,
      password: regPassword,
    });
    setSubmittingMethod('');

    if (!result.ok) {
      setBannerError(result.error);
      return;
    }

    setErrors({});
    setStep(2);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleContinueStep() {
    setBannerError('');
    if (!hasSession) {
      setSubmittingMethod('google');
      const result = await signInWithGoogle();
      setSubmittingMethod('');
      if (!result.ok) {
        setBannerError(result.error);
        return;
      }
      if (result.user.onboarded) {
        navigate(getPostLoginPath(result.user), { replace: true });
        return;
      }
    }

    setStep(2);
    setErrors({});
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function updateField(field, value) {
    if (accountType === 'shipper') {
      setShipperForm((prev) => ({ ...prev, [field]: value }));
    } else {
      setCarrierForm((prev) => ({ ...prev, [field]: value }));
    }
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
    if (bannerError) setBannerError('');
  }

  function validateForm() {
    const data = accountType === 'shipper' ? shipperForm : carrierForm;
    const nextErrors = {};

    if (accountType === 'shipper') {
      if (!data.businessName.trim()) {
        nextErrors.businessName = 'Enter your business or organization name.';
      }
    } else {
      if (!data.companyName.trim()) {
        nextErrors.companyName = 'Enter your transport company name.';
      }
    }

    if (!data.contactPerson.trim()) {
      nextErrors.contactPerson = 'Enter the primary contact person name.';
    }

    if (!data.phone.trim()) {
      nextErrors.phone = 'Enter a mobile or office phone number.';
    } else if (!isValidPakistanPhone(data.phone)) {
      nextErrors.phone = 'Enter a valid Pakistani phone number (e.g. 0300-1234567).';
    }

    if (!data.city) {
      nextErrors.city = 'Select your primary city.';
    }

    if (!data.businessAddress.trim()) {
      nextErrors.businessAddress = 'Enter your street, industrial area, or terminal address.';
    }

    if (accountType === 'carrier') {
      if (!data.transportType || !data.transportType.trim()) {
        nextErrors.transportType = 'Select at least one vehicle type in your fleet.';
      }
      const count = Number(data.vehicleCount);
      if (!data.vehicleCount || Number.isNaN(count) || count < 1) {
        nextErrors.vehicleCount = 'Enter at least 1 active vehicle in your fleet.';
      }
    }

    const cleanNtn = (data.ntnNumber || '').trim();
    const cleanReg = (data.registrationNumber || '').trim();
    if (cleanNtn.length < 5 || cleanNtn.length > 30 || !/^[A-Za-z0-9-]+$/.test(cleanNtn)) {
      nextErrors.ntnNumber = 'Enter a valid FBR NTN number (e.g., 1948271-6).';
    }
    if (cleanReg.length < 3 || cleanReg.length > 50 || !/^[A-Za-z0-9-/.\s]+$/.test(cleanReg)) {
      nextErrors.registrationNumber = 'Enter a valid SECP, Chamber, or Transport Permit number.';
    }
    if (!data.verificationDoc || !data.verificationDoc.dataUrl) {
      nextErrors.verificationDoc =
        'Upload your FBR NTN, SECP incorporation, or route permit certificate.';
    }

    return nextErrors;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!hasSession) {
      setStep(1);
      setBannerError('Please create an account with email or sign in with Google first.');
      return;
    }

    const validationErrors = validateForm();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      setBannerError('Please complete all required fields and attach your compliance certificate before submitting.');
      return;
    }

    const data = accountType === 'shipper' ? shipperForm : carrierForm;
    setSubmitting(true);
    setBannerError('');
    try {
      await completeOnboarding({
        accountType,
        companyName: accountType === 'carrier' ? data.companyName : data.businessName,
        contactPerson: data.contactPerson,
        phone: data.phone,
        city: data.city,
        businessAddress: data.businessAddress,
        transportType: accountType === 'carrier' ? data.transportType : '',
        vehicleCount: accountType === 'carrier' ? Number(data.vehicleCount) : 0,
        ntnNumber: data.ntnNumber.trim(),
        registrationNumber: data.registrationNumber.trim(),
        verificationDoc: data.verificationDoc,
      });

      setErrors({});
      setSuccessMessage(
        `${
          accountType === 'carrier' ? 'Carrier' : 'Shipper'
        } verification request submitted. Opening your Live Verification Status Tracker...`
      );
      navigate('/verification-status', { replace: true });
    } catch (error) {
      setBannerError(
        error instanceof Error ? error.message : 'Unable to save onboarding details.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  const activeData = accountType === 'shipper' ? shipperForm : carrierForm;
  const connectedEmail = user?.email || firebaseUser?.email || activeData.email;
  const isBusyStep1 = Boolean(submittingMethod) || loading;

  return (
    <section className="py-12 lg:py-16 bg-[#F4F6F8] min-h-[calc(100vh-4rem)]">
      <div className="max-w-[920px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-7">
          <div>
            <p className="font-display text-xs font-semibold text-[#B47B14]">
              {BRAND.name} · Account Onboarding
            </p>
            <h1 className="mt-1.5 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0B192C]">
              {step === 1
                ? 'Choose Your Account Type'
                : accountType === 'shipper'
                ? 'Register as a Shipper / Loader'
                : 'Register as a Carrier / Transporter'}
            </h1>
            <p className="mt-1.5 text-sm text-[#475569]">
              {step === 1
                ? 'Select your role and create an account with Email & Password or Google Sign-In.'
                : 'Complete your organization details below to activate your portal workspace.'}
            </p>
          </div>

          <p className="font-mono text-xs font-bold text-[#0B192C] whitespace-nowrap shrink-0 tabular-nums">
            Step {step} of 2
          </p>
        </div>

        {user?.isAdmin ? (
          <div className="mb-6 rounded-lg bg-[#FEF9EC] border border-[#E0A82E] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#0B192C]">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="h-4 w-4 text-[#B47B14] shrink-0" aria-hidden="true" />
              <span>
                You are signed in as a Platform Administrator (<span className="font-mono">{user.email}</span>).
              </span>
            </div>
            <Link to="/admin" className="font-bold text-[#B47B14] hover:text-[#0B192C] whitespace-nowrap shrink-0">
              Open Admin Verification Portal →
            </Link>
          </div>
        ) : null}

        {step === 1 ? (
          <Card padding="lg" surface="white">
            {inAppBrowser ? (
              <div
                role="note"
                className="mb-5 rounded-lg bg-[#FEF9EC] border border-[#F3D78B] px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-[#854D0E]"
              >
                <Info className="h-4 w-4 shrink-0 mt-0.5 text-[#B45309]" aria-hidden="true" />
                <span>
                  Opened inside an in-app browser (WhatsApp / Facebook)? Tap the browser menu and select <strong>Open in Chrome / Safari</strong> before using Google Sign-In.
                </span>
              </div>
            ) : null}

            {bannerError ? (
              <div
                ref={alertBannerRef}
                role="alert"
                className="mb-5 rounded-lg bg-[#FEF2F2] border border-[#FECACA] px-3.5 py-2.5 flex items-start gap-2.5 text-sm text-[#B91C1C]"
              >
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{bannerError}</span>
              </div>
            ) : null}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <button
                type="button"
                onClick={() => handleSelectType('shipper')}
                aria-pressed={accountType === 'shipper'}
                className={[
                  'text-left p-5 rounded-xl border-2 transition-all duration-200 cursor-pointer flex flex-col justify-between gap-5 pd-card-interactive',
                  accountType === 'shipper'
                    ? 'bg-[#F4F6F8] border-[#0B192C] shadow-[0_8px_20px_-8px_rgba(11,25,44,0.16)]'
                    : 'bg-white border-[#D8E0E8] hover:border-[#94A3B8]',
                ].join(' ')}
              >
                <div>
                  <div className="flex items-center justify-between gap-4">
                    <span
                      className={[
                        'h-10 w-10 rounded-lg flex items-center justify-center transition-colors',
                        accountType === 'shipper'
                          ? 'bg-[#0B192C] text-[#E0A82E]'
                          : 'bg-[#F4F6F8] text-[#0B192C] border border-[#D8E0E8]',
                      ].join(' ')}
                    >
                      <Building2 className="h-5 w-5" aria-hidden="true" />
                    </span>
                    {accountType === 'shipper' ? (
                      <CheckCircle2 className="h-4 w-4 text-[#0B192C]" aria-hidden="true" />
                    ) : null}
                  </div>
                  <h2 className="mt-4 font-display text-lg font-bold text-[#0B192C]">
                    Shipper / Business
                  </h2>
                  <p className="mt-1.5 text-sm text-[#475569] leading-relaxed">
                    For manufacturers, textile exporters, distributors, and wholesalers posting
                    commercial freight loads across Pakistan.
                  </p>
                </div>
                <p className="text-xs font-semibold text-[#64748B]">
                  Post loads · Compare PKR bids · Track corridor deliveries
                </p>
              </button>

              <button
                type="button"
                onClick={() => handleSelectType('carrier')}
                aria-pressed={accountType === 'carrier'}
                className={[
                  'text-left p-5 rounded-xl border-2 transition-all duration-200 cursor-pointer flex flex-col justify-between gap-5 pd-card-interactive',
                  accountType === 'carrier'
                    ? 'bg-[#F4F6F8] border-[#0B192C] shadow-[0_8px_20px_-8px_rgba(11,25,44,0.16)]'
                    : 'bg-white border-[#D8E0E8] hover:border-[#94A3B8]',
                ].join(' ')}
              >
                <div>
                  <div className="flex items-center justify-between gap-4">
                    <span
                      className={[
                        'h-10 w-10 rounded-lg flex items-center justify-center transition-colors',
                        accountType === 'carrier'
                          ? 'bg-[#0B192C] text-[#E0A82E]'
                          : 'bg-[#F4F6F8] text-[#0B192C] border border-[#D8E0E8]',
                      ].join(' ')}
                    >
                      <Truck className="h-5 w-5" aria-hidden="true" />
                    </span>
                    {accountType === 'carrier' ? (
                      <CheckCircle2 className="h-4 w-4 text-[#0B192C]" aria-hidden="true" />
                    ) : null}
                  </div>
                  <h2 className="mt-4 font-display text-lg font-bold text-[#0B192C]">
                    Carrier / Transport Company
                  </h2>
                  <p className="mt-1.5 text-sm text-[#475569] leading-relaxed">
                    For fleet operators, logistics contractors, and truck owners bidding on
                    intercity cargo shipments.
                  </p>
                </div>
                <p className="text-xs font-semibold text-[#64748B]">
                  Browse open loads · Submit bids · Manage fleet bookings
                </p>
              </button>
            </div>

            {hasSession && user ? (
              <div className="mt-7 pt-5 border-t border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <p className="text-sm text-[#475569]">
                  Signed in as <span className="font-mono text-[#0B192C]">{connectedEmail}</span>
                </p>

                <Button
                  variant="accent"
                  size="lg"
                  disabled={isBusyStep1}
                  rightIcon={ArrowRight}
                  onClick={handleContinueStep}
                >
                  {`Continue as ${accountType === 'shipper' ? 'Shipper' : 'Carrier'}`}
                </Button>
              </div>
            ) : (
              <div className="mt-7 pt-6 border-t border-[#E2E8F0] space-y-5">
                <div>
                  <h3 className="font-display text-base font-bold text-[#0B192C]">
                    Create Account with Email &amp; Password
                  </h3>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    Use any company or personal email address — no Google account required.
                  </p>
                </div>

                <form onSubmit={handleEmailRegister} noValidate className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <Input
                      id="signup-email"
                      type="email"
                      label="Email Address"
                      placeholder="dispatch@company.pk"
                      autoComplete="email"
                      required
                      value={regEmail}
                      onChange={(e) => {
                        setRegEmail(e.target.value);
                        if (errors.regEmail) setErrors((p) => ({ ...p, regEmail: '' }));
                        if (bannerError) setBannerError('');
                      }}
                      error={errors.regEmail}
                    />

                    <div className="space-y-1.5">
                      <label
                        htmlFor="signup-password"
                        className="block text-xs font-semibold text-[#0F1E33]"
                      >
                        Password <span className="text-[#B91C1C]">*</span>
                      </label>
                      <div className="relative">
                        <input
                          id="signup-password"
                          type={showPassword ? 'text' : 'password'}
                          autoComplete="new-password"
                          placeholder="Min. 8 characters"
                          value={regPassword}
                          onChange={(e) => {
                            setRegPassword(e.target.value);
                            if (errors.regPassword) setErrors((p) => ({ ...p, regPassword: '' }));
                            if (bannerError) setBannerError('');
                          }}
                          className={[
                            'w-full min-h-[42px] px-3.5 pr-10 rounded-lg bg-white border text-sm text-[#0F1E33] placeholder:text-[#64748B] focus:outline-none focus:ring-2 transition-all duration-150',
                            errors.regPassword
                              ? 'border-[#B91C1C] focus:border-[#B91C1C] focus:ring-[#B91C1C]/15'
                              : 'border-[#CBD5E1] focus:border-[#0B192C] focus:ring-[#0B192C]/10',
                          ].join(' ')}
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((prev) => !prev)}
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 h-7 w-7 rounded-md inline-flex items-center justify-center text-[#64748B] hover:text-[#0B192C] cursor-pointer"
                        >
                          {showPassword ? (
                            <EyeOff className="h-4 w-4" aria-hidden="true" />
                          ) : (
                            <Eye className="h-4 w-4" aria-hidden="true" />
                          )}
                        </button>
                      </div>
                      {errors.regPassword ? (
                        <p className="text-xs font-medium text-[#B91C1C]">{errors.regPassword}</p>
                      ) : null}
                    </div>

                    <Input
                      id="signup-confirm-password"
                      type={showPassword ? 'text' : 'password'}
                      label="Confirm Password"
                      placeholder="Re-enter password"
                      autoComplete="new-password"
                      required
                      value={regConfirmPassword}
                      onChange={(e) => {
                        setRegConfirmPassword(e.target.value);
                        if (errors.regConfirmPassword) {
                          setErrors((p) => ({ ...p, regConfirmPassword: '' }));
                        }
                        if (bannerError) setBannerError('');
                      }}
                      error={errors.regConfirmPassword}
                    />
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
                    <p className="text-sm text-[#475569]">
                      Already have an account?{' '}
                      <Link
                        to="/sign-in"
                        className="font-bold text-[#0B192C] hover:text-[#B47B14] transition-colors"
                      >
                        Sign In
                      </Link>
                    </p>

                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                      <Button
                        type="button"
                        variant="secondary"
                        size="lg"
                        disabled={isBusyStep1}
                        onClick={handleContinueStep}
                      >
                        {submittingMethod === 'google'
                          ? 'Connecting Google...'
                          : 'Continue with Google'}
                      </Button>

                      <Button
                        type="submit"
                        variant="accent"
                        size="lg"
                        disabled={isBusyStep1}
                        rightIcon={ArrowRight}
                      >
                        {submittingMethod === 'email'
                          ? 'Creating Account...'
                          : `Register as ${accountType === 'shipper' ? 'Shipper' : 'Carrier'}`}
                      </Button>
                    </div>
                  </div>
                </form>
              </div>
            )}
          </Card>
        ) : (
          <Card padding="lg" surface="white">
            <div className="pb-5 mb-6 border-b border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="h-9 w-9 rounded-lg bg-[#0B192C] text-[#E0A82E] flex items-center justify-center shrink-0">
                  {accountType === 'shipper' ? (
                    <Building2 className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Truck className="h-4 w-4" aria-hidden="true" />
                  )}
                </span>
                <div>
                  <p className="text-sm font-bold text-[#0B192C]">
                    {accountType === 'shipper'
                      ? 'Shipper / Business Onboarding'
                      : 'Carrier / Transport Company Onboarding'}
                  </p>
                  <p className="text-xs text-[#64748B]">
                    Signed in as <span className="font-mono text-[#0B192C]">{connectedEmail}</span>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    logout();
                    setStep(1);
                  }}
                >
                  Switch Account
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  leftIcon={ArrowLeft}
                  onClick={() => {
                    setStep(1);
                    setErrors({});
                    setBannerError('');
                  }}
                >
                  Change Role
                </Button>
              </div>
            </div>

            <form onSubmit={handleSubmit} noValidate className="space-y-5">
              {bannerError ? (
                <div
                  ref={alertBannerRef}
                  role="alert"
                  className="rounded-lg bg-[#FEF2F2] border border-[#FECACA] px-3.5 py-2.5 flex items-start gap-2.5 text-sm text-[#B91C1C]"
                >
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{bannerError}</span>
                </div>
              ) : null}

              {successMessage ? (
                <div
                  role="status"
                  className="rounded-lg bg-[#F0FDFA] border border-[#99F6E4] px-3.5 py-3 flex items-start gap-2.5 text-sm text-[#0F766E]"
                >
                  <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <p className="font-semibold text-[#0B192C]">Setup Complete</p>
                    <p className="mt-0.5">{successMessage}</p>
                  </div>
                </div>
              ) : null}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {accountType === 'shipper' ? (
                  <Input
                    id="shipper-business-name"
                    label="Business Name"
                    placeholder="e.g., Crescent Textile Mills (Pvt) Ltd"
                    required
                    value={shipperForm.businessName}
                    onChange={(e) => updateField('businessName', e.target.value)}
                    error={errors.businessName}
                  />
                ) : (
                  <Input
                    id="carrier-company-name"
                    label="Company Name"
                    placeholder="e.g., Khyber Freight & Logistics"
                    required
                    value={carrierForm.companyName}
                    onChange={(e) => updateField('companyName', e.target.value)}
                    error={errors.companyName}
                  />
                )}

                <Input
                  id="contact-person"
                  label="Contact Person"
                  placeholder="Full name of authorized representative"
                  required
                  value={activeData.contactPerson}
                  onChange={(e) => updateField('contactPerson', e.target.value)}
                  error={errors.contactPerson}
                />

                <Input
                  id="account-email"
                  type="email"
                  label="Account Email"
                  value={connectedEmail}
                  readOnly
                  disabled
                  hint="Linked to your registered sign-in account."
                />

                <Input
                  id="account-phone"
                  type="tel"
                  label="Phone Number"
                  placeholder="0300-1234567"
                  required
                  value={activeData.phone}
                  onChange={(e) => updateField('phone', e.target.value)}
                  error={errors.phone}
                  autoComplete="tel"
                />

                <Select
                  id="account-city"
                  label="City"
                  required
                  options={PAKISTAN_CITIES}
                  placeholder="Select city"
                  value={activeData.city}
                  onChange={(e) => updateField('city', e.target.value)}
                  error={errors.city}
                />

                <Input
                  id="business-address"
                  label="Business Address"
                  placeholder="Plot / Street, Industrial Area or Dry Port"
                  required
                  value={activeData.businessAddress}
                  onChange={(e) => updateField('businessAddress', e.target.value)}
                  error={errors.businessAddress}
                />

                {accountType === 'carrier' ? (
                  <>
                    <div className="md:col-span-2">
                      <TransportTypeMultiSelect
                        id="transport-type"
                        label="Fleet Vehicle Types (Select all that apply)"
                        required
                        value={carrierForm.transportType}
                        onChange={(val) => updateField('transportType', val)}
                        error={errors.transportType}
                      />
                    </div>

                    <Input
                      id="vehicle-count"
                      type="number"
                      min="1"
                      max="500"
                      label="Total Number of Vehicles"
                      placeholder="e.g., 12"
                      required
                      value={carrierForm.vehicleCount}
                      onChange={(e) => updateField('vehicleCount', e.target.value)}
                      error={errors.vehicleCount}
                    />
                  </>
                ) : null}

                <Input
                  id="onboarding-ntn"
                  label="FBR NTN Number"
                  placeholder="e.g., 1948271-6"
                  required
                  value={activeData.ntnNumber}
                  onChange={(e) => updateField('ntnNumber', e.target.value)}
                  error={errors.ntnNumber}
                  hint="Required for Admin company verification before dashboard unlock."
                />

                <Input
                  id="onboarding-reg-number"
                  label="SECP / Chamber / Fleet Reg. No."
                  placeholder="e.g., SECP-0084912"
                  required
                  value={activeData.registrationNumber}
                  onChange={(e) => updateField('registrationNumber', e.target.value)}
                  error={errors.registrationNumber}
                  hint="Company incorporation, chamber membership, or route permit number."
                />
              </div>

              <KycDocumentUpload
                id="onboarding-verification-doc"
                label="NTN / Company Registration Certificate"
                required
                hint="Upload FBR NTN certificate, SECP incorporation, or transport permit"
                value={activeData.verificationDoc}
                error={errors.verificationDoc}
                onChange={(doc) => updateField('verificationDoc', doc)}
                onError={(msg) => setErrors((prev) => ({ ...prev, verificationDoc: msg }))}
              />

              <div className="rounded-lg bg-[#FEF9EC] border border-[#F3D78B] px-4 py-3 flex items-start gap-2.5 text-xs text-[#854D0E]">
                <ShieldCheck className="h-4 w-4 text-[#B45309] shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  New accounts enter <strong>Administrator Compliance Review</strong> after submission. Your dashboard unlocks automatically upon Admin approval, with live tracker updates and email notifications at <span className="font-mono text-[#0B192C]">{connectedEmail}</span>.{' '}
                  <Link
                    to="/about#policies"
                    className="underline font-semibold text-[#0B192C] hover:text-[#B47B14]"
                  >
                    Review 3% Fee, KYC &amp; Delay SLA Policies
                  </Link>
                  .
                </span>
              </div>

              <div className="pt-5 border-t border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <p className="text-xs text-[#475569]">
                  Need a different account?{' '}
                  <Link
                    to="/sign-in"
                    className="font-bold text-[#0B192C] hover:text-[#B47B14]"
                  >
                    Return to Sign In
                  </Link>
                </p>

                <Button
                  type="submit"
                  variant="accent"
                  size="lg"
                  disabled={submitting}
                  rightIcon={ArrowRight}
                >
                  {submitting
                    ? 'Submitting Verification...'
                    : 'Submit for Admin Verification'}
                </Button>
              </div>
            </form>
          </Card>
        )}
      </div>
    </section>
  );
}
