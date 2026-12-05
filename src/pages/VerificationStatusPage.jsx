import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Bell,
  Building2,
  CheckCheck,
  CheckCircle2,
  Clock,
  FileCheck2,
  Lock,
  Mail,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Truck,
  XCircle,
} from 'lucide-react';
import { CompanyVerificationPanel } from '../components/verification/CompanyVerificationPanel.jsx';
import { Button, Card, VerificationBadge } from '../components/ui/index.js';
import { getDashboardPathForRole, useAuth } from '../context/AuthContext.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';
import { tCity } from '../i18n/domainLabels.js';
import { apiFetch } from '../lib/api.ts';

function getNotificationIcon(stage) {
  if (stage === 'verified') {
    return { Icon: CheckCircle2, bg: 'bg-[#F0FDFA] border-[#99F6E4] text-[#0F766E]' };
  }
  if (stage === 'rejected') {
    return { Icon: XCircle, bg: 'bg-[#FEF2F2] border-[#FECACA] text-[#B91C1C]' };
  }
  if (stage === 'under_review') {
    return { Icon: ShieldCheck, bg: 'bg-[#FEF9EC] border-[#F3D78B] text-[#B45309]' };
  }
  return { Icon: FileCheck2, bg: 'bg-[#F4F6F8] border-[#CBD5E1] text-[#0B192C]' };
}

