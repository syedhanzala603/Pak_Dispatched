import {useEffect, useState} from 'react';
import {Link, Navigate, useNavigate, useSearchParams} from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  Truck,
  User,
} from 'lucide-react';
import {Button, Card, Input, Select} from '../components/ui/index.js';
import {getDashboardPathForRole, useAuth} from '../context/AuthContext.jsx';
import {PAKISTAN_CITIES, TRANSPORT_TYPES} from '../data/freightData.js';
import {BRAND} from '../styles/tokens.js';

const INITIAL_SHIPPER = {
  businessName: '',
  contactPerson: '',
  email: '',
  phone: '',
  city: '',
  businessAddress: '',
  password: '',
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
  password: '',
};

function isValidEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

function isValidPakistanPhone(value) {
  const digits = value.replace(/[\s\-+()]/g, '');
  return /^(92|0)?3\d{9}$|^\d{10,13}$/.test(digits);
}

export function SignUpPage({defaultAccountType = ''}) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const {isAuthenticated, user, register} = useAuth();

  const initialTypeParam = searchParams.get('type') || defaultAccountType;
  const resolvedInitialType =
    initialTypeParam === 'shipper' || initialTypeParam === 'carrier' ? initialTypeParam : '';

  const [accountType, setAccountType] = useState(resolvedInitialType || 'shipper');
  const [step, setStep] = useState(resolvedInitialType ? 2 : 1);

  const [shipperForm, setShipperForm] = useState(INITIAL_SHIPPER);
  const [carrierForm, setCarrierForm] = useState(INITIAL_CARRIER);
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [bannerError, setBannerError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  useEffect(() => {
    const param = searchParams.get('type') || defaultAccountType;
    if (param === 'shipper' || param === 'carrier') {
      setAccountType(param);
      setStep(2);
      setErrors({});
      setBannerError('');
    }
  }, [searchParams, defaultAccountType]);

  if (isAuthenticated && user && !successMessage) {
    return <Navigate to={getDashboardPathForRole(user.accountType)} replace />;
  }

  function handleSelectType(type) {
    setAccountType(type);
    setErrors({});
    setBannerError('');
    setSuccessMessage('');
  }

  function handleContinueStep() {
    setStep(2);
    setErrors({});
    setBannerError('');
    window.scrollTo({top: 0, behavior: 'smooth'});
  }

  function updateField(field, value) {
    if (accountType === 'shipper') {
      setShipperForm((prev) => ({...prev, [field]: value}));
    } else {
      setCarrierForm((prev) => ({...prev, [field]: value}));
    }
    if (errors[field]) {
      setErrors((prev) => ({...prev, [field]: ''}));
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

    if (!data.email.trim()) {
      nextErrors.email = 'Enter a business email address.';
    } else if (!isValidEmail(data.email)) {
      nextErrors.email = 'Enter a valid email address (e.g. name@company.pk).';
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
      if (!data.transportType) {
        nextErrors.transportType = 'Select your primary transport type.';
      }
      const count = Number(data.vehicleCount);
      if (!data.vehicleCount || Number.isNaN(count) || count < 1) {
        nextErrors.vehicleCount = 'Enter at least 1 active vehicle in your fleet.';
      }
    }

    if (!data.password) {
      nextErrors.password = 'Create a password for your account.';
    } else if (data.password.length < 8) {
      nextErrors.password = 'Password must be at least 8 characters long.';
    }

    return nextErrors;
  }

  function handleSubmit(event) {
    event.preventDefault();
    const validationErrors = validateForm();

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      setBannerError('Please complete all required fields accurately before registering.');
      return;
    }

    const data = accountType === 'shipper' ? shipperForm : carrierForm;
    const result = register({
      accountType,
      companyName: accountType === 'carrier' ? data.companyName : data.businessName,
      contactPerson: data.contactPerson,
      email: data.email,
      phone: data.phone,
      city: data.city,
      businessAddress: data.businessAddress,
      transportType: accountType === 'carrier' ? data.transportType : '',
      vehicleCount: accountType === 'carrier' ? data.vehicleCount : '',
      password: data.password,
    });

    if (!result.ok) {
      setBannerError(result.error);
      return;
    }

    setErrors({});
    setBannerError('');
    setSuccessMessage(
      `${
        accountType === 'carrier' ? 'Carrier' : 'Shipper'
      } account created and signed in. Redirecting...`
    );

    navigate(getDashboardPathForRole(result.user.accountType), {replace: true});
  }

  const activeData = accountType === 'shipper' ? shipperForm : carrierForm;

  return (
    <section className="py-12 lg:py-20 bg-[#101722]">
      <div className="max-w-[960px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="font-mono text-xs font-medium text-[#F4B942]">
              {BRAND.name.toUpperCase()} · ACCOUNT REGISTRATION
            </p>
            <h1 className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#F5F7FA]">
              {step === 1
                ? 'Choose Your Account Type'
                : accountType === 'shipper'
                ? 'Register as a Shipper / Business'
                : 'Register as a Carrier / Transport Company'}
            </h1>
            <p className="mt-2 text-sm sm:text-base text-[#AAB6C5]">
              {step === 1
                ? 'Select how your organization will use Pak Dispatched to tailor your onboarding.'
                : 'Complete your organization details below to create your demo account.'}
            </p>
          </div>

          <p className="font-mono text-xs text-[#F4B942] whitespace-nowrap shrink-0 tabular-nums">
            Step {step} of 2
          </p>
        </div>

        {step === 1 ? (
          <Card padding="lg">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <button
                type="button"
                onClick={() => handleSelectType('shipper')}
                aria-pressed={accountType === 'shipper'}
                className={[
                  'text-left p-6 rounded-xl border transition-all duration-150 cursor-pointer flex flex-col justify-between gap-6',
                  accountType === 'shipper'
                    ? 'bg-[#172231] border-[#F4B942] ring-1 ring-[#F4B942]'
                    : 'bg-[#111C2A] border-[#2D3B4D] hover:border-[#4A5E78]',
                ].join(' ')}
              >
                <div>
                  <div className="flex items-center justify-between gap-4">
                    <span
                      className={[
                        'h-11 w-11 rounded-xl flex items-center justify-center transition-colors',
                        accountType === 'shipper'
                          ? 'bg-[#F4B942] text-[#101722]'
                          : 'bg-[#1C2A3A] text-[#F4B942] border border-[#2D3B4D]',
                      ].join(' ')}
                    >
                      <Building2 className="h-5 w-5" aria-hidden="true" />
                    </span>
                    {accountType === 'shipper' ? (
                      <CheckCircle2 className="h-5 w-5 text-[#F4B942]" aria-hidden="true" />
                    ) : null}
                  </div>
                  <h2 className="mt-5 font-display text-xl font-bold text-[#F5F7FA]">
                    Shipper / Business
                  </h2>
                  <p className="mt-2 text-sm text-[#AAB6C5] leading-relaxed">
                    For manufacturers, textile exporters, distributors, and wholesalers posting
                    commercial freight loads across Pakistan.
                  </p>
                </div>
                <p className="text-xs font-medium text-[#8A99AD]">
                  Post loads · Compare PKR bids · Track corridor deliveries
                </p>
              </button>

              <button
                type="button"
                onClick={() => handleSelectType('carrier')}
                aria-pressed={accountType === 'carrier'}
                className={[
                  'text-left p-6 rounded-xl border transition-all duration-150 cursor-pointer flex flex-col justify-between gap-6',
                  accountType === 'carrier'
                    ? 'bg-[#172231] border-[#F4B942] ring-1 ring-[#F4B942]'
                    : 'bg-[#111C2A] border-[#2D3B4D] hover:border-[#4A5E78]',
                ].join(' ')}
              >
                <div>
                  <div className="flex items-center justify-between gap-4">
                    <span
                      className={[
                        'h-11 w-11 rounded-xl flex items-center justify-center transition-colors',
                        accountType === 'carrier'
                          ? 'bg-[#F4B942] text-[#101722]'
                          : 'bg-[#1C2A3A] text-[#F4B942] border border-[#2D3B4D]',
                      ].join(' ')}
                    >
                      <Truck className="h-5 w-5" aria-hidden="true" />
                    </span>
                    {accountType === 'carrier' ? (
                      <CheckCircle2 className="h-5 w-5 text-[#F4B942]" aria-hidden="true" />
                    ) : null}
                  </div>
                  <h2 className="mt-5 font-display text-xl font-bold text-[#F5F7FA]">
                    Carrier / Transport Company
                  </h2>
                  <p className="mt-2 text-sm text-[#AAB6C5] leading-relaxed">
                    For fleet operators, logistics contractors, and truck owners bidding on
                    verified intercity cargo shipments.
                  </p>
                </div>
                <p className="text-xs font-medium text-[#8A99AD]">
                  Browse verified loads · Submit bids · Reduce empty returns
                </p>
              </button>
            </div>

            <div className="mt-8 pt-6 border-t border-[#2D3B4D] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <p className="text-sm text-[#AAB6C5]">
                Already have an account?{' '}
                <Link
                  to="/sign-in"
                  className="font-semibold text-[#F4B942] hover:text-[#F7C968] transition-colors"
                >
                  Sign In
                </Link>
              </p>

              <Button
                variant="accent"
                size="lg"
                rightIcon={ArrowRight}
                onClick={handleContinueStep}
              >
                Continue as {accountType === 'shipper' ? 'Shipper' : 'Carrier'}
              </Button>
            </div>
          </Card>
        ) : (
          <Card padding="lg">
            <div className="pb-6 mb-6 border-b border-[#2D3B4D] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="h-10 w-10 rounded-lg bg-[#101722] border border-[#2D3B4D] text-[#F4B942] flex items-center justify-center shrink-0">
                  {accountType === 'shipper' ? (
                    <Building2 className="h-5 w-5" aria-hidden="true" />
                  ) : (
                    <Truck className="h-5 w-5" aria-hidden="true" />
                  )}
                </span>
                <div>
                  <p className="text-sm font-semibold text-[#F5F7FA]">
                    {accountType === 'shipper'
                      ? 'Shipper / Business Registration'
                      : 'Carrier / Transport Company Registration'}
                  </p>
                  <p className="text-xs text-[#8A99AD]">
                    Demo credentials will be saved to your browser for future sign-in
                  </p>
                </div>
              </div>

              <Button
                type="button"
                variant="ghost"
                size="sm"
                leftIcon={ArrowLeft}
                onClick={() => {
                  setStep(1);
                  setErrors({});
                  setBannerError('');
                }}
              >
                Change Account Type
              </Button>
            </div>

            <form onSubmit={handleSubmit} noValidate className="space-y-6">
              {bannerError ? (
                <div
                  role="alert"
                  className="rounded-lg bg-[#31181D] border border-[#6E2C36] p-3.5 flex items-start gap-2.5 text-sm text-[#FCA5A5]"
                >
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{bannerError}</span>
                </div>
              ) : null}

              {successMessage ? (
                <div
                  role="status"
                  className="rounded-lg bg-[#0F2F2E] border border-[#1E5C58] p-4 flex items-start gap-2.5 text-sm text-[#5EEAD4]"
                >
                  <CheckCircle2 className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <p className="font-semibold text-[#F5F7FA]">Registration Complete</p>
                    <p className="mt-0.5">{successMessage}</p>
                  </div>
                </div>
              ) : null}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {accountType === 'shipper' ? (
                  <Input
                    id="shipper-business-name"
                    label="Business Name"
                    placeholder="e.g., Crescent Textile Mills (Pvt) Ltd"
                    required
                    leftIcon={Building2}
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
                    leftIcon={Truck}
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
                  leftIcon={User}
                  value={activeData.contactPerson}
                  onChange={(e) => updateField('contactPerson', e.target.value)}
                  error={errors.contactPerson}
                />

                <Input
                  id="account-email"
                  type="email"
                  label="Email"
                  placeholder="operations@company.pk"
                  required
                  leftIcon={Mail}
                  value={activeData.email}
                  onChange={(e) => updateField('email', e.target.value)}
                  error={errors.email}
                  autoComplete="email"
                />

                <Input
                  id="account-phone"
                  type="tel"
                  label="Phone Number"
                  placeholder="0300-1234567"
                  required
                  leftIcon={Phone}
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
                  leftIcon={MapPin}
                  value={activeData.businessAddress}
                  onChange={(e) => updateField('businessAddress', e.target.value)}
                  error={errors.businessAddress}
                />

                {accountType === 'carrier' ? (
                  <>
                    <Select
                      id="transport-type"
                      label="Transport Type"
                      required
                      options={TRANSPORT_TYPES}
                      placeholder="Select primary fleet type"
                      value={carrierForm.transportType}
                      onChange={(e) => updateField('transportType', e.target.value)}
                      error={errors.transportType}
                    />

                    <Input
                      id="vehicle-count"
                      type="number"
                      min="1"
                      max="500"
                      label="Number of Vehicles"
                      placeholder="e.g., 12"
                      required
                      leftIcon={Truck}
                      value={carrierForm.vehicleCount}
                      onChange={(e) => updateField('vehicleCount', e.target.value)}
                      error={errors.vehicleCount}
                    />
                  </>
                ) : null}

                <div className="md:col-span-2">
                  <Input
                    id="account-password"
                    type={showPassword ? 'text' : 'password'}
                    label="Password"
                    placeholder="Minimum 8 characters"
                    required
                    leftIcon={Lock}
                    hint="Use at least 8 characters for your demo account."
                    value={activeData.password}
                    onChange={(e) => updateField('password', e.target.value)}
                    error={errors.password}
                    autoComplete="new-password"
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
                </div>
              </div>

              <div className="pt-6 border-t border-[#2D3B4D] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <p className="text-xs text-[#AAB6C5] inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-[#5EEAD4] shrink-0" aria-hidden="true" />
                  <span>
                    Already registered?{' '}
                    <Link
                      to="/sign-in"
                      className="font-semibold text-[#F4B942] hover:text-[#F7C968]"
                    >
                      Sign In
                    </Link>
                  </span>
                </p>

                <Button
                  type="submit"
                  variant="accent"
                  size="lg"
                  rightIcon={ArrowRight}
                >
                  Create {accountType === 'shipper' ? 'Shipper' : 'Carrier'} Account
                </Button>
              </div>
            </form>
          </Card>
        )}
      </div>
    </section>
  );
}
