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
import { useLanguage } from '../context/LanguageContext.jsx';
import { getPakistanCityOptions } from '../i18n/domainLabels.js';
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
  const { language, pick } = useLanguage();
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

  const cityOptions = getPakistanCityOptions(language);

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
      nextErrors.regEmail = pick('Enter a valid email address.', 'درست ای میل ایڈریس درج کریں۔');
    }
    if (!regPassword || regPassword.length < 8) {
      nextErrors.regPassword = pick(
        'Password must be at least 8 characters.',
        'پاس ورڈ کم از کم 8 حروف کا ہونا چاہیے۔'
      );
    }
    if (regPassword !== regConfirmPassword) {
      nextErrors.regConfirmPassword = pick('Passwords do not match.', 'دونوں پاس ورڈ آپس میں نہیں ملتے۔');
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
        nextErrors.businessName = pick(
          'Enter your business or organization name.',
          'اپنی کمپنی یا کاروبار کا نام درج کریں۔'
        );
      }
    } else {
      if (!data.companyName.trim()) {
        nextErrors.companyName = pick(
          'Enter your transport company name.',
          'اپنی ٹرانسپورٹ کمپنی کا نام درج کریں۔'
        );
      }
    }

    if (!data.contactPerson.trim()) {
      nextErrors.contactPerson = pick(
        'Enter the primary contact person name.',
        'بنیادی رابطہ کنندہ کا نام درج کریں۔'
      );
    }

    if (!data.phone.trim()) {
      nextErrors.phone = pick('Enter a mobile or office phone number.', 'موبائل یا دفتر کا فون نمبر درج کریں۔');
    } else if (!isValidPakistanPhone(data.phone)) {
      nextErrors.phone = pick(
        'Enter a valid Pakistani phone number (e.g. 0300-1234567).',
        'درست پاکستانی فون نمبر درج کریں (مثال: 0300-1234567)۔'
      );
    }

    if (!data.city) {
      nextErrors.city = pick('Select your primary city.', 'اپنا بنیادی شہر منتخب کریں۔');
    }

    if (!data.businessAddress.trim()) {
      nextErrors.businessAddress = pick(
        'Enter your street, industrial area, or terminal address.',
        'اپنی سڑک، صنعتی علاقہ یا ٹرمینل کا پتہ درج کریں۔'
      );
    }

    if (accountType === 'carrier') {
      if (!data.transportType || !data.transportType.trim()) {
        nextErrors.transportType = pick(
          'Select at least one vehicle type in your fleet.',
          'اپنے فلیٹ میں کم از کم ایک گاڑی کی قسم منتخب کریں۔'
        );
      }
      const count = Number(data.vehicleCount);
      if (!data.vehicleCount || Number.isNaN(count) || count < 1) {
        nextErrors.vehicleCount = pick(
          'Enter at least 1 active vehicle in your fleet.',
          'اپنے فلیٹ میں کم از کم 1 فعال گاڑی درج کریں۔'
        );
      }
    }

    const cleanNtn = (data.ntnNumber || '').trim();
    const cleanReg = (data.registrationNumber || '').trim();
    if (cleanNtn.length < 5 || cleanNtn.length > 30 || !/^[A-Za-z0-9-]+$/.test(cleanNtn)) {
      nextErrors.ntnNumber = pick(
        'Enter a valid FBR NTN number (e.g., 1948271-6).',
        'درست FBR NTN نمبر درج کریں (مثال: 1948271-6)۔'
      );
    }
    if (cleanReg.length < 3 || cleanReg.length > 50 || !/^[A-Za-z0-9-/.\s]+$/.test(cleanReg)) {
      nextErrors.registrationNumber = pick(
        'Enter a valid SECP, Chamber, or Transport Permit number.',
        'درست SECP، چیمبر یا ٹرانسپورٹ پرمٹ نمبر درج کریں۔'
      );
    }
    if (!data.verificationDoc || !data.verificationDoc.dataUrl) {
      nextErrors.verificationDoc = pick(
        'Upload your FBR NTN, SECP incorporation, or route permit certificate.',
        'اپنا FBR NTN، SECP سرٹیفکیٹ یا روٹ پرمٹ اپ لوڈ کریں۔'
      );
    }

    return nextErrors;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!hasSession) {
      setStep(1);
      setBannerError(
        pick(
          'Please create an account with email or sign in with Google first.',
          'پہلے ای میل سے اکاؤنٹ بنائیں یا گوگل کے ذریعے سائن ان کریں۔'
        )
      );
      return;
    }

    const validationErrors = validateForm();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      setBannerError(
        pick(
          'Please complete all required fields and attach your compliance certificate before submitting.',
          'جمع کرانے سے پہلے تمام لازمی خانے پُر کریں اور اپنا تصدیقی سرٹیفکیٹ منسلک کریں۔'
        )
      );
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
        pick(
          `${
            accountType === 'carrier' ? 'Carrier' : 'Shipper'
          } verification request submitted. Opening your Live Verification Status Tracker...`,
          `${
            accountType === 'carrier' ? 'کیریئر' : 'شپر'
          } کی تصدیقی درخواست جمع ہو گئی۔ لائیو تصدیقی اسٹیٹس ٹریکر کھولا جا رہا ہے...`
        )
      );
      navigate('/verification-status', { replace: true });
    } catch (error) {
      setBannerError(
        error instanceof Error
          ? error.message
          : pick('Unable to save onboarding details.', 'رجسٹریشن کی تفصیلات محفوظ نہیں ہو سکیں۔')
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
              {pick(`${BRAND.name} · Account Onboarding`, 'پاک ڈسپیچڈ · اکاؤنٹ رجسٹریشن')}
            </p>
            <h1 className="mt-1.5 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0B192C]">
              {step === 1
                ? pick('Choose Your Account Type', 'اپنے اکاؤنٹ کی قسم منتخب کریں')
                : accountType === 'shipper'
                ? pick('Register as a Shipper / Loader', 'شپر / کارگو لوڈر کے طور پر رجسٹر کریں')
                : pick('Register as a Carrier / Transporter', 'کیریئر / ٹرانسپورٹر کے طور پر رجسٹر کریں')}
            </h1>
            <p className="mt-1.5 text-sm text-[#475569]">
              {step === 1
                ? pick(
                    'Select your role and create an account with Email & Password or Google Sign-In.',
                    'اپنا کردار منتخب کریں اور ای میل و پاس ورڈ یا گوگل سائن ان کے ذریعے اکاؤنٹ بنائیں۔'
                  )
                : pick(
                    'Complete your organization details below to activate your portal workspace.',
                    'اپنا پورٹل ورک اسپیس فعال کرنے کے لیے ذیل میں کمپنی کی تفصیلات مکمل کریں۔'
                  )}
            </p>
          </div>

          <p className="font-mono text-xs font-bold text-[#0B192C] whitespace-nowrap shrink-0 tabular-nums">
            {pick(`Step ${step} of 2`, `مرحلہ ${step} از 2`)}
          </p>
        </div>

        {user?.isAdmin ? (
          <div className="mb-6 rounded-lg bg-[#FEF9EC] border border-[#E0A82E] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#0B192C]">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="h-4 w-4 text-[#B47B14] shrink-0" aria-hidden="true" />
              <span>
                {pick(
                  'You are signed in as a Platform Administrator',
                  'آپ بطور پلیٹ فارم ایڈمنسٹریٹر سائن ان ہیں'
                )}{' '}
                (<span className="font-mono ltr-isolate">{user.email}</span>).
              </span>
            </div>
            <Link to="/admin" className="font-bold text-[#B47B14] hover:text-[#0B192C] whitespace-nowrap shrink-0">
              {pick('Open Admin Verification Portal →', 'ایڈمن تصدیق پورٹل کھولیں ←')}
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
                  {pick(
                    'Opened inside an in-app browser (WhatsApp / Facebook)? Tap the browser menu and select Open in Chrome / Safari before using Google Sign-In.',
                    'کیا آپ واٹس ایپ یا فیس بک کے اندرونی براؤزر میں ہیں؟ گوگل سائن ان سے پہلے مینو کھول کر Open in Chrome / Safari منتخب کریں۔'
                  )}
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
                  'text-start p-5 rounded-xl border-2 transition-all duration-200 cursor-pointer flex flex-col justify-between gap-5 pd-card-interactive',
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
                    {pick('Shipper / Business', 'شپر / کاروباری ادارہ')}
                  </h2>
                  <p className="mt-1.5 text-sm text-[#475569] leading-relaxed">
                    {pick(
                      'For manufacturers, textile exporters, distributors, and wholesalers posting commercial freight loads across Pakistan.',
                      'پاکستان بھر میں تجارتی کارگو لوڈز پوسٹ کرنے والے مینوفیکچررز، ٹیکسٹائل برآمد کنندگان اور ہول سیل ڈسٹری بیوٹرز کے لیے۔'
                    )}
                  </p>
                </div>
                <p className="text-xs font-semibold text-[#64748B]">
                  {pick(
                    'Post loads · Compare PKR bids · Track corridor deliveries',
                    'لوڈ پوسٹنگ · PKR بولیوں کا موازنہ · لائیو شپمنٹ ٹریکنگ'
                  )}
                </p>
              </button>

              <button
                type="button"
                onClick={() => handleSelectType('carrier')}
                aria-pressed={accountType === 'carrier'}
                className={[
                  'text-start p-5 rounded-xl border-2 transition-all duration-200 cursor-pointer flex flex-col justify-between gap-5 pd-card-interactive',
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
                    {pick('Carrier / Transport Company', 'کیریئر / ٹرانسپورٹ کمپنی')}
                  </h2>
                  <p className="mt-1.5 text-sm text-[#475569] leading-relaxed">
                    {pick(
                      'For fleet operators, logistics contractors, and truck owners bidding on intercity cargo shipments.',
                      'بین الاضلاعی کارگو شپمنٹس پر بولی لگانے والے فلیٹ آپریٹرز، لاجسٹکس کمپنیوں اور ٹرک مالکان کے لیے۔'
                    )}
                  </p>
                </div>
                <p className="text-xs font-semibold text-[#64748B]">
                  {pick(
                    'Browse open loads · Submit bids · Manage fleet bookings',
                    'کھلے لوڈز دیکھیں · بولیاں جمع کرائیں · فلیٹ بکنگز منظم کریں'
                  )}
                </p>
              </button>
            </div>

            {hasSession && user ? (
              <div className="mt-7 pt-5 border-t border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <p className="text-sm text-[#475569]">
                  {pick('Signed in as', 'سائن ان اکاؤنٹ:')}{' '}
                  <span className="font-mono text-[#0B192C] ltr-isolate">{connectedEmail}</span>
                </p>

                <Button
                  variant="accent"
                  size="lg"
                  disabled={isBusyStep1}
                  rightIcon={ArrowRight}
                  onClick={handleContinueStep}
                >
                  {accountType === 'shipper'
                    ? pick('Continue as Shipper', 'بطور شپر جاری رکھیں')
                    : pick('Continue as Carrier', 'بطور کیریئر جاری رکھیں')}
                </Button>
              </div>
            ) : (
              <div className="mt-7 pt-6 border-t border-[#E2E8F0] space-y-5">
                <div>
                  <h3 className="font-display text-base font-bold text-[#0B192C]">
                    {pick('Create Account with Email & Password', 'ای میل اور پاس ورڈ سے اکاؤنٹ بنائیں')}
                  </h3>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    {pick(
                      'Use any company or personal email address — no Google account required.',
                      'کوئی بھی کمپنی یا ذاتی ای میل استعمال کریں — گوگل اکاؤنٹ ضروری نہیں۔'
                    )}
                  </p>
                </div>

                <form onSubmit={handleEmailRegister} noValidate className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <Input
                      id="signup-email"
                      type="email"
                      label={pick('Email Address', 'ای میل ایڈریس')}
                      placeholder="dispatch@company.pk"
                      autoComplete="email"
                      dir="ltr"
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
                        {pick('Password', 'پاس ورڈ')} <span className="text-[#B91C1C]">*</span>
                      </label>
                      <div className="relative">
                        <input
                          id="signup-password"
                          type={showPassword ? 'text' : 'password'}
                          autoComplete="new-password"
                          dir="ltr"
                          placeholder={pick('Min. 8 characters', 'کم از کم 8 حروف')}
                          value={regPassword}
                          onChange={(e) => {
                            setRegPassword(e.target.value);
                            if (errors.regPassword) setErrors((p) => ({ ...p, regPassword: '' }));
                            if (bannerError) setBannerError('');
                          }}
                          className={[
                            'w-full min-h-[42px] px-3.5 pe-10 rounded-lg bg-white border text-sm text-[#0F1E33] placeholder:text-[#64748B] focus:outline-none focus:ring-2 transition-all duration-150',
                            errors.regPassword
                              ? 'border-[#B91C1C] focus:border-[#B91C1C] focus:ring-[#B91C1C]/15'
                              : 'border-[#CBD5E1] focus:border-[#0B192C] focus:ring-[#0B192C]/10',
                          ].join(' ')}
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
                      {errors.regPassword ? (
                        <p className="text-xs font-medium text-[#B91C1C]">{errors.regPassword}</p>
                      ) : null}
                    </div>

                    <Input
                      id="signup-confirm-password"
                      type={showPassword ? 'text' : 'password'}
                      label={pick('Confirm Password', 'پاس ورڈ کی تصدیق')}
                      placeholder={pick('Re-enter password', 'پاس ورڈ دوبارہ درج کریں')}
                      autoComplete="new-password"
                      dir="ltr"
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
                      {pick('Already have an account?', 'پہلے سے اکاؤنٹ موجود ہے؟')}{' '}
                      <Link
                        to="/sign-in"
                        className="font-bold text-[#0B192C] hover:text-[#B47B14] transition-colors"
                      >
                        {pick('Sign In', 'سائن ان کریں')}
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
                          ? pick('Connecting Google...', 'گوگل سے منسلک ہو رہا ہے...')
                          : pick('Continue with Google', 'گوگل کے ساتھ جاری رکھیں')}
                      </Button>

                      <Button
                        type="submit"
                        variant="accent"
                        size="lg"
                        disabled={isBusyStep1}
                        rightIcon={ArrowRight}
                      >
                        {submittingMethod === 'email'
                          ? pick('Creating Account...', 'اکاؤنٹ بنایا جا رہا ہے...')
                          : accountType === 'shipper'
                          ? pick('Register as Shipper', 'بطور شپر رجسٹر کریں')
                          : pick('Register as Carrier', 'بطور کیریئر رجسٹر کریں')}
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
                      ? pick('Shipper / Business Onboarding', 'شپر / کاروباری ادارے کی تفصیلات')
                      : pick('Carrier / Transport Company Onboarding', 'کیریئر / ٹرانسپورٹ کمپنی کی تفصیلات')}
                  </p>
                  <p className="text-xs text-[#64748B]">
                    {pick('Signed in as', 'سائن ان ای میل:')}{' '}
                    <span className="font-mono text-[#0B192C] ltr-isolate">{connectedEmail}</span>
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
                  {pick('Switch Account', 'اکاؤنٹ تبدیل کریں')}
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
                  {pick('Change Role', 'کردار تبدیل کریں')}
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
                    <p className="font-semibold text-[#0B192C]">
                      {pick('Setup Complete', 'رجسٹریشن مکمل ہو گئی')}
                    </p>
                    <p className="mt-0.5">{successMessage}</p>
                  </div>
                </div>
              ) : null}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {accountType === 'shipper' ? (
                  <Input
                    id="shipper-business-name"
                    label={pick('Business Name', 'کمپنی / کاروبار کا نام')}
                    placeholder={pick('e.g., Crescent Textile Mills (Pvt) Ltd', 'مثال: کریسنٹ ٹیکسٹائل ملز (پرائیویٹ) لمیٹڈ')}
                    required
                    value={shipperForm.businessName}
                    onChange={(e) => updateField('businessName', e.target.value)}
                    error={errors.businessName}
                  />
                ) : (
                  <Input
                    id="carrier-company-name"
                    label={pick('Company Name', 'ٹرانسپورٹ کمپنی کا نام')}
                    placeholder={pick('e.g., Khyber Freight & Logistics', 'مثال: خیبر فریٹ اینڈ لاجسٹکس')}
                    required
                    value={carrierForm.companyName}
                    onChange={(e) => updateField('companyName', e.target.value)}
                    error={errors.companyName}
                  />
                )}

                <Input
                  id="contact-person"
                  label={pick('Contact Person', 'رابطہ کنندہ کا نام')}
                  placeholder={pick('Full name of authorized representative', 'مجاز نمائندے کا پورا نام')}
                  required
                  value={activeData.contactPerson}
                  onChange={(e) => updateField('contactPerson', e.target.value)}
                  error={errors.contactPerson}
                />

                <Input
                  id="account-email"
                  type="email"
                  label={pick('Account Email', 'اکاؤنٹ ای میل')}
                  value={connectedEmail}
                  dir="ltr"
                  readOnly
                  disabled
                  hint={pick('Linked to your registered sign-in account.', 'آپ کے رجسٹرڈ اکاؤنٹ سے منسلک۔')}
                />

                <Input
                  id="account-phone"
                  type="tel"
                  label={pick('Phone Number', 'فون نمبر')}
                  placeholder="0300-1234567"
                  dir="ltr"
                  required
                  value={activeData.phone}
                  onChange={(e) => updateField('phone', e.target.value)}
                  error={errors.phone}
                  autoComplete="tel"
                />

                <Select
                  id="account-city"
                  label={pick('City', 'شہر')}
                  required
                  options={cityOptions}
                  placeholder={pick('Select city', 'شہر منتخب کریں')}
                  value={activeData.city}
                  onChange={(e) => updateField('city', e.target.value)}
                  error={errors.city}
                />

                <Input
                  id="business-address"
                  label={pick('Business Address', 'کاروباری پتہ')}
                  placeholder={pick(
                    'Plot / Street, Industrial Area or Dry Port',
                    'پلاٹ / گلی، صنعتی علاقہ یا ڈرائی پورٹ کا پتہ'
                  )}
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
                        label={pick(
                          'Fleet Vehicle Types (Select all that apply)',
                          'فلیٹ میں موجود گاڑیوں کی اقسام (تمام متعلقہ اقسام منتخب کریں)'
                        )}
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
                      label={pick('Total Number of Vehicles', 'گاڑیوں کی کل تعداد')}
                      placeholder="e.g., 12"
                      dir="ltr"
                      required
                      value={carrierForm.vehicleCount}
                      onChange={(e) => updateField('vehicleCount', e.target.value)}
                      error={errors.vehicleCount}
                    />
                  </>
                ) : null}

                <Input
                  id="onboarding-ntn"
                  label={pick('FBR NTN Number', 'ایف بی آر NTN نمبر')}
                  placeholder="1948271-6"
                  dir="ltr"
                  required
                  value={activeData.ntnNumber}
                  onChange={(e) => updateField('ntnNumber', e.target.value)}
                  error={errors.ntnNumber}
                  hint={pick(
                    'Required for Admin company verification before dashboard unlock.',
                    'ڈیش بورڈ کھولنے سے قبل ایڈمن تصدیق کے لیے لازمی ہے۔'
                  )}
                />

                <Input
                  id="onboarding-reg-number"
                  label={pick('SECP / Chamber / Fleet Reg. No.', 'SECP / چیمبر / فلیٹ رجسٹریشن نمبر')}
                  placeholder="SECP-0084912"
                  dir="ltr"
                  required
                  value={activeData.registrationNumber}
                  onChange={(e) => updateField('registrationNumber', e.target.value)}
                  error={errors.registrationNumber}
                  hint={pick(
                    'Company incorporation, chamber membership, or route permit number.',
                    'کمپنی رجسٹریشن، چیمبر رکنیت یا روٹ پرمٹ نمبر۔'
                  )}
                />
              </div>

              <KycDocumentUpload
                id="onboarding-verification-doc"
                label={pick('NTN / Company Registration Certificate', 'NTN / کمپنی رجسٹریشن سرٹیفکیٹ')}
                required
                hint={pick(
                  'Upload FBR NTN certificate, SECP incorporation, or transport permit',
                  'ایف بی آر NTN سرٹیفکیٹ، SECP رجسٹریشن یا ٹرانسپورٹ پرمٹ اپ لوڈ کریں'
                )}
                value={activeData.verificationDoc}
                error={errors.verificationDoc}
                onChange={(doc) => updateField('verificationDoc', doc)}
                onError={(msg) => setErrors((prev) => ({ ...prev, verificationDoc: msg }))}
              />

              <div className="rounded-lg bg-[#FEF9EC] border border-[#F3D78B] px-4 py-3 flex items-start gap-2.5 text-xs text-[#854D0E]">
                <ShieldCheck className="h-4 w-4 text-[#B45309] shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  {pick(
                    'New accounts enter Administrator Compliance Review after submission. Your dashboard unlocks automatically upon Admin approval, with live tracker updates and email notifications at',
                    'درخواست جمع کرانے کے بعد آپ کا اکاؤنٹ ایڈمنسٹریٹر کمپلائنس جائزے میں شامل ہو جائے گا۔ منظوری پر آپ کا ڈیش بورڈ خودکار طور پر کھل جائے گا اور ای میل اطلاع بھیجی جائے گی:'
                  )}{' '}
                  <span className="font-mono text-[#0B192C] ltr-isolate">{connectedEmail}</span>.{' '}
                  <Link
                    to="/about#policies"
                    className="underline font-semibold text-[#0B192C] hover:text-[#B47B14]"
                  >
                    {pick(
                      'Review 3% Fee, KYC & Delay SLA Policies',
                      '3% فیس، KYC اور تاخیر SLA پالیسیاں دیکھیں'
                    )}
                  </Link>
                  .
                </span>
              </div>

              <div className="pt-5 border-t border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <p className="text-xs text-[#475569]">
                  {pick('Need a different account?', 'دوسرے اکاؤنٹ سے سائن ان کرنا ہے؟')}{' '}
                  <Link
                    to="/sign-in"
                    className="font-bold text-[#0B192C] hover:text-[#B47B14]"
                  >
                    {pick('Return to Sign In', 'سائن ان پر واپس جائیں')}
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
                    ? pick('Submitting Verification...', 'تصدیقی درخواست جمع ہو رہی ہے...')
                    : pick('Submit for Admin Verification', 'ایڈمن تصدیق کے لیے جمع کرائیں')}
                </Button>
              </div>
            </form>
          </Card>
        )}
      </div>
    </section>
  );
}
