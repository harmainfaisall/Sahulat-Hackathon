import { useEffect, useMemo, useState } from 'react';
import { MoreVertical, Search, ShieldAlert, ShieldCheck, Eye } from 'lucide-react';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { PageHeader } from '@/components/common/PageHeader';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { Dropdown } from '@/components/ui/Dropdown';
import { Modal } from '@/components/ui/Modal';
import { Pagination } from '@/components/ui/Pagination';
import { Table, type TableColumn } from '@/components/ui/Table';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import { DEMO_ADMIN_CUSTOMERS, PAKISTANI_CITIES } from '@/data/demoData';
import { adminApi } from '@/services/api/adminApi';
import type { ApiErrorPayload, CustomerAdminRecord } from '@/types';
import { formatDate, formatPKR } from '@/utils/format';

export function AdminCustomersPage() {
  const { sessionMode } = useAuth();
  const { showToast } = useToast();

  const [customers, setCustomers] = useState<CustomerAdminRecord[]>(() =>
    sessionMode === 'demo_preview' ? DEMO_ADMIN_CUSTOMERS : []
  );

  useEffect(() => {
    if (sessionMode === 'demo_preview') return;
    let active = true;
    adminApi
      .getCustomers({ limit: 100 })
      .then((res) => {
        if (active) setCustomers(res.items);
      })
      .catch(() => {
        if (active) setCustomers([]);
      });
    return () => {
      active = false;
    };
  }, [sessionMode]);
  const [search, setSearch] = useState('');
  const [cityFilter, setCityFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [inspectCustomer, setInspectCustomer] = useState<CustomerAdminRecord | null>(null);
  const [toggleTarget, setToggleTarget] = useState<CustomerAdminRecord | null>(null);
  const [isUpdating, setIsUpdating] = useState(false);

  const pageSize = 4;

  const filtered = useMemo(() => {
    return customers.filter((c) => {
      if (cityFilter !== 'all' && c.city !== cityFilter) return false;
      if (statusFilter !== 'all' && c.status !== statusFilter) return false;
      const q = search.trim().toLowerCase();
      if (q && !`${c.fullName} ${c.email} ${c.phone}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [customers, search, cityFilter, statusFilter]);

  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  const handleToggleStatus = async () => {
    if (!toggleTarget) return;
    const nextStatus: 'active' | 'suspended' =
      toggleTarget.status === 'active' ? 'suspended' : 'active';
    setIsUpdating(true);
    try {
      if (sessionMode === 'demo_preview') {
        setCustomers((prev) =>
          prev.map((c) => (c.id === toggleTarget.id ? { ...c, status: nextStatus } : c))
        );
        showToast({
          title: `Customer marked ${nextStatus} (UI Preview)`,
          variant: 'info',
        });
        setToggleTarget(null);
        return;
      }
      const res = await adminApi.updateCustomerStatus(toggleTarget.id, nextStatus);
      setCustomers((prev) => prev.map((c) => (c.id === toggleTarget.id ? res.customer : c)));
      showToast({ title: `Customer ${nextStatus}`, variant: 'success' });
      setToggleTarget(null);
    } catch (err) {
      const apiErr = err as ApiErrorPayload;
      showToast({ title: 'Update failed', description: apiErr.message, variant: 'error' });
    } finally {
      setIsUpdating(false);
    }
  };

  const columns: TableColumn<CustomerAdminRecord>[] = [
    {
      key: 'customer',
      header: 'Customer',
      render: (c) => (
        <div className="flex items-center gap-3">
          <Avatar name={c.fullName} size="sm" tone="royal" />
          <div>
            <p className="font-semibold text-[#141C19]">{c.fullName}</p>
            <p className="text-xs text-[#5C6963]">{c.email}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'city',
      header: 'City & Phone',
      render: (c) => (
        <div className="text-xs">
          <p className="font-semibold text-[#141C19]">{c.city}</p>
          <p className="text-[#5C6963]">{c.phone}</p>
        </div>
      ),
    },
    {
      key: 'bookings',
      header: 'Bookings',
      align: 'center',
      render: (c) => <span className="font-mono font-bold">{c.totalBookings}</span>,
    },
    {
      key: 'spent',
      header: 'Total Spent',
      align: 'right',
      render: (c) => <span className="font-mono font-bold">{formatPKR(c.totalSpent)}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (c) => (
        <Badge variant={c.status === 'active' ? 'mint' : 'danger'}>{c.status}</Badge>
      ),
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (c) => (
        <Dropdown
          trigger={
            <button
              type="button"
              aria-label="Customer actions"
              className="rounded-lg p-1.5 text-[#5C6963] hover:bg-[#ECF4D6] hover:text-[#141C19]"
            >
              <MoreVertical className="h-4 w-4" />
            </button>
          }
          items={[
            {
              id: 'inspect',
              label: 'View Details',
              icon: <Eye className="h-4 w-4" />,
              onClick: () => setInspectCustomer(c),
            },
            {
              id: 'toggle',
              label: c.status === 'active' ? 'Suspend Account' : 'Reactivate Account',
              icon:
                c.status === 'active' ? (
                  <ShieldAlert className="h-4 w-4" />
                ) : (
                  <ShieldCheck className="h-4 w-4" />
                ),
              danger: c.status === 'active',
              onClick: () => setToggleTarget(c),
            },
          ]}
        />
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Customers Management"
        subtitle="Inspect registered customer accounts, booking activity, and account status."
        breadcrumbs={[{ label: 'Admin', to: '/admin' }, { label: 'Customers' }]}
      />

      <Card padding="sm" className="grid grid-cols-1 sm:grid-cols-12 gap-3">
        <div className="sm:col-span-6 relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#5C6963]" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search name, email, or phone..."
            className="h-11 w-full rounded-xl border border-[#D9D3C4] bg-[#F7F4EC] pl-10 pr-3 text-sm focus:border-[#0D7A57] focus:bg-white focus:outline-none"
          />
        </div>
        <select
          value={cityFilter}
          onChange={(e) => {
            setCityFilter(e.target.value);
            setPage(1);
          }}
          className="sm:col-span-3 h-11 rounded-xl border border-[#D9D3C4] bg-[#F7F4EC] px-3 text-sm cursor-pointer"
        >
          <option value="all">All Cities</option>
          {PAKISTANI_CITIES.map((city) => (
            <option key={city} value={city}>
              {city}
            </option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="sm:col-span-3 h-11 rounded-xl border border-[#D9D3C4] bg-[#F7F4EC] px-3 text-sm cursor-pointer"
        >
          <option value="all">All Statuses</option>
          <option value="active">Active</option>
          <option value="suspended">Suspended</option>
        </select>
      </Card>

      <Table columns={columns} data={paginated} getRowKey={(c) => c.id} />

      <Pagination
        currentPage={page}
        totalPages={Math.max(1, Math.ceil(filtered.length / pageSize))}
        totalItems={filtered.length}
        pageSize={pageSize}
        onPageChange={setPage}
      />

      <Modal
        isOpen={Boolean(inspectCustomer)}
        onClose={() => setInspectCustomer(null)}
        title={inspectCustomer?.fullName || 'Customer Profile'}
        subtitle={inspectCustomer?.email}
      >
        {inspectCustomer && (
          <div className="space-y-3 text-sm">
            <div className="flex justify-between border-b border-[#EAE5DA] pb-2">
              <span className="text-[#5C6963]">Phone</span>
              <span className="font-semibold">{inspectCustomer.phone}</span>
            </div>
            <div className="flex justify-between border-b border-[#EAE5DA] pb-2">
              <span className="text-[#5C6963]">City</span>
              <span className="font-semibold">{inspectCustomer.city}</span>
            </div>
            <div className="flex justify-between border-b border-[#EAE5DA] pb-2">
              <span className="text-[#5C6963]">Joined</span>
              <span>{formatDate(inspectCustomer.joinedAt)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#5C6963]">Lifetime Spend</span>
              <span className="font-mono font-bold text-[#0D7A57]">
                {formatPKR(inspectCustomer.totalSpent)}
              </span>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(toggleTarget)}
        onClose={() => setToggleTarget(null)}
        onConfirm={() => void handleToggleStatus()}
        isLoading={isUpdating}
        variant={toggleTarget?.status === 'active' ? 'danger' : 'primary'}
        title={
          toggleTarget?.status === 'active'
            ? `Suspend ${toggleTarget?.fullName}?`
            : `Reactivate ${toggleTarget?.fullName}?`
        }
        description="This action updates customer access permissions through the backend governance API."
        confirmLabel={toggleTarget?.status === 'active' ? 'Suspend Account' : 'Reactivate'}
      />
    </div>
  );
}
