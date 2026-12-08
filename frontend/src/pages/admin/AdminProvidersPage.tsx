import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BadgeCheck, Eye, MoreVertical, Search, ShieldOff } from 'lucide-react';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { PageHeader } from '@/components/common/PageHeader';
import { RatingStars } from '@/components/common/RatingStars';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { Dropdown } from '@/components/ui/Dropdown';
import { Pagination } from '@/components/ui/Pagination';
import { Table, type TableColumn } from '@/components/ui/Table';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import { DEMO_CATEGORIES, DEMO_PROVIDERS } from '@/data/demoData';
import { adminApi } from '@/services/api/adminApi';
import { servicesApi } from '@/services/api/servicesApi';
import type { ApiErrorPayload, ProviderProfile, ServiceCategory } from '@/types';
import { formatPKR } from '@/utils/format';

export function AdminProvidersPage() {
  const navigate = useNavigate();
  const { sessionMode } = useAuth();
  const { showToast } = useToast();

  const [providers, setProviders] = useState<ProviderProfile[]>(() =>
    sessionMode === 'demo_preview' ? DEMO_PROVIDERS : []
  );
  const [categories, setCategories] = useState<ServiceCategory[]>(DEMO_CATEGORIES);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [revokeTarget, setRevokeTarget] = useState<ProviderProfile | null>(null);
  const pageSize = 5;

  useEffect(() => {
    if (sessionMode === 'demo_preview') return;
    let active = true;
    Promise.all([adminApi.getProviders({ limit: 100 }), servicesApi.getCategories()])
      .then(([provRes, catRes]) => {
        if (!active) return;
        setProviders(provRes.items);
        if (catRes.categories.length > 0) setCategories(catRes.categories);
      })
      .catch(() => {
        if (active) setProviders([]);
      });
    return () => {
      active = false;
    };
  }, [sessionMode]);

  const filtered = useMemo(() => {
    return providers.filter((p) => {
      if (categoryFilter !== 'all' && p.primaryCategory !== categoryFilter) return false;
      if (statusFilter !== 'all' && p.verificationStatus !== statusFilter) return false;
      const q = search.trim().toLowerCase();
      if (q && !`${p.fullName} ${p.city} ${p.primaryCategory}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [providers, search, categoryFilter, statusFilter]);

  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  const handleToggleVerification = async () => {
    if (!revokeTarget) return;
    const nextStatus = revokeTarget.verificationStatus === 'verified' ? 'unverified' : 'verified';

    if (sessionMode === 'demo_preview') {
      setProviders((prev) =>
        prev.map((p) => (p.id === revokeTarget.id ? { ...p, verificationStatus: nextStatus } : p))
      );
      showToast({
        title: `Provider verification set to ${nextStatus} (UI Preview)`,
        variant: 'info',
      });
      setRevokeTarget(null);
      return;
    }

    try {
      const res = await adminApi.updateProviderVerification(revokeTarget.id, nextStatus);
      setProviders((prev) =>
        prev.map((p) => (p.id === revokeTarget.id ? res.provider : p))
      );
      showToast({
        title: `Provider verification set to ${nextStatus}`,
        variant: 'success',
      });
      setRevokeTarget(null);
    } catch (err) {
      const apiErr = err as ApiErrorPayload;
      showToast({ title: 'Update failed', description: apiErr.message, variant: 'error' });
    }
  };

  const columns: TableColumn<ProviderProfile>[] = [
    {
      key: 'provider',
      header: 'Provider',
      render: (p) => (
        <div className="flex items-center gap-3">
          <Avatar
            name={p.fullName}
            size="sm"
            verified={p.verificationStatus === 'verified'}
          />
          <div>
            <p className="font-semibold text-[#141C19]">{p.fullName}</p>
            <p className="text-xs text-[#5C6963]">
              {p.primaryCategory} · {p.city}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: 'rating',
      header: 'Rating & Jobs',
      render: (p) => (
        <div className="space-y-0.5">
          <RatingStars rating={p.rating} reviewsCount={p.reviewsCount} />
          <p className="text-xs text-[#5C6963]">{p.completedJobs} completed</p>
        </div>
      ),
    },
    {
      key: 'rate',
      header: 'Starting Rate',
      align: 'right',
      render: (p) => <span className="font-mono font-bold">{formatPKR(p.startingPrice)}</span>,
    },
    {
      key: 'status',
      header: 'Verification',
      render: (p) => (
        <Badge
          variant={
            p.verificationStatus === 'verified'
              ? 'emerald'
              : p.verificationStatus === 'pending'
                ? 'warning'
                : 'neutral'
          }
        >
          {p.verificationStatus}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (p) => (
        <Dropdown
          trigger={
            <button
              type="button"
              aria-label="Provider actions"
              className="rounded-lg p-1.5 text-[#5C6963] hover:bg-[#ECF4D6]"
            >
              <MoreVertical className="h-4 w-4" />
            </button>
          }
          items={[
            {
              id: 'view',
              label: 'Open Public Profile',
              icon: <Eye className="h-4 w-4" />,
              onClick: () => navigate(`/providers/${p.id}`),
            },
            {
              id: 'verify',
              label:
                p.verificationStatus === 'verified' ? 'Revoke Verification' : 'Mark Verified',
              icon:
                p.verificationStatus === 'verified' ? (
                  <ShieldOff className="h-4 w-4" />
                ) : (
                  <BadgeCheck className="h-4 w-4" />
                ),
              danger: p.verificationStatus === 'verified',
              onClick: () => setRevokeTarget(p),
            },
          ]}
        />
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Providers Directory"
        subtitle="Manage registered professionals, ratings, and verification standing."
        breadcrumbs={[{ label: 'Admin', to: '/admin' }, { label: 'Providers' }]}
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
            placeholder="Search provider name, city, or specialty..."
            className="h-11 w-full rounded-xl border border-[#D9D3C4] bg-[#F7F4EC] pl-10 pr-3 text-sm focus:border-[#0D7A57] focus:bg-white focus:outline-none"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => {
            setCategoryFilter(e.target.value);
            setPage(1);
          }}
          className="sm:col-span-3 h-11 rounded-xl border border-[#D9D3C4] bg-[#F7F4EC] px-3 text-sm cursor-pointer"
        >
          <option value="all">All Categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.name}>
              {c.name}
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
          <option value="all">All Verification States</option>
          <option value="verified">Verified</option>
          <option value="pending">Pending</option>
          <option value="unverified">Unverified</option>
        </select>
      </Card>

      <Table columns={columns} data={paginated} getRowKey={(p) => p.id} />

      <Pagination
        currentPage={page}
        totalPages={Math.max(1, Math.ceil(filtered.length / pageSize))}
        totalItems={filtered.length}
        pageSize={pageSize}
        onPageChange={setPage}
      />

      <ConfirmDialog
        isOpen={Boolean(revokeTarget)}
        onClose={() => setRevokeTarget(null)}
        onConfirm={() => void handleToggleVerification()}
        variant={revokeTarget?.verificationStatus === 'verified' ? 'danger' : 'primary'}
        title={
          revokeTarget?.verificationStatus === 'verified'
            ? `Revoke verification for ${revokeTarget.fullName}?`
            : `Approve verification for ${revokeTarget?.fullName}?`
        }
        description="Changing verification standing updates badge visibility across search and booking results."
      />
    </div>
  );
}
