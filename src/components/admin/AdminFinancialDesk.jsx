import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Banknote,
  Building2,
  CheckCircle2,
  Landmark,
  RefreshCw,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
import { apiFetch } from '../../lib/api.ts';
import { useLanguage } from '../../context/LanguageContext.jsx';
import { tRoute, tStatus } from '../../i18n/domainLabels.js';
import { Button, Card } from '../ui/index.js';

function formatPkr(amount) {
  const numeric = Number(amount) || 0;
  return `PKR ${numeric.toLocaleString('en-PK')}`;
}

export function AdminFinancialDesk() {
  const { language, isUrdu, pick } = useLanguage();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadFinancials = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiFetch('/api/admin/financials');
      setData(res);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : pick(
              'Unable to load escrow and commission ledger.',
              'ایسکرو اور کمیشن لیجر لوڈ نہیں ہو سکا۔'
            )
      );
    } finally {
      setLoading(false);
    }
  }, [pick]);

  useEffect(() => {
    loadFinancials();
  }, [loadFinancials]);

  const metrics = data?.metrics || {
    totalGmvPkr: 0,
    totalPlatformCommissionEarnedPkr: 0,
    totalEscrowInCustodyPkr: 0,
    totalCarrierPayoutsDisbursedPkr: 0,
    commissionRatePercent: 3,
    activeShipmentsCount: 0,
    totalTransactionsCount: 0,
  };
  const escrowAccount = data?.officialEscrowAccount || null;
  const transactions = data?.transactions || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-bold text-[#0B192C]">
            {pick(
              `Revenue & Escrow Financial Desk (${metrics.commissionRatePercent}% Commission)`,
              `آمدنی اور ایسکرو مالیاتی ڈیسک (${metrics.commissionRatePercent}% کمیشن)`
            )}
          </h2>
          <p className="text-xs text-[#475569] mt-0.5">
            {pick(
              'Live platform escrow custody, 3% commission revenue, and carrier settlement ledger.',
              'پلیٹ فارم ایسکرو تحویل، 3% کمیشن آمدنی اور کیریئر ادائیگیوں کا لائیو حساب۔'
            )}
          </p>
        </div>

        <Button
          type="button"
          variant="secondary"
          size="sm"
          leftIcon={RefreshCw}
          disabled={loading}
          onClick={loadFinancials}
        >
          {loading
            ? pick('Refreshing...', 'تازہ ہو رہا ہے...')
            : pick('Refresh Ledger', 'لیجر تازہ کریں')}
        </Button>
      </div>

      {error ? (
        <div
          role="alert"
          className="rounded-lg bg-[#FEF2F2] border border-[#FECACA] px-4 py-3 flex items-start gap-2.5 text-sm text-[#B91C1C]"
        >
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{error}</span>
        </div>
      ) : null}

      {/* Top Financial KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card hoverable padding="md" surface="white">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-[#475569]">
              {pick('Gross Freight Volume', 'مجموعی فریٹ حجم')}
            </p>
            <Banknote className="h-4 w-4 text-[#0B192C]" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono text-xl font-bold text-[#0B192C] tabular-nums ltr-isolate inline-block">
            {formatPkr(metrics.totalGmvPkr)}
          </p>
          <p className="mt-1 text-xs text-[#64748B]">
            {isUrdu
              ? `کل ${metrics.activeShipmentsCount} بک شدہ شپمنٹس`
              : `Across ${metrics.activeShipmentsCount} booked shipment${
                  metrics.activeShipmentsCount === 1 ? '' : 's'
                }`}
          </p>
        </Card>

        <Card hoverable padding="md" surface="white">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-[#0F766E]">
              {pick(
                `Platform Commission (${metrics.commissionRatePercent}%)`,
                `پلیٹ فارم کمیشن (${metrics.commissionRatePercent}%)`
              )}
            </p>
            <CheckCircle2 className="h-4 w-4 text-[#0F766E]" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono text-xl font-bold text-[#0F766E] tabular-nums ltr-isolate inline-block">
            {formatPkr(metrics.totalPlatformCommissionEarnedPkr)}
          </p>
          <p className="mt-1 text-xs text-[#64748B]">
            {pick('Earned from verified escrow deposits', 'تصدیق شدہ ایسکرو ڈپازٹس سے حاصل شدہ')}
          </p>
        </Card>

        <Card hoverable padding="md" surface="white">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-[#B45309]">
              {pick('Escrow Funds in Custody', 'ایسکرو میں محفوظ رقم')}
            </p>
            <ShieldCheck className="h-4 w-4 text-[#B45309]" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono text-xl font-bold text-[#B45309] tabular-nums ltr-isolate inline-block">
            {formatPkr(metrics.totalEscrowInCustodyPkr)}
          </p>
          <p className="mt-1 text-xs text-[#64748B]">
            {pick('Held pending advance / delivery release', 'ایڈوانس / ڈیلیوری اجراء تک محفوظ')}
          </p>
        </Card>

        <Card hoverable padding="md" surface="white">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-[#475569]">
              {pick('Carrier Payouts Disbursed', 'کیریئرز کو ادا شدہ رقم')}
            </p>
            <Wallet className="h-4 w-4 text-[#0B192C]" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono text-xl font-bold text-[#0B192C] tabular-nums ltr-isolate inline-block">
            {formatPkr(metrics.totalCarrierPayoutsDisbursedPkr)}
          </p>
          <p className="mt-1 text-xs text-[#64748B]">
            {isUrdu
              ? `${metrics.totalTransactionsCount} ایسکرو ٹرانزیکشنز`
              : `${metrics.totalTransactionsCount} escrow transaction${
                  metrics.totalTransactionsCount === 1 ? '' : 's'
                }`}
          </p>
        </Card>
      </div>

      {/* Official Escrow Receiving Account */}
      {escrowAccount ? (
        <Card padding="md" surface="white">
          <div className="flex items-start gap-3">
            <span className="h-9 w-9 rounded-lg bg-[#0B192C] text-[#E0A82E] flex items-center justify-center shrink-0">
              <Landmark className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-sm font-bold text-[#0B192C]">
                  {pick(
                    'Official Pak Dispatched Escrow Receiving Account',
                    'پاک ڈسپیچڈ کا آفیشل ایسکرو وصول کنندہ اکاؤنٹ'
                  )}
                </h3>
                <span className="text-[11px] font-mono font-semibold text-[#0F766E] bg-[#F0FDFA] border border-[#99F6E4] px-2 py-0.5 rounded-md">
                  {pick('Shipper Deposits Verified Here', 'شپر کے ڈپازٹس یہاں تصدیق ہوتے ہیں')}
                </span>
              </div>
              <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                <div className="rounded-lg bg-[#F4F6F8] border border-[#E2E8F0] p-2.5">
                  <p className="text-[#64748B]">{pick('Bank & Branch', 'بینک اور برانچ')}</p>
                  <p className="mt-0.5 font-semibold text-[#0B192C]">{escrowAccount.bankName}</p>
                  <p className="text-[11px] text-[#475569] mt-0.5">{escrowAccount.branch}</p>
                </div>
                <div className="rounded-lg bg-[#F4F6F8] border border-[#E2E8F0] p-2.5">
                  <p className="text-[#64748B]">{pick('Account Title', 'اکاؤنٹ کا عنوان')}</p>
                  <p className="mt-0.5 font-semibold text-[#0B192C]">
                    {escrowAccount.accountTitle}
                  </p>
                </div>
                <div className="rounded-lg bg-[#F4F6F8] border border-[#E2E8F0] p-2.5">
                  <p className="text-[#64748B]">{pick('Account No. / IBAN', 'اکاؤنٹ نمبر / IBAN')}</p>
                  <p className="mt-0.5 font-mono font-semibold text-[#0B192C] ltr-isolate inline-block">
                    {escrowAccount.accountNumber}
                  </p>
                  <p className="font-mono text-[11px] text-[#475569] mt-0.5 break-all ltr-isolate">
                    {escrowAccount.iban}
                  </p>
                </div>
                <div className="rounded-lg bg-[#F4F6F8] border border-[#E2E8F0] p-2.5">
                  <p className="text-[#64748B]">{pick('Raast ID & Desk', 'راسٹ آئی ڈی اور ہیلپ ڈیسک')}</p>
                  <p className="mt-0.5 font-mono font-semibold text-[#0B192C] ltr-isolate inline-block">
                    {escrowAccount.raastId}
                  </p>
                  <p className="text-[11px] text-[#475569] mt-0.5 ltr-isolate">
                    {escrowAccount.supportHelpdesk}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </Card>
      ) : null}

      {/* Escrow Transactions Table */}
      <Card padding="none" surface="white">
        <div className="px-5 py-4 border-b border-[#E2E8F0] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Building2 className="h-4 w-4 text-[#0B192C]" aria-hidden="true" />
            <h3 className="font-display text-sm font-bold text-[#0B192C]">
              {pick('Escrow Deposits & 3% Commission Ledger', 'ایسکرو ڈپازٹس اور 3% کمیشن لیجر')}{' '}
              <span className="ltr-isolate">({transactions.length})</span>
            </h3>
          </div>
        </div>

        {loading && !data ? (
          <div className="p-8 text-center text-sm text-[#64748B]">
            {pick('Loading escrow transactions...', 'ایسکرو ٹرانزیکشنز لوڈ ہو رہی ہیں...')}
          </div>
        ) : transactions.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#64748B]">
            {pick(
              'No escrow deposits recorded yet. When a shipper accepts a carrier bid and submits escrow deposit, transactions will appear here automatically.',
              'ابھی تک کوئی ایسکرو ڈپازٹ درج نہیں ہوا۔ جب شپر کیریئر کی بولی قبول کر کے ایسکرو جمع کرائے گا تو تمام اندراجات یہاں خودکار طور پر ظاہر ہوں گے۔'
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-start border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F4F6F8] text-[#475569] font-semibold">
                  <th className="py-3 px-4">{pick('Transaction', 'ٹرانزیکشن')}</th>
                  <th className="py-3 px-4">{pick('Shipment / Route', 'شپمنٹ / روٹ')}</th>
                  <th className="py-3 px-4">{pick('Sender & Reference', 'بھیجنے والا اور حوالہ')}</th>
                  <th className="py-3 px-4 text-end">{pick('Total Fare', 'کل کرایہ')}</th>
                  <th className="py-3 px-4 text-end">{pick('3% Commission', '3% کمیشن')}</th>
                  <th className="py-3 px-4 text-end">{pick('Carrier Net', 'کیریئر خالص رقم')}</th>
                  <th className="py-3 px-4">{pick('Status', 'حیثیت')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {transactions.map((tx) => (
                  <tr key={tx.code} className="hover:bg-[#F8FAFC]">
                    <td className="py-3 px-4 align-top">
                      <p className="font-mono font-bold text-[#0B192C] ltr-isolate inline-block">
                        {tx.code}
                      </p>
                      <p className="text-[11px] text-[#64748B] mt-0.5 ltr-isolate">{tx.createdAt}</p>
                    </td>
                    <td className="py-3 px-4 align-top">
                      <p className="font-mono font-semibold text-[#0B192C] ltr-isolate inline-block">
                        {tx.shipmentCode}
                      </p>
                      <p className="text-[#475569] mt-0.5">{tRoute(tx.route, language)}</p>
                    </td>
                    <td className="py-3 px-4 align-top">
                      <p className="font-semibold text-[#0B192C]">
                        {tx.senderAccountTitle || '—'}
                      </p>
                      <p className="text-[11px] text-[#475569] mt-0.5">
                        {tx.paymentMethod} · {tx.bankName}
                      </p>
                      <p className="font-mono text-[11px] text-[#64748B] mt-0.5">
                        {pick('Ref:', 'حوالہ:')}{' '}
                        <span className="ltr-isolate">{tx.transactionReference || '—'}</span>
                      </p>
                    </td>
                    <td className="py-3 px-4 align-top text-end font-mono font-bold text-[#0B192C] tabular-nums">
                      <span className="ltr-isolate">{formatPkr(tx.amountPkr)}</span>
                    </td>
                    <td className="py-3 px-4 align-top text-end font-mono font-bold text-[#0F766E] tabular-nums">
                      <span className="ltr-isolate">{formatPkr(tx.platformCommissionPkr)}</span>
                    </td>
                    <td className="py-3 px-4 align-top text-end font-mono text-[#0B192C] tabular-nums">
                      <span className="ltr-isolate">
                        {formatPkr((tx.carrierAdvancePkr || 0) + (tx.carrierBalancePkr || 0))}
                      </span>
                    </td>
                    <td className="py-3 px-4 align-top">
                      <span className="inline-flex items-center px-2 py-0.5 rounded-md border border-[#99F6E4] bg-[#F0FDFA] text-[#0F766E] font-semibold">
                        {tStatus(tx.status, language)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
