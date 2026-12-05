import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  CheckCircle2,
  Download,
  ExternalLink,
  FileText,
  LogOut,
  Mail,
  MapPin,
  Phone,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  Sparkles,
  Truck,
  XCircle,
} from 'lucide-react';
import { getDashboardPathForRole, useAuth } from '../../context/AuthContext.jsx';
import { useLanguage } from '../../context/LanguageContext.jsx';
import { apiFetch } from '../../lib/api.ts';
import { AdminFinancialDesk } from '../../components/admin/AdminFinancialDesk.jsx';
import { AdminFleetKycPanel } from '../../components/admin/AdminFleetKycPanel.jsx';
import { AdminRecordsExplorer } from '../../components/admin/AdminRecordsExplorer.jsx';
import { AccountPasswordCard } from '../../components/auth/AccountPasswordCard.jsx';
import { Button, Card, Textarea, VerificationBadge } from '../../components/ui/index.js';
import { tCity, tPriority, tRole, tStatus, tTruckType } from '../../i18n/domainLabels.js';

const STATUS_TABS = ['All', 'Pending', 'Verified', 'Rejected', 'Unverified'];

const SAFE_IMAGE_DATA_URL_RE = /^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/;
const SAFE_PDF_DATA_URL_RE = /^data:application\/pdf;base64,[A-Za-z0-9+/=]+$/;

function isSafeImageDoc(doc) {
  return (
    doc &&
    ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'].includes(
      String(doc.mimeType || '').toLowerCase()
    ) &&
    typeof doc.dataUrl === 'string' &&
    SAFE_IMAGE_DATA_URL_RE.test(doc.dataUrl)
  );
}

function isSafePdfDoc(doc) {
  return (
    doc &&
    String(doc.mimeType || '').toLowerCase() === 'application/pdf' &&
    typeof doc.dataUrl === 'string' &&
    SAFE_PDF_DATA_URL_RE.test(doc.dataUrl)
  );
}

function recomputeSummary(list) {
  return {
    total: list.length,
    pending: list.filter((c) => c.verificationStatus === 'Pending').length,
    verified: list.filter((c) => c.verificationStatus === 'Verified').length,
    rejected: list.filter((c) => c.verificationStatus === 'Rejected').length,
    unverified: list.filter((c) => c.verificationStatus === 'Unverified').length,
  };
}

