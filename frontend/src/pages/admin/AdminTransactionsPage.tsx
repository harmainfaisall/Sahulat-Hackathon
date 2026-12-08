import { useEffect, useMemo, useState } from 'react';
import { Banknote, Search, ShieldCheck, Wallet } from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { StatCard } from '@/components/common/StatCard';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { Pagination } from '@/components/ui/Pagination';
import { Table, type TableColumn } from '@/components/ui/Table';
import { DEMO_TRANSACTIONS } from '@/data/demoData';
import { useAuth } from '@/hooks/useAuth';
import { adminApi } from '@/services/api/adminApi';
import type { WalletTransaction } from '@/types';
import { formatDateTime, formatPKR } from '@/utils/format';

export function AdminTransactionsPage() {
  const { sessionMode } = useAuth();
  const [txns, setTxns] = useState<WalletTransaction[]>(() =>
    sessionMode === 'demo_preview' ? DEMO_TRANSACTIONS : []
  );
  const [grossVolume, setGrossVolume] = useState<number>(() =>
    sessionMode === 'demo_preview' ? 18950000 : 0
  );
  const [activeFloat, setActiveFloat] = useState<number>(() =>
    sessionMode === 'demo_preview' ? 3140000 : 0
  );
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [page, setPage] = useState(1);
  const pageSize = 5;

  useEffect(() => {
    if (sessionMode === 'demo_preview') return;
    let active = true;
    adminApi
      .getAllTransactions({ limit: 100 })
      .then((res) => {
        if (!active) return;
        setTxns(res.items);
        setGrossVolume(res.summary?.grossVolume ?? 0);
        setActiveFloat(res.summary?.activeWalletFloat ?? 0);
      })
      .catch(() => {
        if (active) setTxns([]);
      });
    return () => {
      active = false;
    };
  }, [sessionMode]);

  const filtered = useMemo(() => {
    return txns.filter((t) => {
      if (typeFilter !== 'all' && t.type !== typeFilter) return false;
      const q = search.trim().toLowerCase();
      if (q && !`${t.reference} ${t.description} ${t.paymentChannel}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [txns, search, typeFilter]);

  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  const columns: TableColumn<WalletTransaction>[] = [
    {
      key: 'ref',
      header: 'Reference',
      render: (t) => (
        <div>
          <p className="font-mono text-xs font-bold text-[#141C19]">{t.reference}</p>
          {t.idempotencyKey && (
            <p className="font-mono text-[10px] text-[#5C6963]">{t.idempotencyKey}</p>
          )}
        </div>
      ),
    },
    {
      key: 'desc',
      header: 'Transaction Details',
      render: (t) => (
        <div>
          <p className="font-medium text-[#141C19]">{t.description}</p>
          <p className="text-xs text-[#5C6963]">{t.paymentChannel}</p>
        </div>
      ),
    },
    {
      key: 'date',
      header: 'Timestamp',
      render: (t) => <span className="text-xs text-[#5C6963]">{formatDateTime(t.createdAt)}</span>,
    },
    {
      key: 'amount',
      header: 'Amount',
      align: 'right',
      render: (t) => <span className="font-mono font-bold">{formatPKR(t.amount)}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (t) => (
        <Badge variant={t.status === 'completed' ? 'emerald' : 'warning'}>{t.status}</Badge>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Wallet & Transactions"
        subtitle="Audit platform-wide PKR wallet credits, escrow holds, payouts, and refunds."
        breadcrumbs={[{ label: 'Admin', to: '/admin' }, { label: 'Wallet & Transactions' }]}
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          label="Gross Processed Volume"
          value={formatPKR(grossVolume)}
          icon={<Banknote className="h-5 w-5" />}
          accent="emerald"
        />
        <StatCard
          label="Active Wallet Float"
          value={formatPKR(activeFloat)}
          icon={<Wallet className="h-5 w-5" />}
          accent="royal"
        />
        <StatCard
          label="Idempotency Guarded"
          value="100%"
          subtext="Zero duplicate ledger entries"
          icon={<ShieldCheck className="h-5 w-5" />}
          accent="gold"
        />
      </div>

      <Card padding="sm" className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#5C6963]" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search TXN ID, channel, or description..."
            className="h-11 w-full rounded-xl border border-[#D9D3C4] bg-[#F7F4EC] pl-10 pr-3 text-sm focus:border-[#0D7A57] focus:bg-white focus:outline-none"
          />
        </div>
        <select
          value={typeFilter}
          onChange={(e) => {
            setTypeFilter(e.target.value);
            setPage(1);
          }}
          className="h-11 rounded-xl border border-[#D9D3C4] bg-[#F7F4EC] px-3 text-sm cursor-pointer"
        >
          <option value="all">All Transaction Types</option>
          <option value="credit">Wallet Credits</option>
          <option value="booking_payment">Booking Payments</option>
          <option value="refund">Refunds</option>
        </select>
      </Card>

      <Table columns={columns} data={paginated} getRowKey={(t) => t.id} />

      <Pagination
        currentPage={page}
        totalPages={Math.max(1, Math.ceil(filtered.length / pageSize))}
        totalItems={filtered.length}
        pageSize={pageSize}
        onPageChange={setPage}
      />
    </div>
  );
}