export function VerificationStatusPage() {
  const navigate = useNavigate();
  const { user, syncUser } = useAuth();
  const { language, pick } = useLanguage();
  const [notifications, setNotifications] = useState([]);
  const [smtpConfigured, setSmtpConfigured] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [lastCheckedAt, setLastCheckedAt] = useState('');
  const inFlightRef = useRef(false);
  const syncUserRef = useRef(syncUser);
  syncUserRef.current = syncUser;

  const loadStatusAndNotifications = useCallback(
    async ({ mode = 'initial' } = {}) => {
      if (inFlightRef.current) return;
      inFlightRef.current = true;
      if (mode === 'manual') {
        setRefreshing(true);
      } else if (mode === 'initial') {
        setLoading(true);
      }
      setLoadError('');
      try {
        const data = await apiFetch('/api/notifications');
        setNotifications(data.notifications || []);
        setSmtpConfigured(Boolean(data.smtpConfigured));
        if (data.user) {
          syncUserRef.current(data.user);
        }
        const now = new Date();
        setLastCheckedAt(
          `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(
            2,
            '0'
          )}:${String(now.getSeconds()).padStart(2, '0')}`
        );
      } catch (error) {
        setLoadError(
          error instanceof Error
            ? error.message
            : pick(
                'Unable to check verification status right now.',
                'اس وقت تصدیقی اسٹیٹس چیک نہیں ہو سکا۔'
              )
        );
      } finally {
        inFlightRef.current = false;
        setLoading(false);
        setRefreshing(false);
      }
    },
    [pick]
  );

  useEffect(() => {
    loadStatusAndNotifications({ mode: 'initial' });
  }, [loadStatusAndNotifications]);

  const status = user?.verificationStatus || 'Unverified';

  useEffect(() => {
    if (status === 'Verified') return undefined;
    const timer = window.setInterval(() => {
      loadStatusAndNotifications({ mode: 'background' });
    }, 15000);
    return () => window.clearInterval(timer);
  }, [status, loadStatusAndNotifications]);

  if (user?.isAdmin && !user?.onboarded) {
    return <Navigate to="/admin" replace />;
  }

  async function handleMarkAllRead() {
    try {
      await apiFetch('/api/notifications/read', { method: 'POST' });
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    } catch (error) {
      console.error('Failed to mark notifications read:', error);
    }
  }

  const dashboardPath = getDashboardPathForRole(user?.accountType);
  const orgCode = user?.dbId ? `ORG-${String(user.dbId).padStart(4, '0')}` : 'ORG-NEW';
  const roleLabel =
    user?.accountType === 'carrier'
      ? pick('Carrier / Transport', 'کیریئر / ٹرانسپورٹر')
      : pick('Shipper / Business', 'شپر / کاروباری ادارہ');
  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const hasAdminReviewUpdate =
    Boolean(user?.verificationReviewedAt) ||
    notifications.some((n) => n.stage === 'under_review');

  const step1Done = Boolean(user?.ntnNumber && user?.registrationNumber && user?.onboarded);
  const step2State =
    status === 'Verified' || status === 'Rejected'
      ? 'done'
      : hasAdminReviewUpdate || status === 'Pending'
      ? 'active'
      : 'waiting';
  const step3State =
    status === 'Verified' ? 'approved' : status === 'Rejected' ? 'rejected' : 'waiting';

  return (
    <section className="py-8 lg:py-12 bg-[#F4F6F8] min-h-[calc(100vh-4rem)]">
      <div className="max-w-[1120px] mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Top Organization Verification Header */}
        <Card padding="lg" surface="white">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
                <span className="font-mono font-bold text-[#B47B14] tabular-nums ltr-isolate">
                  {orgCode}
                </span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 font-semibold text-[#0B192C]">
                  {user?.accountType === 'carrier' ? (
                    <Truck className="h-3.5 w-3.5 text-[#B47B14]" aria-hidden="true" />
                  ) : (
                    <Building2 className="h-3.5 w-3.5 text-[#B47B14]" aria-hidden="true" />
                  )}
                  {roleLabel}
                </span>
                <span aria-hidden="true">·</span>
                <span>{user?.city ? tCity(user.city, language) : pick('Pakistan', 'پاکستان')}</span>
              </div>

              <h1 className="font-display text-2xl font-bold tracking-tight text-[#0B192C]">
                {user?.companyName || pick('Organization Verification Status', 'کمپنی کی تصدیق کا اسٹیٹس')}
              </h1>

              <p className="text-sm text-[#475569]">
                {pick(
                  'Live compliance verification tracker and notification center for',
                  'لائیو کمپلائنس تصدیقی ٹریکر اور اطلاعاتی مرکز برائے'
                )}{' '}
                <span className="font-mono text-[#0B192C] ltr-isolate">{user?.email}</span>.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <VerificationBadge status={status} />

              <Button
                type="button"
                variant="secondary"
                size="md"
                leftIcon={RefreshCw}
                disabled={refreshing || loading}
                onClick={() => loadStatusAndNotifications({ mode: 'manual' })}
              >
                {refreshing
                  ? pick('Checking...', 'چیک ہو رہا ہے...')
                  : pick('Check Status Now', 'اسٹیٹس ابھی چیک کریں')}
              </Button>

              {status === 'Verified' ? (
                <Button
                  type="button"
                  variant="accent"
                  size="md"
                  rightIcon={ArrowRight}
                  onClick={() => navigate(dashboardPath)}
                >
                  {pick('Open Dashboard', 'ڈیش بورڈ کھولیں')}
                </Button>
              ) : null}
            </div>
          </div>

          {/* Dashboard Gate Status Strip */}
          <div className="mt-5 pt-5 border-t border-[#E2E8F0]">
            {status === 'Verified' ? (
              <div className="rounded-lg bg-[#F0FDFA] border border-[#99F6E4] px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3 text-sm text-[#0F766E]">
                  <ShieldCheck className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <p className="font-bold text-[#0B192C]">
                      {pick(
                        'Company Approved — Full Marketplace Dashboard Unlocked',
                        'کمپنی منظور شدہ — مکمل مارکیٹ پلیس ڈیش بورڈ کھل چکا ہے'
                      )}
                    </p>
                    <p className="text-xs text-[#0F766E] mt-0.5">
                      {pick('Verified', 'تصدیق مکمل')}{' '}
                      {user?.verificationReviewedAt
                        ? `${pick('on', 'بتاریخ')} ${user.verificationReviewedAt}`
                        : ''}
                      {user?.verificationReviewedBy
                        ? ` ${pick('by', 'از')} ${user.verificationReviewedBy}`
                        : ''}
                      .{' '}
                      {pick(
                        `You can now access all ${
                          user?.accountType === 'carrier' ? 'Carrier' : 'Shipper'
                        } operations.`,
                        `اب آپ تمام ${
                          user?.accountType === 'carrier' ? 'کیریئر' : 'شپر'
                        } آپریشنز استعمال کر سکتے ہیں۔`
                      )}
                    </p>
                  </div>
                </div>
                <Link to={dashboardPath} className="shrink-0">
                  <Button variant="primary" size="sm" rightIcon={ArrowRight}>
                    {pick('Go to Portal', 'پورٹل پر جائیں')}
                  </Button>
                </Link>
              </div>
            ) : status === 'Rejected' ? (
              <div className="rounded-lg bg-[#FEF2F2] border border-[#FECACA] px-4 py-3.5 flex items-start gap-3 text-sm text-[#B91C1C]">
                <ShieldAlert className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="font-bold text-[#0B192C]">
                    {pick(
                      'Dashboard Locked — Administrator Requested Document Corrections',
                      'ڈیش بورڈ مقفل — ایڈمنسٹریٹر نے دستاویزات میں درستگی طلب کی ہے'
                    )}
                  </p>
                  <p className="text-xs text-[#B91C1C] mt-0.5">
                    {user?.verificationNotes ||
                      pick(
                        'Please review your FBR NTN, registration number, and uploaded certificate below and resubmit.',
                        'براہ کرم ذیل میں اپنا FBR NTN، رجسٹریشن نمبر اور اپ لوڈ کردہ سرٹیفکیٹ درست کر کے دوبارہ جمع کرائیں۔'
                      )}
                  </p>
                </div>
              </div>
            ) : (
              <div className="rounded-lg bg-[#FEF9EC] border border-[#F3D78B] px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3 text-sm text-[#854D0E]">
                  <Lock className="h-5 w-5 shrink-0 mt-0.5 text-[#B45309]" aria-hidden="true" />
                  <div>
                    <p className="font-bold text-[#0B192C]">
                      {pick(
                        'Dashboard Access Pending Administrator Approval',
                        'ڈیش بورڈ تک رسائی ایڈمن منظوری کی منتظر ہے'
                      )}
                    </p>
                    <p className="text-xs text-[#854D0E] mt-0.5">
                      {pick(
                        'For marketplace safety, new accounts remain gated until Pak Dispatched Administration verifies your FBR NTN and business registration certificate.',
                        'مارکیٹ پلیس کے تحفظ کے لیے نئے اکاؤنٹس اس وقت تک محدود رہتے ہیں جب تک پاک ڈسپیچڈ انتظامیہ آپ کے FBR NTN اور رجسٹریشن سرٹیفکیٹ کی تصدیق نہ کر لے۔'
                      )}
                    </p>
                  </div>
                </div>
                <span className="font-mono text-[11px] font-semibold text-[#854D0E] whitespace-nowrap shrink-0 tabular-nums ltr-isolate">
                  {lastCheckedAt
                    ? `${pick('Auto-sync', 'خودکار ہم آہنگی')} · ${lastCheckedAt}`
                    : pick('Auto-sync active', 'خودکار ہم آہنگی فعال')}
                </span>
              </div>
            )}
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

        {/* 3-Step Live Verification Progress Tracker */}
        <Card padding="lg" surface="white">
          <div className="pb-4 border-b border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-bold text-[#0B192C]">
                {pick('Live Verification Progress Tracker', 'لائیو تصدیقی پیش رفت ٹریکر')}
              </h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                {pick(
                  'Real-time stage progression updated automatically as Administration reviews your dossier.',
                  'انتظامیہ کی جانب سے آپ کی فائل کا جائزہ لینے کے ساتھ ساتھ مراحل خودکار اپ ڈیٹ ہوتے ہیں۔'
                )}
              </p>
            </div>
            <span className="font-mono text-xs text-[#475569] tabular-nums">
              NTN: <span className="ltr-isolate">{user?.ntnNumber || pick('Pending', 'زیر التواء')}</span> · Reg:{' '}
              <span className="ltr-isolate">{user?.registrationNumber || pick('Pending', 'زیر التواء')}</span>
            </span>
          </div>

          <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Step 1 */}
            <div
              className={[
                'rounded-xl border p-4 space-y-2',
                step1Done
                  ? 'bg-[#F0FDFA]/60 border-[#99F6E4]'
                  : 'bg-[#F4F6F8] border-[#D8E0E8]',
              ].join(' ')}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-bold text-[#0B192C] tabular-nums">
                  {pick('STEP 01', 'مرحلہ 01')}
                </span>
                <CheckCircle2
                  className={[
                    'h-4 w-4',
                    step1Done ? 'text-[#0F766E]' : 'text-[#94A3B8]',
                  ].join(' ')}
                  aria-hidden="true"
                />
              </div>
              <h3 className="font-display text-sm font-bold text-[#0B192C]">
                {pick('Request & Documents Submitted', 'درخواست اور دستاویزات جمع')}
              </h3>
              <p className="text-xs text-[#475569] leading-relaxed">
                {pick(
                  'Company profile, FBR NTN, registration permit, and certificate uploaded.',
                  'کمپنی پروفائل، FBR NTN، رجسٹریشن پرمٹ اور سرٹیفکیٹ اپ لوڈ ہو چکے ہیں۔'
                )}
              </p>
              <p className="font-mono text-[11px] text-[#64748B] pt-1 ltr-isolate">
                {user?.verificationSubmittedAt || pick('Awaiting submission', 'جمع کرانے کا انتظار')}
              </p>
            </div>

            {/* Step 2 */}
            <div
              className={[
                'rounded-xl border p-4 space-y-2',
                step2State === 'done'
                  ? 'bg-[#F0FDFA]/60 border-[#99F6E4]'
                  : step2State === 'active'
                  ? 'bg-[#FEF9EC] border-[#E0A82E]'
                  : 'bg-[#F4F6F8] border-[#D8E0E8]',
              ].join(' ')}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-bold text-[#0B192C] tabular-nums">
                  {pick('STEP 02', 'مرحلہ 02')}
                </span>
                {step2State === 'done' ? (
                  <CheckCircle2 className="h-4 w-4 text-[#0F766E]" aria-hidden="true" />
                ) : (
                  <Clock className="h-4 w-4 text-[#B45309]" aria-hidden="true" />
                )}
              </div>
              <h3 className="font-display text-sm font-bold text-[#0B192C]">
                {pick('Administrator Compliance Review', 'ایڈمنسٹریٹر کمپلائنس جائزہ')}
              </h3>
              <p className="text-xs text-[#475569] leading-relaxed">
                {hasAdminReviewUpdate
                  ? user?.verificationNotes ||
                    pick(
                      'Admin team is actively inspecting your NTN and uploaded registration file.',
                      'ایڈمن ٹیم آپ کے NTN اور اپ لوڈ کردہ رجسٹریشن فائل کا جائزہ لے رہی ہے۔'
                    )
                  : pick(
                      'Queued for verification by Pak Dispatched Compliance Officers.',
                      'پاک ڈسپیچڈ کمپلائنس افسران کی تصدیق کے لیے قطار میں شامل ہے۔'
                    )}
              </p>
              <p className="font-mono text-[11px] text-[#64748B] pt-1">
                {user?.verificationReviewedAt
                  ? `${pick('Updated', 'اپ ڈیٹ')} ${user.verificationReviewedAt}`
                  : pick('In Compliance Queue', 'کمپلائنس قطار میں')}
              </p>
            </div>

            {/* Step 3 */}
            <div
              className={[
                'rounded-xl border p-4 space-y-2',
                step3State === 'approved'
                  ? 'bg-[#F0FDFA] border-[#0F766E]'
                  : step3State === 'rejected'
                  ? 'bg-[#FEF2F2] border-[#FECACA]'
                  : 'bg-[#F4F6F8] border-[#D8E0E8]',
              ].join(' ')}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-bold text-[#0B192C] tabular-nums">
                  {pick('STEP 03', 'مرحلہ 03')}
                </span>
                {step3State === 'approved' ? (
                  <ShieldCheck className="h-4 w-4 text-[#0F766E]" aria-hidden="true" />
                ) : step3State === 'rejected' ? (
                  <XCircle className="h-4 w-4 text-[#B91C1C]" aria-hidden="true" />
                ) : (
                  <Lock className="h-4 w-4 text-[#64748B]" aria-hidden="true" />
                )}
              </div>
              <h3 className="font-display text-sm font-bold text-[#0B192C]">
                {step3State === 'approved'
                  ? pick('Approved & Dashboard Unlocked', 'منظور شدہ اور ڈیش بورڈ فعال')
                  : step3State === 'rejected'
                  ? pick('Returned for Correction', 'درستگی کے لیے واپس')
                  : pick('Final Approval & Portal Access', 'حتمی منظوری اور پورٹل رسائی')}
              </h3>
              <p className="text-xs text-[#475569] leading-relaxed">
                {step3State === 'approved'
                  ? pick(
                      'Full marketplace access granted. Click Open Dashboard above to begin.',
                      'مکمل مارکیٹ پلیس رسائی دے دی گئی ہے۔ شروع کرنے کے لیے اوپر ڈیش بورڈ کھولیں پر کلک کریں۔'
                    )
                  : step3State === 'rejected'
                  ? pick(
                      'Resubmit corrected details below to re-enter the review queue.',
                      'دوبارہ جائزے کے لیے ذیل میں درست تفصیلات جمع کرائیں۔'
                    )
                  : pick(
                      'Once approved, your dashboard opens immediately and an email confirmation is sent.',
                      'منظوری کے فوراً بعد آپ کا ڈیش بورڈ کھل جائے گا اور تصدیقی ای میل بھیجی جائے گی۔'
                    )}
              </p>
              <p className="font-mono text-[11px] text-[#64748B] pt-1">
                {step3State === 'approved'
                  ? pick('Verified Partner', 'تصدیق شدہ پارٹنر')
                  : step3State === 'rejected'
                  ? pick('Action Required', 'کارروائی درکار')
                  : pick('Waiting for Decision', 'فیصلے کا انتظار')}
              </p>
            </div>
          </div>
        </Card>

        {/* Notification Feed & Email Log */}
        <Card padding="lg" surface="white">
          <div className="pb-4 border-b border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="h-8 w-8 rounded-lg bg-[#0B192C] text-[#E0A82E] flex items-center justify-center shrink-0">
                <Bell className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-display text-base font-bold text-[#0B192C]">
                  {pick('Live Notifications & Email Dispatch Log', 'لائیو اطلاعات اور ای میل ریکارڈ')}
                </h2>
                <p className="text-xs text-[#64748B]">
                  {pick('Every status update is recorded here and emailed to', 'ہر اسٹیٹس اپ ڈیٹ یہاں محفوظ ہوتی ہے اور ای میل کی جاتی ہے:')}{' '}
                  <span className="font-mono text-[#0B192C] ltr-isolate">{user?.email}</span>.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-[#D8E0E8] bg-[#F4F6F8] text-[11px] font-semibold text-[#0B192C]">
                <Mail className="h-3.5 w-3.5 text-[#B47B14]" aria-hidden="true" />
                {smtpConfigured
                  ? pick('SMTP Email Delivery Active', 'ای میل سروس فعال ہے')
                  : pick('Live Tracker Active · SMTP Email Queued', 'لائیو ٹریکر فعال · ای میل قطار میں')}
              </span>

              {unreadCount > 0 ? (
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  leftIcon={CheckCheck}
                  onClick={handleMarkAllRead}
                >
                  {pick(`Mark All Read (${unreadCount})`, `سب پڑھا ہوا نشان زد کریں (${unreadCount})`)}
                </Button>
              ) : null}
            </div>
          </div>

          {loading ? (
            <div className="py-10 text-center text-xs text-[#64748B]">
              {pick('Loading verification timeline...', 'تصدیقی ریکارڈ لوڈ ہو رہا ہے...')}
            </div>
          ) : notifications.length === 0 ? (
            <div className="py-10 text-center space-y-1.5">
              <p className="text-sm font-semibold text-[#0B192C]">
                {pick('No notifications logged yet', 'ابھی تک کوئی اطلاع موجود نہیں')}
              </p>
              <p className="text-xs text-[#64748B]">
                {pick(
                  'Submit or update your company verification documents below to begin tracking.',
                  'ٹریکنگ شروع کرنے کے لیے ذیل میں اپنی کمپنی کی تصدیقی دستاویزات جمع کرائیں۔'
                )}
              </p>
            </div>
          ) : (
            <div className="mt-4 divide-y divide-[#E2E8F0] border border-[#D8E0E8] rounded-xl overflow-hidden">
              {notifications.map((item) => {
                const { Icon, bg } = getNotificationIcon(item.stage);
                return (
                  <div
                    key={item.id}
                    className={[
                      'p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3 transition-colors',
                      item.isRead ? 'bg-white' : 'bg-[#FEF9EC]/45',
                    ].join(' ')}
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <span
                        className={[
                          'h-8 w-8 rounded-lg border flex items-center justify-center shrink-0 mt-0.5',
                          bg,
                        ].join(' ')}
                      >
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-bold text-[#0B192C]">
                            {item.title}
                          </h3>
                          {!item.isRead ? (
                            <span className="px-1.5 py-0.5 rounded-md bg-[#E0A82E] text-[#0B192C] font-mono text-[10px] font-bold">
                              {pick('NEW', 'نئی')}
                            </span>
                          ) : null}
                        </div>
                        <p className="text-xs text-[#475569] leading-relaxed">
                          {item.message}
                        </p>
                        <div className="flex flex-wrap items-center gap-3 pt-1 text-[11px] text-[#64748B]">
                          <span className="font-mono tabular-nums ltr-isolate">
                            {item.createdAtLabel}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {pick('Updated by:', 'اپ ڈیٹ کنندہ:')} {item.actorLabel}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 font-medium text-[#0B192C]">
                            <Mail className="h-3 w-3 text-[#B47B14]" aria-hidden="true" />
                            {item.emailStatus}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="shrink-0">
                      <VerificationBadge status={item.statusSnapshot} compact />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        {/* Document Submission / Update Section */}
        {status !== 'Verified' ? (
          <CompanyVerificationPanel
            roleLabel={user?.accountType === 'carrier' ? 'Carrier' : 'Shipper'}
            onSubmitted={() => loadStatusAndNotifications({ mode: 'manual' })}
          />
        ) : null}
      </div>
    </section>
  );
}
