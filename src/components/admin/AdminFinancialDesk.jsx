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
import { Button, Card } from '../ui/index.js';

function formatPkr(amount) {
  const numeric = Number(amount) || 0;
  return `PKR ${numeric.toLocaleString('en-PK')}`;
}

export function AdminFinancialDesk() {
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
        err instanceof Error ? err.message : 'Unable to load escrow and commission ledger.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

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
            Revenue &amp; Escrow Financial Desk ({metrics.commissionRatePercent}% Commission)
          </h2>
          <p className="text-xs text-[#475569] mt-0.5">
            Live platform escrow custody, 3% commission revenue, and carrier settlement ledger.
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
          {loading ? 'Refreshing...' : 'Refresh Ledger'}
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
            <p className="text-xs font-semibold text-[#475569]">Gross Freight Volume</p>
            <Banknote className="h-4 w-4 text-[#0B192C]" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono text-xl font-bold text-[#0B192C] tabular-nums">
            {formatPkr(metrics.totalGmvPkr)}
          </p>
          <p className="mt-1 text-xs text-[#64748B]">
            Across {metrics.activeShipmentsCount} booked shipment
            {metrics.activeShipmentsCount === 1 ? '' : 's'}
          </p>
        </Card>

        <Card hoverable padding="md" surface="white">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-[#0F766E]">
              Platform Commission ({metrics.commissionRatePercent}%)
            </p>
            <CheckCircle2 className="h-4 w-4 text-[#0F766E]" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono text-xl font-bold text-[#0F766E] tabular-nums">
            {formatPkr(metrics.totalPlatformCommissionEarnedPkr)}
          </p>
          <p className="mt-1 text-xs text-[#64748B]">
            Earned from verified escrow deposits
          </p>
        </Card>

        <Card hoverable padding="md" surface="white">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-[#B45309]">Escrow Funds in Custody</p>
            <ShieldCheck className="h-4 w-4 text-[#B45309]" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono text-xl font-bold text-[#B45309] tabular-nums">
            {formatPkr(metrics.totalEscrowInCustodyPkr)}
          </p>
          <p className="mt-1 text-xs text-[#64748B]">
            Held pending advance / delivery release
          </p>
        </Card>

        <Card hoverable padding="md" surface="white">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-[#475569]">Carrier Payouts Disbursed</p>
            <Wallet className="h-4 w-4 text-[#0B192C]" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono text-xl font-bold text-[#0B192C] tabular-nums">
            {formatPkr(metrics.totalCarrierPayoutsDisbursedPkr)}
          </p>
          <p className="mt-1 text-xs text-[#64748B]">
            {metrics.totalTransactionsCount} escrow transaction
            {metrics.totalTransactionsCount === 1 ? '' : 's'}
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
                  Official Pak Dispatched Escrow Receiving Account
                </h3>
                <span className="text-[11px] font-mono font-semibold text-[#0F766E] bg-[#F0FDFA] border border-[#99F6E4] px-2 py-0.5 rounded-md">
                  Shipper Deposits Verified Here
                </span>
              </div>
              <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                <div className="rounded-lg bg-[#F4F6F8] border border-[#E2E8F0] p-2.5">
                  <p className="text-[#64748B]">Bank &amp; Branch</p>
                  <p className="mt-0.5 font-semibold text-[#0B192C]">{escrowAccount.bankName}</p>
                  <p className="text-[11px] text-[#475569] mt-0.5">{escrowAccount.branch}</p>
                </div>
                <div className="rounded-lg bg-[#F4F6F8] border border-[#E2E8F0] p-2.5">
                  <p className="text-[#64748B]">Account Title</p>
                  <p className="mt-0.5 font-semibold text-[#0B192C]">
                    {escrowAccount.accountTitle}
                  </p>
                </div>
                <div className="rounded-lg bg-[#F4F6F8] border border-[#E2E8F0] p-2.5">
                  <p className="text-[#64748B]">Account No. / IBAN</p>
                  <p className="mt-0.5 font-mono font-semibold text-[#0B192C]">
                    {escrowAccount.accountNumber}
                  </p>
                  <p className="font-mono text-[11px] text-[#475569] mt-0.5 break-all">
                    {escrowAccount.iban}
                  </p>
                </div>
                <div className="rounded-lg bg-[#F4F6F8] border border-[#E2E8F0] p-2.5">
                  <p className="text-[#64748B]">Raast ID &amp; Desk</p>
                  <p className="mt-0.5 font-mono font-semibold text-[#0B192C]">
                    {escrowAccount.raastId}
                  </p>
                  <p className="text-[11px] text-[#475569] mt-0.5">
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
              Escrow Deposits &amp; 3% Commission Ledger ({transactions.length})
            </h3>
          </div>
        </div>

        {loading && !data ? (
          <div className="p-8 text-center text-sm text-[#64748B]">
            Loading escrow transactions...
          </div>
        ) : transactions.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#64748B]">
            No escrow deposits recorded yet. When a shipper accepts a carrier bid and submits escrow deposit, transactions will appear here automatically.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F4F6F8] text-[#475569] font-semibold">
                  <th className="py-3 px-4">Transaction</th>
                  <th className="py-3 px-4">Shipment / Route</th>
                  <th className="py-3 px-4">Sender &amp; Reference</th>
                  <th className="py-3 px-4 text-right">Total Fare</th>
                  <th className="py-3 px-4 text-right">3% Commission</th>
                  <th className="py-3 px-4 text-right">Carrier Net</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {transactions.map((tx) => (
                  <tr key={tx.code} className="hover:bg-[#F8FAFC]">
                    <td className="py-3 px-4 align-top">
                      <p className="font-mono font-bold text-[#0B192C]">{tx.code}</p>
                      <p className="text-[11px] text-[#64748B] mt-0.5">{tx.createdAt}</p>
                    </td>
                    <td className="py-3 px-4 align-top">
                      <p className="font-mono font-semibold text-[#0B192C]">{tx.shipmentCode}</p>
                      <p className="text-[#475569] mt-0.5">{tx.route}</p>
                    </td>
                    <td className="py-3 px-4 align-top">
                      <p className="font-semibold text-[#0B192C]">
                        {tx.senderAccountTitle || '—'}
                      </p>
                      <p className="text-[11px] text-[#475569] mt-0.5">
                        {tx.paymentMethod} · {tx.bankName}
                      </p>
                      <p className="font-mono text-[11px] text-[#64748B] mt-0.5">
                        Ref: {tx.transactionReference || '—'}
                      </p>
                    </td>
                    <td className="py-3 px-4 align-top text-right font-mono font-bold text-[#0B192C] tabular-nums">
                      {formatPkr(tx.amountPkr)}
                    </td>
                    <td className="py-3 px-4 align-top text-right font-mono font-bold text-[#0F766E] tabular-nums">
                      {formatPkr(tx.platformCommissionPkr)}
                    </td>
                    <td className="py-3 px-4 align-top text-right font-mono text-[#0B192C] tabular-nums">
                      {formatPkr((tx.carrierAdvancePkr || 0) + (tx.carrierBalancePkr || 0))}
                    </td>
                    <td className="py-3 px-4 align-top">
                      <span className="inline-flex items-center px-2 py-0.5 rounded-md border border-[#99F6E4] bg-[#F0FDFA] text-[#0F766E] font-semibold">
                        {tx.status}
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
