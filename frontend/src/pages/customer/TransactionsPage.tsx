import { useEffect, useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { Pagination } from '@/components/ui/Pagination';
import { Table, type TableColumn } from '@/components/ui/Table';
import { DEMO_TRANSACTIONS } from '@/data/demoData';
import { useAuth } from '@/hooks/useAuth';
import { walletApi } from '@/services/api/walletApi';
import type { WalletTransaction } from '@/types';
import { formatDateTime, formatPKR } from '@/utils/format';

export function TransactionsPage() {
  const { sessionMode } = useAuth();
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [txns, setTxns] = useState<WalletTransaction[]>(() =>
    sessionMode === 'demo_preview' ? DEMO_TRANSACTIONS : []
  );
  const pageSize = 5;

  useEffect(() => {
    if (sessionMode === 'demo_preview') return;
    let active = true;
    walletApi
      .getTransactions({ limit: 100 })
      .then((res) => {
        if (active) setTxns(res.items);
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
      if (
        q &&
        !`${t.reference} ${t.description} ${t.bookingReference || ''}`
          .toLowerCase()
          .includes(q)
      ) {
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
            <p className="font-mono text-[10px] text-[#5C6963]">Key: {t.idempotencyKey}</p>
          )}
        </div>
      ),
    },
    {
      key: 'desc',
      header: 'Description',
      render: (t) => (
        <div>
          <p className="text-sm font-medium text-[#141C19]">{t.description}</p>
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
      render: (t) => {
        const isCredit = t.type === 'credit' || t.type === 'refund';
        return (
          <span className={`font-mono font-bold ${isCredit ? 'text-[#0D7A57]' : 'text-[#141C19]'}`}>
            {isCredit ? '+' : '-'}
            {formatPKR(t.amount)}
          </span>
        );
      },
    },
    {
      key: 'status',
      header: 'Status',
      render: (t) => (
        <Badge variant={t.status === 'completed' ? 'mint' : 'warning'}>{t.status}</Badge>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Transactions Ledger"
        subtitle="Audit trail of every wallet credit, booking payment, and automatic refund."
        breadcrumbs={[
          { label: 'Customer', to: '/customer' },
          { label: 'Wallet', to: '/customer/wallet' },
          { label: 'Transactions' },
        ]}
      />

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
            placeholder="Search TXN reference or booking code..."
            className="h-11 w-full rounded-xl border border-[#D9D3C4] bg-[#F7F4EC] pl-10 pr-3 text-sm focus:border-[#0D7A57] focus:bg-white focus:outline-none"
          />
        </div>
        <select
          value={typeFilter}
          onChange={(e) => {
            setTypeFilter(e.target.value);
            setPage(1);
          }}
          className="h-11 rounded-xl border border-[#D9D3C4] bg-[#F7F4EC] px-3 text-sm focus:border-[#0D7A57] focus:outline-none cursor-pointer"
        >
          <option value="all">All Types</option>
          <option value="credit">Wallet Top-ups</option>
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