export function AdminVerificationPage() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { language, pick } = useLanguage();
  const [companies, setCompanies] = useState([]);
  const [summary, setSummary] = useState({
    total: 0,
    pending: 0,
    verified: 0,
    rejected: 0,
    unverified: 0,
  });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [statusFilter, setStatusFilter] = useState('All');
  const [roleFilter, setRoleFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedId, setSelectedId] = useState(null);

  const [reviewNotes, setReviewNotes] = useState('');
  const [actionError, setActionError] = useState('');
  const [actionSuccess, setActionSuccess] = useState('');
  const [submittingDecision, setSubmittingDecision] = useState(false);

  const [aiReports, setAiReports] = useState({});
  const [runningAiVerify, setRunningAiVerify] = useState(false);
  const [aiVerifyError, setAiVerifyError] = useState('');

  const [activeSection, setActiveSection] = useState('verification');
  const [overview, setOverview] = useState(null);
  const [fleetKyc, setFleetKyc] = useState(null);

  const fetchCompanies = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const [companiesRes, overviewRes, fleetKycRes] = await Promise.all([
        apiFetch('/api/admin/companies'),
        apiFetch('/api/admin/overview'),
        apiFetch('/api/admin/fleet-kyc'),
      ]);
      const list = companiesRes.companies || [];
      setCompanies(list);
      setSummary(companiesRes.summary || recomputeSummary(list));
      setOverview(overviewRes);
      setFleetKyc(fleetKycRes);
      setSelectedId((prev) => {
        if (prev && list.some((c) => c.id === prev)) return prev;
        return list[0]?.id ?? null;
      });
    } catch (error) {
      setLoadError(
        error instanceof Error
          ? error.message
          : pick('Unable to load admin portal data.', 'ایڈمن پورٹل کا ڈیٹا لوڈ نہیں ہو سکا۔')
      );
    } finally {
      setLoading(false);
    }
  }, [pick]);

  useEffect(() => {
    fetchCompanies();
  }, [fetchCompanies]);

  const filteredCompanies = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return companies.filter((company) => {
      if (statusFilter !== 'All' && company.verificationStatus !== statusFilter) {
        return false;
      }
      if (roleFilter !== 'all' && company.accountType !== roleFilter) {
        return false;
      }
      if (!q) return true;
      return (
        company.companyName.toLowerCase().includes(q) ||
        company.code.toLowerCase().includes(q) ||
        company.ntnNumber.toLowerCase().includes(q) ||
        company.registrationNumber.toLowerCase().includes(q) ||
        company.city.toLowerCase().includes(q) ||
        company.email.toLowerCase().includes(q)
      );
    });
  }, [companies, statusFilter, roleFilter, searchQuery]);

  const selectedCompany = useMemo(() => {
    if (filteredCompanies.length === 0) return null;
    return (
      filteredCompanies.find((c) => c.id === selectedId) || filteredCompanies[0] || null
    );
  }, [filteredCompanies, selectedId]);

  useEffect(() => {
    if (selectedCompany) {
      setReviewNotes(selectedCompany.verificationNotes || '');
      setActionError('');
      setAiVerifyError('');
    }
  }, [selectedCompany?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const currentAiReport = selectedCompany ? aiReports[selectedCompany.id] || null : null;

  async function handleRunAiCompanyCheck() {
    if (!selectedCompany) return;
    setAiVerifyError('');
    setRunningAiVerify(true);
    try {
      const data = await apiFetch(
        `/api/admin/companies/${encodeURIComponent(selectedCompany.id)}/ai-verify`,
        { method: 'POST' }
      );
      setAiReports((prev) => ({
        ...prev,
        [selectedCompany.id]: {
          duplicateFlags: data.duplicateFlags || [],
          analysis: data.analysis,
        },
      }));
    } catch (error) {
      setAiVerifyError(
        error instanceof Error
          ? error.message
          : pick('Unable to run AI document verification.', 'AI دستاویز تصدیق نہیں ہو سکی۔')
      );
    } finally {
      setRunningAiVerify(false);
    }
  }

  async function handleReviewDecision(nextStatus) {
    if (!selectedCompany) return;
    setActionError('');
    setActionSuccess('');

    const trimmedNotes = reviewNotes.trim();
    if (nextStatus === 'Rejected' && trimmedNotes.length < 5) {
      setActionError(
        pick(
          'Please enter a short rejection reason (at least 5 characters) before rejecting.',
          'مسترد کرنے سے پہلے براہ کرم کم از کم 5 حروف کی مختصر وجہ درج کریں۔'
        )
      );
      return;
    }

    setSubmittingDecision(true);
    try {
      const data = await apiFetch(
        `/api/admin/companies/${encodeURIComponent(selectedCompany.id)}/verification`,
        {
          method: 'PATCH',
          body: JSON.stringify({
            status: nextStatus,
            notes: trimmedNotes,
          }),
        }
      );

      const updatedCompany = data.company;
      setCompanies((prev) => {
        const nextList = prev.map((c) => (c.id === updatedCompany.id ? updatedCompany : c));
        setSummary(recomputeSummary(nextList));
        return nextList;
      });
      const emailNote = data.notification?.emailStatus
        ? pick(
            ` · Notification logged (${data.notification.emailStatus})`,
            ` · اطلاع درج ہو گئی (${data.notification.emailStatus})`
          )
        : '';
      setActionSuccess(
        pick(
          `${updatedCompany.companyName} updated to ${updatedCompany.verificationStatus}${emailNote}.`,
          `${updatedCompany.companyName} کا اسٹیٹس "${tStatus(updatedCompany.verificationStatus, language)}" کر دیا گیا${emailNote}۔`
        )
      );
    } catch (error) {
      setActionError(
        error instanceof Error
          ? error.message
          : pick('Unable to update verification decision.', 'تصدیق کا فیصلہ اپ ڈیٹ نہیں ہو سکا۔')
      );
    } finally {
      setSubmittingDecision(false);
    }
  }

  const returnPath = user?.onboarded ? getDashboardPathForRole(user.accountType) : '/';
  const returnLabel = user?.onboarded
    ? pick('Back to Portal', 'پورٹل پر واپس')
    : pick('Back to Home', 'ہوم پر واپس');

  return (
    <section className="py-8 lg:py-10 bg-[#F4F6F8] min-h-[calc(100vh-4rem)]">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Top Admin Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-[#D8E0E8]">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-[#B47B14]">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              <span>
                {pick(
                  'Pak Dispatched · Platform Compliance Console',
                  'پاک ڈسپیچڈ · پلیٹ فارم کمپلائنس کنسول'
                )}
              </span>
            </div>
            <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0B192C]">
              {pick('Company Verification & Admin Portal', 'کمپنی تصدیق اور ایڈمن پورٹل')}
            </h1>
            <p className="mt-1 text-sm text-[#475569]">
              {pick(
                'Inspect Shipper & Carrier NTN numbers, business registrations, and documents. Signed in as',
                'شپر اور کیریئر کے NTN نمبر، کاروباری رجسٹریشن اور دستاویزات کی جانچ کریں۔ لاگ ان شدہ اکاؤنٹ:'
              )}{' '}
              <span className="font-mono text-[#0B192C] ltr-isolate inline-block">{user?.email}</span>.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              leftIcon={RefreshCw}
              onClick={fetchCompanies}
              disabled={loading}
            >
              {pick('Refresh Queue', 'قطار تازہ کریں')}
            </Button>
            {user?.onboarded ? (
              <Link to={returnPath}>
                <Button type="button" variant="primary" size="sm" leftIcon={ArrowLeft}>
                  {returnLabel}
                </Button>
              </Link>
            ) : null}
            <Button
              type="button"
              variant="ghost"
              size="sm"
              leftIcon={LogOut}
              onClick={async () => {
                await logout();
                navigate('/sign-in', { replace: true });
              }}
            >
              {pick('Logout', 'لاگ آؤٹ')}
            </Button>
          </div>
        </div>

        {/* 4-Column Summary Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 border border-[#D8E0E8] rounded-xl overflow-hidden bg-white shadow-[0_1px_2px_rgba(11,25,44,0.04)] divide-y lg:divide-y-0 lg:divide-x divide-[#E2E8F0]">
          <div className="px-5 py-4">
            <p className="text-xs font-semibold text-[#64748B]">
              {pick('Total Organizations', 'کل ادارے')}
            </p>
            <p className="mt-1.5 font-display text-2xl font-bold text-[#0B192C] tabular-nums ltr-isolate inline-block">
              {summary.total}
            </p>
            <p className="mt-0.5 text-xs text-[#475569]">
              {pick('Onboarded Shippers & Carriers', 'رجسٹرڈ شپرز اور کیریئرز')}
            </p>
          </div>
          <div className="px-5 py-4">
            <p className="text-xs font-semibold text-[#B45309]">
              {pick('Pending Review', 'زیر غور درخواستیں')}
            </p>
            <p className="mt-1.5 font-display text-2xl font-bold text-[#B45309] tabular-nums ltr-isolate inline-block">
              {summary.pending}
            </p>
            <p className="mt-0.5 text-xs text-[#475569]">
              {pick('Awaiting NTN & document approval', 'NTN اور دستاویزات کی منظوری کے منتظر')}
            </p>
          </div>
          <div className="px-5 py-4">
            <p className="text-xs font-semibold text-[#0F766E]">
              {pick('Verified Companies', 'تصدیق شدہ کمپنیاں')}
            </p>
            <p className="mt-1.5 font-display text-2xl font-bold text-[#0F766E] tabular-nums ltr-isolate inline-block">
              {summary.verified}
            </p>
            <p className="mt-0.5 text-xs text-[#475569]">
              {pick('Approved marketplace partners', 'منظور شدہ مارکیٹ پلیس پارٹنرز')}
            </p>
          </div>
          <div className="px-5 py-4">
            <p className="text-xs font-semibold text-[#475569]">
              {pick('Rejected / Unverified', 'مسترد / غیر تصدیق شدہ')}
            </p>
            <p className="mt-1.5 font-display text-2xl font-bold text-[#0B192C] tabular-nums ltr-isolate inline-block">
              {summary.rejected + summary.unverified}
            </p>
            <p className="mt-0.5 text-xs text-[#475569]">
              <span className="ltr-isolate">{summary.rejected}</span>{' '}
              {pick('rejected', 'مسترد')} ·{' '}
              <span className="ltr-isolate">{summary.unverified}</span>{' '}
              {pick('unverified', 'غیر تصدیق شدہ')}
            </p>
          </div>
        </div>

        {/* Admin Section Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {[
            {
              id: 'verification',
              label: pick('Company Verification', 'کمپنی تصدیق'),
              count: summary.total,
            },
            {
              id: 'fleet_kyc',
              label: pick('Driver & Vehicle KYC', 'ڈرائیور اور گاڑی KYC'),
              count: fleetKyc?.summary?.total ?? 0,
            },
            {
              id: 'financials',
              label: pick('Revenue & Escrow (3%)', 'آمدنی اور ایسکرو (3%)'),
              count: overview?.counts?.escrowTransactions ?? 0,
            },
            { id: 'users', label: pick('Users', 'صارفین'), count: overview?.counts?.users ?? 0 },
            { id: 'loads', label: pick('Loads', 'لوڈز'), count: overview?.counts?.loads ?? 0 },
            { id: 'bids', label: pick('Bids', 'بولیاں'), count: overview?.counts?.bids ?? 0 },
            {
              id: 'shipments',
              label: pick('Shipments', 'شپمنٹس'),
              count: overview?.counts?.shipments ?? 0,
            },
            {
              id: 'fleet',
              label: pick('Fleet & Drivers', 'فلیٹ اور ڈرائیورز'),
              count: (overview?.counts?.vehicles ?? 0) + (overview?.counts?.drivers ?? 0),
            },
            {
              id: 'complaints',
              label: pick('Complaints', 'شکایات'),
              count: overview?.counts?.complaints ?? 0,
            },
            {
              id: 'inquiries',
              label: pick('Contact Inquiries', 'رابطہ پیغامات'),
              count: overview?.counts?.contactInquiries ?? 0,
            },
            {
              id: 'security',
              label: pick('Account Security', 'اکاؤنٹ سکیورٹی'),
              count: user?.hasPassword ? pick('OK', 'محفوظ') : pick('Setup', 'سیٹ اپ'),
            },
          ].map((tab) => {
            const active = activeSection === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveSection(tab.id)}
                className={[
                  'px-3.5 py-2 rounded-lg text-xs font-semibold transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer border inline-flex items-center gap-2',
                  active
                    ? 'bg-[#0B192C] text-white border-[#0B192C] shadow-xs'
                    : 'bg-white text-[#475569] border-[#D8E0E8] hover:border-[#0B192C] hover:text-[#0B192C]',
                ].join(' ')}
              >
                <span>{tab.label}</span>
                <span
                  className={[
                    'font-mono text-[11px] tabular-nums ltr-isolate',
                    active ? 'text-[#E0A82E]' : 'text-[#64748B]',
                  ].join(' ')}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {activeSection === 'security' ? (
          <AccountPasswordCard />
        ) : activeSection === 'financials' ? (
          <AdminFinancialDesk />
        ) : activeSection === 'fleet_kyc' ? (
          <AdminFleetKycPanel
            fleetKyc={fleetKyc}
            loading={loading}
            onItemUpdated={(kind, updatedItem) => {
              setFleetKyc((prev) => {
                if (!prev) return prev;
                const nextDrivers =
                  kind === 'driver'
                    ? prev.drivers.map((d) => (d.id === updatedItem.id ? updatedItem : d))
                    : prev.drivers;
                const nextVehicles =
                  kind === 'vehicle'
                    ? prev.vehicles.map((v) => (v.id === updatedItem.id ? updatedItem : v))
                    : prev.vehicles;
                const all = [...nextDrivers, ...nextVehicles];
                return {
                  drivers: nextDrivers,
                  vehicles: nextVehicles,
                  summary: {
                    total: all.length,
                    pending: all.filter((i) => i.kycStatus === 'Pending').length,
                    verified: all.filter((i) => i.kycStatus === 'Verified').length,
                    rejected: all.filter((i) => i.kycStatus === 'Rejected').length,
                    unverified: all.filter((i) => i.kycStatus === 'Unverified').length,
                  },
                };
              });
              setOverview((prev) => {
                if (!prev) return prev;
                if (kind === 'driver') {
                  return {
                    ...prev,
                    drivers: prev.drivers.map((d) =>
                      d.id === updatedItem.id ? { ...d, kycStatus: updatedItem.kycStatus } : d
                    ),
                  };
                }
                return {
                  ...prev,
                  vehicles: prev.vehicles.map((v) =>
                    v.id === updatedItem.id ? { ...v, kycStatus: updatedItem.kycStatus } : v
                  ),
                };
              });
            }}
          />
        ) : activeSection !== 'verification' ? (
          <AdminRecordsExplorer
            activeSection={activeSection}
            overview={overview}
            loading={loading}
          />
        ) : (
          <>
            {/* Filter & Search Toolbar */}
        <Card padding="sm" surface="white">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {STATUS_TABS.map((tab) => {
                const active = statusFilter === tab;
                return (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setStatusFilter(tab)}
                    className={[
                      'px-3 py-1.5 rounded-lg text-xs font-semibold transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer border',
                      active
                        ? 'bg-[#0B192C] text-white border-[#0B192C] shadow-xs'
                        : 'bg-[#F4F6F8] text-[#475569] border-[#D8E0E8] hover:text-[#0B192C] hover:bg-white',
                    ].join(' ')}
                  >
                    {tab === 'All' ? pick('All', 'تمام') : tStatus(tab, language)}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              <div className="flex items-center gap-1 bg-[#F4F6F8] p-1 rounded-lg border border-[#D8E0E8]">
                {[
                  { value: 'all', label: pick('All Roles', 'تمام اکاؤنٹس') },
                  { value: 'shipper', label: pick('Shippers', 'شپرز') },
                  { value: 'carrier', label: pick('Carriers', 'کیریئرز') },
                ].map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setRoleFilter(opt.value)}
                    className={[
                      'px-2.5 py-1 rounded-md text-xs font-semibold transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer',
                      roleFilter === opt.value
                        ? 'bg-white text-[#0B192C] border border-[#CBD5E1] shadow-xs'
                        : 'text-[#64748B] hover:text-[#0B192C]',
                    ].join(' ')}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <div className="relative">
                <Search
                  className="h-3.5 w-3.5 text-[#64748B] absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={pick(
                    'Search company, NTN, reg no...',
                    'کمپنی، NTN یا رجسٹریشن نمبر تلاش کریں...'
                  )}
                  aria-label={pick('Search organizations', 'ادارے تلاش کریں')}
                  className="h-9 w-full sm:w-64 rounded-lg border border-[#CBD5E1] bg-white ps-8 pe-3 text-xs text-[#0F1E33] placeholder:text-[#94A3B8] focus:border-[#0B192C] focus:outline-none focus:ring-2 focus:ring-[#0B192C]/10 transition-all duration-150"
                />
              </div>
            </div>
          </div>
        </Card>

        {loadError ? (
          <div
            role="alert"
            className="rounded-lg bg-[#FEF2F2] border border-[#FECACA] px-4 py-3 flex items-center gap-2.5 text-sm text-[#B91C1C]"
          >
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{loadError}</span>
          </div>
        ) : null}

        {/* Master-Detail Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Queue Table */}
          <Card padding="none" className="lg:col-span-6 overflow-hidden">
            <div className="px-4 py-3 border-b border-[#E2E8F0] bg-[#F4F6F8] flex items-center justify-between">
              <span className="font-display text-xs font-bold text-[#0B192C]">
                {pick('Verification Queue', 'تصدیق کی قطار')}{' '}
                <span className="ltr-isolate">({filteredCompanies.length})</span>
              </span>
              <span className="text-[11px] text-[#64748B]">
                {pick('Select an organization to inspect', 'معائنہ کے لیے ادارہ منتخب کریں')}
              </span>
            </div>

            {loading ? (
              <div className="p-8 text-center text-xs text-[#64748B]">
                {pick('Loading organization records...', 'اداروں کا ریکارڈ لوڈ ہو رہا ہے...')}
              </div>
            ) : filteredCompanies.length === 0 ? (
              <div className="p-10 text-center space-y-2">
                <p className="text-sm font-semibold text-[#0B192C]">
                  {pick('No organizations match your filter', 'آپ کے فلٹر سے کوئی ادارہ نہیں ملا')}
                </p>
                <p className="text-xs text-[#64748B]">
                  {pick(
                    'Reset status tabs or clear your search term to view all companies.',
                    'تمام کمپنیاں دیکھنے کے لیے اسٹیٹس ٹیب یا سرچ صاف کریں۔'
                  )}
                </p>
                <div className="pt-2">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setStatusFilter('All');
                      setRoleFilter('all');
                      setSearchQuery('');
                    }}
                  >
                    {pick('Reset Filters', 'فلٹرز صاف کریں')}
                  </Button>
                </div>
              </div>
            ) : (
              <div className="divide-y divide-[#E2E8F0] max-h-[680px] overflow-y-auto">
                {filteredCompanies.map((company) => {
                  const isSelected = selectedCompany?.id === company.id;
                  return (
                    <button
                      key={company.id}
                      type="button"
                      onClick={() => {
                        setSelectedId(company.id);
                        setActionSuccess('');
                        setActionError('');
                      }}
                      className={[
                        'w-full text-start px-4 py-3.5 transition-colors cursor-pointer flex items-start justify-between gap-3',
                        isSelected
                          ? 'bg-[#FEF9EC]/60 border-s-0 ring-1 ring-inset ring-[#E0A82E]'
                          : 'bg-white hover:bg-[#F8FAFC]',
                      ].join(' ')}
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-2 text-xs text-[#64748B]">
                          <span className="font-mono font-semibold text-[#B47B14] tabular-nums ltr-isolate">
                            {company.code}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 capitalize font-medium text-[#0B192C]">
                            {company.accountType === 'carrier' ? (
                              <Truck className="h-3 w-3 text-[#64748B]" aria-hidden="true" />
                            ) : (
                              <Building2 className="h-3 w-3 text-[#64748B]" aria-hidden="true" />
                            )}
                            {tRole(company.accountType, language)}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{tCity(company.city || 'Pakistan', language)}</span>
                        </div>

                        <p className="font-display text-sm font-bold text-[#0B192C] truncate">
                          {company.companyName}
                        </p>

                        <p className="text-xs text-[#475569] font-mono tabular-nums truncate">
                          NTN:{' '}
                          <span className="ltr-isolate">
                            {company.ntnNumber || pick('Not provided', 'درج نہیں')}
                          </span>{' '}
                          · {pick('Reg:', 'رجسٹریشن:')}{' '}
                          <span className="ltr-isolate">
                            {company.registrationNumber || pick('Not provided', 'درج نہیں')}
                          </span>
                        </p>
                      </div>

                      <div className="shrink-0 pt-0.5">
                        <VerificationBadge
                          status={company.verificationStatus}
                          compact
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </Card>

          {/* Right Inspection & Decision Panel */}
          <Card padding="lg" className="lg:col-span-6">
            {!selectedCompany ? (
              <div className="py-16 text-center text-sm text-[#64748B]">
                {pick(
                  'Select an organization from the queue to inspect NTN, registration details, and uploaded documents.',
                  'NTN، رجسٹریشن تفصیلات اور دستاویزات کی جانچ کے لیے قطار میں سے کوئی ادارہ منتخب کریں۔'
                )}
              </div>
            ) : (
              <div className="space-y-5">
                <div className="pb-4 border-b border-[#E2E8F0] flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-[#64748B]">
                      <span className="font-mono font-bold text-[#B47B14] tabular-nums ltr-isolate">
                        {selectedCompany.code}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="capitalize font-semibold text-[#0B192C]">
                        {tRole(selectedCompany.accountType, language)}
                      </span>
                      {selectedCompany.createdAt ? (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">
                            {pick('Joined', 'شمولیت')}{' '}
                            <span className="ltr-isolate">{selectedCompany.createdAt}</span>
                          </span>
                        </>
                      ) : null}
                    </div>
                    <h2 className="mt-1 font-display text-xl font-bold text-[#0B192C]">
                      {selectedCompany.companyName}
                    </h2>
                    <p className="text-xs text-[#475569] mt-0.5">
                      {pick('Contact:', 'رابطہ فرد:')} {selectedCompany.contactPerson}
                    </p>
                  </div>

                  <VerificationBadge status={selectedCompany.verificationStatus} />
                </div>

                {/* Contact & Operational Info */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-[#F4F6F8] border border-[#D8E0E8] rounded-lg p-4">
                  <div className="flex items-center gap-2 text-[#0F1E33] min-w-0">
                    <Mail className="h-3.5 w-3.5 text-[#64748B] shrink-0" aria-hidden="true" />
                    <span className="truncate ltr-isolate">{selectedCompany.email}</span>
                  </div>
                  <div className="flex items-center gap-2 text-[#0F1E33]">
                    <Phone className="h-3.5 w-3.5 text-[#64748B] shrink-0" aria-hidden="true" />
                    <span className="font-mono tabular-nums ltr-isolate">
                      {selectedCompany.phone || pick('Not provided', 'درج نہیں')}
                    </span>
                  </div>
                  <div className="flex items-start gap-2 text-[#0F1E33] sm:col-span-2">
                    <MapPin className="h-3.5 w-3.5 text-[#64748B] shrink-0 mt-0.5" aria-hidden="true" />
                    <span>
                      {selectedCompany.businessAddress
                        ? `${selectedCompany.businessAddress}, ${tCity(selectedCompany.city, language)}`
                        : tCity(selectedCompany.city, language) ||
                          pick('Address not provided', 'پتہ درج نہیں')}
                    </span>
                  </div>
                  {selectedCompany.accountType === 'carrier' ? (
                    <div className="flex items-center gap-2 text-[#0F1E33] sm:col-span-2 pt-2 border-t border-[#D8E0E8]">
                      <Truck className="h-3.5 w-3.5 text-[#B47B14] shrink-0" aria-hidden="true" />
                      <span>
                        {pick('Fleet:', 'فلیٹ:')}{' '}
                        {tTruckType(
                          selectedCompany.transportType || 'Standard Freight',
                          language
                        )}{' '}
                        ·{' '}
                        <strong className="font-mono tabular-nums ltr-isolate">
                          {selectedCompany.vehicleCount || 0}
                        </strong>{' '}
                        {pick('vehicles declared', 'گاڑیاں درج')}
                      </span>
                    </div>
                  ) : null}
                </div>

                {/* NTN & Registration Numbers */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="rounded-lg border border-[#D8E0E8] p-3.5">
                    <p className="text-[11px] font-semibold text-[#64748B]">
                      {pick('FBR NTN Number', 'FBR این ٹی این نمبر')}
                    </p>
                    <p className="mt-1 font-mono text-sm font-bold text-[#0B192C] tabular-nums ltr-isolate inline-block">
                      {selectedCompany.ntnNumber || pick('Not submitted', 'جمع نہیں کرایا')}
                    </p>
                  </div>
                  <div className="rounded-lg border border-[#D8E0E8] p-3.5">
                    <p className="text-[11px] font-semibold text-[#64748B]">
                      {pick('SECP / Chamber / Fleet Reg. No.', 'SECP / چیمبر / فلیٹ رجسٹریشن نمبر')}
                    </p>
                    <p className="mt-1 font-mono text-sm font-bold text-[#0B192C] tabular-nums ltr-isolate inline-block">
                      {selectedCompany.registrationNumber || pick('Not submitted', 'جمع نہیں کرایا')}
                    </p>
                  </div>
                </div>

                {/* Audit Trail */}
                {(selectedCompany.verificationSubmittedAt ||
                  selectedCompany.verificationReviewedAt) ? (
                  <div className="text-xs text-[#475569] space-y-1 border-t border-b border-[#E2E8F0] py-3">
                    {selectedCompany.verificationSubmittedAt ? (
                      <p>
                        {pick('Submitted:', 'جمع کرایا گیا:')}{' '}
                        <span className="font-mono text-[#0B192C] ltr-isolate inline-block">
                          {selectedCompany.verificationSubmittedAt}
                        </span>
                      </p>
                    ) : null}
                    {selectedCompany.verificationReviewedAt ? (
                      <p>
                        {pick('Last Reviewed:', 'آخری جائزہ:')}{' '}
                        <span className="font-mono text-[#0B192C] ltr-isolate inline-block">
                          {selectedCompany.verificationReviewedAt}
                        </span>
                        {selectedCompany.verificationReviewedBy
                          ? ` ${pick('by', 'از')} ${selectedCompany.verificationReviewedBy}`
                          : ''}
                      </p>
                    ) : null}
                  </div>
                ) : null}

                {/* Document Preview */}
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-[#0B192C]">
                    {pick('Uploaded Compliance Document', 'اپلوڈ کردہ کمپلائنس دستاویز')}
                  </p>
                  {selectedCompany.verificationDoc ? (
                    <div className="rounded-xl border border-[#D8E0E8] bg-[#F4F6F8] p-3 space-y-2.5">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-[#0B192C] truncate">
                          <FileText className="h-3.5 w-3.5 text-[#B47B14] shrink-0" aria-hidden="true" />
                          <span className="truncate ltr-isolate">
                            {selectedCompany.verificationDoc.name}
                          </span>
                          <span className="font-mono text-[#64748B] shrink-0 tabular-nums ltr-isolate">
                            ({selectedCompany.verificationDoc.sizeKb} KB)
                          </span>
                        </span>
                        {isSafeImageDoc(selectedCompany.verificationDoc) ||
                        isSafePdfDoc(selectedCompany.verificationDoc) ? (
                          <a
                            href={selectedCompany.verificationDoc.dataUrl}
                            download={selectedCompany.verificationDoc.name}
                            className="inline-flex items-center gap-1 font-semibold text-[#B47B14] hover:text-[#0B192C] shrink-0"
                          >
                            <Download className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{pick('Download', 'ڈاؤن لوڈ')}</span>
                          </a>
                        ) : null}
                      </div>

                      {isSafeImageDoc(selectedCompany.verificationDoc) ? (
                        <img
                          src={selectedCompany.verificationDoc.dataUrl}
                          alt={`Verification document for ${selectedCompany.companyName}`}
                          className="max-h-64 w-auto rounded-lg border border-[#D8E0E8] bg-white object-contain"
                        />
                      ) : isSafePdfDoc(selectedCompany.verificationDoc) ? (
                        <iframe
                          src={selectedCompany.verificationDoc.dataUrl}
                          sandbox=""
                          title={`PDF verification document for ${selectedCompany.companyName}`}
                          className="w-full h-64 rounded-lg border border-[#D8E0E8] bg-white"
                        />
                      ) : (
                        <p className="text-xs text-[#64748B]">
                          {pick(
                            `Document metadata recorded (${selectedCompany.verificationDoc.mimeType}).`,
                            `دستاویز کا میٹا ڈیٹا محفوظ ہے (${selectedCompany.verificationDoc.mimeType})۔`
                          )}
                        </p>
                      )}
                    </div>
                  ) : (
                    <div className="rounded-xl border border-[#D8E0E8] bg-[#F4F6F8] px-3.5 py-3 text-xs text-[#64748B]">
                      {pick(
                        'No file attachment uploaded — verification relies on submitted NTN and registration numbers above.',
                        'کوئی فائل منسلک نہیں کی گئی — تصدیق اوپر دیے گئے NTN اور رجسٹریشن نمبروں کی بنیاد پر ہوگی۔'
                      )}
                    </div>
                  )}
                </div>

                {/* AI Document Verification & Official Registry Checks */}
                <div className="rounded-xl border border-[#E0A82E]/70 bg-[#FEF9EC]/60 p-4 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <p className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0B192C]">
                        <Sparkles className="h-3.5 w-3.5 text-[#B47B14]" aria-hidden="true" />
                        {pick('AI Document & Duplicate Audit', 'AI دستاویز اور ڈپلیکیٹ آڈٹ')}
                      </p>
                      <p className="text-[11px] text-[#475569] mt-0.5">
                        {pick(
                          'Reads uploaded NTN/SECP file, checks form mismatch & tampering clues, and scans database duplicates.',
                          'اپلوڈ کردہ NTN/SECP فائل پڑھتا ہے، فارم سے مطابقت و ردوبدل چیک کرتا ہے اور ڈپلیکیٹ ریکارڈ تلاش کرتا ہے۔'
                        )}
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="accent"
                      size="sm"
                      leftIcon={Sparkles}
                      disabled={runningAiVerify}
                      onClick={handleRunAiCompanyCheck}
                    >
                      {runningAiVerify
                        ? pick('Inspecting Document...', 'دستاویز کی جانچ جاری...')
                        : pick('Run AI Document Check', 'AI دستاویز چیک چلائیں')}
                    </Button>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-[11px] pt-1 border-t border-[#E0A82E]/30">
                    <span className="font-semibold text-[#475569]">
                      {pick('Official Registry Cross-Check:', 'سرکاری ریکارڈ سے تصدیق:')}
                    </span>
                    <a
                      href="https://e.fbr.gov.pk/SOPs/TaxPayerVerification.aspx"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-[#0B192C] hover:text-[#B47B14]"
                    >
                      <span>{pick('FBR Taxpayer / ATL Lookup', 'FBR ٹیکس پیئر / ATL تلاش')}</span>
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                    <a
                      href="https://eservices.secp.gov.pk/eServices/NameSearch.jsp"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-[#0B192C] hover:text-[#B47B14]"
                    >
                      <span>{pick('SECP Company Search', 'SECP کمپنی تلاش')}</span>
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  </div>

                  {aiVerifyError ? (
                    <div
                      role="alert"
                      className="rounded-lg bg-[#FEF2F2] border border-[#FECACA] px-3 py-2 flex items-start gap-2 text-xs text-[#B91C1C]"
                    >
                      <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{aiVerifyError}</span>
                    </div>
                  ) : null}

                  {currentAiReport?.analysis ? (
                    <div className="rounded-xl border border-[#D8E0E8] bg-white p-3.5 space-y-3 text-xs animate-pd-enter">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={[
                              'px-2 py-0.5 rounded-md font-bold border',
                              currentAiReport.analysis.riskLevel === 'Low'
                                ? 'bg-[#F0FDFA] text-[#0F766E] border-[#99F6E4]'
                                : currentAiReport.analysis.riskLevel === 'Medium'
                                ? 'bg-[#FEF9EC] text-[#B47B14] border-[#E0A82E]'
                                : 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]',
                            ].join(' ')}
                          >
                            {pick('Risk:', 'خطرہ:')}{' '}
                            {tPriority(currentAiReport.analysis.riskLevel, language)}
                          </span>
                          <span className="px-2 py-0.5 rounded-md bg-[#F4F6F8] border border-[#D8E0E8] font-semibold text-[#0B192C]">
                            {pick('Match:', 'مطابقت:')} {currentAiReport.analysis.formMatchStatus}
                          </span>
                          <span className="px-2 py-0.5 rounded-md bg-[#0B192C] text-white font-semibold">
                            {pick('Suggested:', 'تجویز:')}{' '}
                            {currentAiReport.analysis.recommendedAdminAction}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setReviewNotes(
                              `AI Audit (${currentAiReport.analysis.riskLevel} Risk · ${currentAiReport.analysis.formMatchStatus}): ${currentAiReport.analysis.reasoning}`
                            )
                          }
                          className="text-[11px] font-semibold text-[#B47B14] hover:text-[#0B192C] cursor-pointer"
                        >
                          {pick('Copy Summary to Notes', 'خلاصہ نوٹس میں کاپی کریں')}
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 bg-[#F8FAFC] p-2.5 rounded-lg border border-[#E2E8F0]">
                        <div>
                          <span className="text-[#64748B]">
                            {pick('Detected Doc:', 'شناخت شدہ دستاویز:')}{' '}
                          </span>
                          <span className="font-semibold text-[#0B192C]">
                            {currentAiReport.analysis.documentTypeDetected}
                          </span>
                        </div>
                        <div>
                          <span className="text-[#64748B]">
                            {pick('Read Company:', 'پڑھی گئی کمپنی:')}{' '}
                          </span>
                          <span className="font-semibold text-[#0B192C]">
                            {currentAiReport.analysis.extractedCompanyName}
                          </span>
                        </div>
                        <div>
                          <span className="text-[#64748B]">
                            {pick('Read NTN:', 'پڑھا گیا NTN:')}{' '}
                          </span>
                          <span className="font-mono font-bold text-[#0B192C] ltr-isolate inline-block">
                            {currentAiReport.analysis.extractedNtnNumber}
                          </span>
                        </div>
                        <div>
                          <span className="text-[#64748B]">
                            {pick('Read Reg No:', 'پڑھا گیا رجسٹریشن نمبر:')}{' '}
                          </span>
                          <span className="font-mono font-bold text-[#0B192C] ltr-isolate inline-block">
                            {currentAiReport.analysis.extractedRegistrationNumber}
                          </span>
                        </div>
                      </div>

                      {currentAiReport.duplicateFlags?.length > 0 ? (
                        <div className="rounded-lg bg-[#FEF2F2] border border-[#FECACA] p-2.5 space-y-1 text-[#B91C1C]">
                          <p className="font-bold">
                            {pick(
                              'Cross-Account Database Duplicates Found:',
                              'دیگر اکاؤنٹس میں مماثل ڈپلیکیٹ ریکارڈ ملے:'
                            )}
                          </p>
                          <ul className="list-disc ps-4 space-y-0.5">
                            {currentAiReport.duplicateFlags.map((dup, idx) => (
                              <li key={`${dup.field}-${idx}`}>
                                {dup.field} (<span className="ltr-isolate">{dup.matchedValue}</span>){' '}
                                {pick('matches', 'مماثل ہے')}{' '}
                                <span className="ltr-isolate">{dup.matchedRecordCode}</span> —{' '}
                                {dup.matchedOwnerLabel}
                              </li>
                            ))}
                          </ul>
                        </div>
                      ) : null}

                      {currentAiReport.analysis.redFlags?.length > 0 ? (
                        <div className="space-y-1">
                          <p className="font-semibold text-[#B91C1C]">
                            {pick('Detected Red Flags:', 'نشان زدہ خدشات:')}
                          </p>
                          <ul className="list-disc ps-4 space-y-0.5 text-[#475569]">
                            {currentAiReport.analysis.redFlags.map((flag, idx) => (
                              <li key={idx}>{flag}</li>
                            ))}
                          </ul>
                        </div>
                      ) : null}

                      <p className="text-[#334155] leading-relaxed">
                        {currentAiReport.analysis.reasoning}
                      </p>
                    </div>
                  ) : null}
                </div>

                {/* Admin Decision Controls */}
                <div className="pt-4 border-t border-[#E2E8F0] space-y-4">
                  {actionError ? (
                    <div
                      role="alert"
                      className="rounded-lg bg-[#FEF2F2] border border-[#FECACA] px-3.5 py-2.5 flex items-start gap-2 text-xs text-[#B91C1C]"
                    >
                      <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{actionError}</span>
                    </div>
                  ) : null}

                  {actionSuccess ? (
                    <div
                      role="status"
                      className="rounded-lg bg-[#F0FDFA] border border-[#99F6E4] px-3.5 py-2.5 flex items-center gap-2 text-xs text-[#0F766E]"
                    >
                      <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span className="font-semibold text-[#0B192C]">{actionSuccess}</span>
                    </div>
                  ) : null}

                  <Textarea
                    id="admin-review-notes"
                    label={pick('Administrator Review Notes', 'ایڈمنسٹریٹر جائزہ نوٹس')}
                    rows={3}
                    placeholder={pick(
                      'Add verification confirmation notes or reason for rejection (required when rejecting)...',
                      'تصدیقی نوٹس یا مسترد کرنے کی وجہ درج کریں (مسترد کرتے وقت لازمی)...'
                    )}
                    value={reviewNotes}
                    onChange={(e) => {
                      setReviewNotes(e.target.value);
                      if (actionError) setActionError('');
                    }}
                  />

                  <div className="flex flex-wrap items-center gap-2.5">
                    <Button
                      type="button"
                      variant="primary"
                      size="md"
                      leftIcon={CheckCircle2}
                      disabled={submittingDecision}
                      onClick={() => handleReviewDecision('Verified')}
                      className="bg-[#0F766E] border-[#0F766E] hover:bg-[#0D625B]"
                    >
                      {pick('Approve & Verify', 'منظور اور تصدیق کریں')}
                    </Button>

                    <Button
                      type="button"
                      variant="danger"
                      size="md"
                      leftIcon={XCircle}
                      disabled={submittingDecision}
                      onClick={() => handleReviewDecision('Rejected')}
                    >
                      {pick('Reject Verification', 'تصدیق مسترد کریں')}
                    </Button>

                    <Button
                      type="button"
                      variant="secondary"
                      size="md"
                      leftIcon={RotateCcw}
                      disabled={submittingDecision}
                      onClick={() => handleReviewDecision('Pending')}
                    >
                      {pick('Mark Under Review', 'زیر غور رکھیں')}
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </Card>
        </div>
          </>
        )}
      </div>
    </section>
  );
}
