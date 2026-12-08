import { useEffect, useState } from 'react';
import { Banknote, CheckCircle2, Clock, TrendingUp } from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { StatCard } from '@/components/common/StatCard';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { Table, type TableColumn } from '@/components/ui/Table';
import { useAuth } from '@/hooks/useAuth';
import { providersApi, type ProviderEarningsData, type ProviderSettlementRecord } from '@/services/api/providersApi';
import { formatDate, formatPKR } from '@/utils/format';

type PayoutRecord = ProviderSettlementRecord;

const DEMO_PAYOUTS: PayoutRecord[] = [
  {
    id: 'pay_01',
    reference: 'PAY-SHL-1042',
    period: 'Dec 01 – Dec 07, 2026',
    jobsCount: 16,
    grossAmount: 48600,
    platformFee: 3888,
    netPayout: 44712,
    status: 'processing',
    paidAt: '2026-12-08T00:00:00Z',
  },
  {
    id: 'pay_02',
    reference: 'PAY-SHL-1019',
    period: 'Nov 24 – Nov 30, 2026',
    jobsCount: 19,
    grossAmount: 55200,
    platformFee: 4416,
    netPayout: 50784,
    status: 'paid',
    paidAt: '2026-12-01T10:00:00Z',
  },
  {
    id: 'pay_03',
    reference: 'PAY-SHL-0994',
    period: 'Nov 17 – Nov 23, 2026',
    jobsCount: 14,
    grossAmount: 41000,
    platformFee: 3280,
    netPayout: 37720,
    status: 'paid',
    paidAt: '2026-11-24T10:00:00Z',
  },
];

export function ProviderEarningsPage() {
  const { sessionMode } = useAuth();
  const [earnings, setEarnings] = useState<ProviderEarningsData | null>(null);

  useEffect(() => {
    if (sessionMode === 'demo_preview') return;
    let active = true;
    providersApi
      .getMyEarnings()
      .then((res) => {
        if (active) setEarnings(res.earnings);
      })
      .catch(() => {
        // Keep zeroed state
      });
    return () => {
      active = false;
    };
  }, [sessionMode]);

  const availableNet = sessionMode === 'demo_preview' ? 44712 : earnings?.availableNetBalance ?? 0;
  const thirtyDay = sessionMode === 'demo_preview' ? 184500 : earnings?.thirtyDayRevenue ?? 0;
  const pendingClearance = sessionMode === 'demo_preview' ? 11800 : earnings?.pendingClearance ?? 0;
  const lifetimePaidOut = sessionMode === 'demo_preview' ? 1420000 : earnings?.lifetimePaidOut ?? 0;
  const settlements = sessionMode === 'demo_preview' ? DEMO_PAYOUTS : earnings?.settlements ?? [];

  const columns: TableColumn<PayoutRecord>[] = [
    {
      key: 'ref',
      header: 'Payout Ref',
      render: (r) => <span className="font-mono text-xs font-bold text-[#141C19]">{r.reference}</span>,
    },
    {
      key: 'period',
      header: 'Settlement Period',
      render: (r) => (
        <div>
          <p className="font-semibold text-[#141C19]">{r.period}</p>
          <p className="text-xs text-[#5C6963]">{r.jobsCount} completed jobs</p>
        </div>
      ),
    },
    {
      key: 'gross',
      header: 'Gross',
      align: 'right',
      render: (r) => <span className="font-mono text-xs">{formatPKR(r.grossAmount)}</span>,
    },
    {
      key: 'net',
      header: 'Net Payout (92%)',
      align: 'right',
      render: (r) => <span className="font-mono font-bold text-[#0D7A57]">{formatPKR(r.netPayout)}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) => (
        <Badge variant={r.status === 'paid' ? 'emerald' : 'gold'}>
          {r.status === 'paid' ? `Paid · ${formatDate(r.paidAt)}` : 'Processing'}
        </Badge>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Earnings & Payouts"
        subtitle="Track gross revenue, 8% Sahulat concierge fee, and weekly IBFT bank settlements."
        breadcrumbs={[{ label: 'Provider', to: '/provider' }, { label: 'Earnings' }]}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Available Net Balance"
          value={formatPKR(availableNet)}
          subtext="Disburses Friday via IBFT"
          icon={<Banknote className="h-5 w-5" />}
          accent="emerald"
        />
        <StatCard
          label="30-Day Revenue"
          value={formatPKR(thirtyDay)}
          trend="+14%"
          icon={<TrendingUp className="h-5 w-5" />}
          accent="royal"
        />
        <StatCard
          label="Pending Clearance"
          value={formatPKR(pendingClearance)}
          subtext="In-progress jobs"
          icon={<Clock className="h-5 w-5" />}
          accent="gold"
        />
        <StatCard
          label="Lifetime Paid Out"
          value={formatPKR(lifetimePaidOut)}
          icon={<CheckCircle2 className="h-5 w-5" />}
          accent="forest"
        />
      </div>

      <Card padding="none">
        <div className="border-b border-[#E2DDD1] px-6 py-4">
          <h2 className="font-display text-lg font-bold text-[#141C19]">Settlement History</h2>
        </div>
        <div className="p-4">
          <Table columns={columns} data={settlements} getRowKey={(r) => r.id} />
        </div>
      </Card>
    </div>
  );
}
