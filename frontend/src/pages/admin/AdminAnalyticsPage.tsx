import { useEffect, useState } from 'react';
import { BarChart3, PieChart, TrendingUp } from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { Card } from '@/components/ui/Card';
import { useAuth } from '@/hooks/useAuth';
import { adminApi } from '@/services/api/adminApi';
import { formatPKR } from '@/utils/format';

const CATEGORY_COLORS = [
  'bg-[#0C2E24]',
  'bg-[#0D7A57]',
  'bg-[#C7DE8A]',
  'bg-[#3A5A4B]',
  'bg-[#8D968E]',
];

const CATEGORY_SHARE = [
  { name: 'AC Repair', revenue: 740000, pct: 30, color: 'bg-[#0C2E24]' },
  { name: 'Home Cleaning', revenue: 560000, pct: 23, color: 'bg-[#0D7A57]' },
  { name: 'Beauty & Wellness', revenue: 430000, pct: 17, color: 'bg-[#C7DE8A]' },
  { name: 'Electrical & UPS', revenue: 375000, pct: 15, color: 'bg-[#3A5A4B]' },
  { name: 'Plumbing & Others', revenue: 380000, pct: 15, color: 'bg-[#8D968E]' },
];

const MONTHLY_GMV = [
  { month: 'Jul', value: 1450000 },
  { month: 'Aug', value: 1680000 },
  { month: 'Sep', value: 1590000 },
  { month: 'Oct', value: 1920000 },
  { month: 'Nov', value: 2140000 },
  { month: 'Dec', value: 2485000 },
];

export function AdminAnalyticsPage() {
  const { sessionMode } = useAuth();
  const [categoryShare, setCategoryShare] = useState(() =>
    sessionMode === 'demo_preview' ? CATEGORY_SHARE : []
  );
  const [monthlyGmv, setMonthlyGmv] = useState(() =>
    sessionMode === 'demo_preview' ? MONTHLY_GMV : []
  );
  const [avgBookingValue, setAvgBookingValue] = useState(() =>
    sessionMode === 'demo_preview' ? 3480 : 0
  );
  const [completionRate, setCompletionRate] = useState(() =>
    sessionMode === 'demo_preview' ? 94.2 : 0
  );
  const [repeatRate, setRepeatRate] = useState(() =>
    sessionMode === 'demo_preview' ? 68.5 : 0
  );

  useEffect(() => {
    if (sessionMode === 'demo_preview') return;

    let active = true;
    adminApi
      .getAnalytics()
      .then((res) => {
        if (!active) return;
        setCategoryShare(
          res.categoryShare.map((c, idx) => ({
            name: c.name,
            revenue: c.revenue,
            pct: c.pct,
            color: CATEGORY_COLORS[idx % CATEGORY_COLORS.length],
          }))
        );
        setMonthlyGmv(res.monthlyGmv);
        setAvgBookingValue(res.metrics.avgBookingValue);
        setCompletionRate(res.metrics.completionRate);
        setRepeatRate(res.metrics.repeatHouseholdRate);
      })
      .catch(() => {
        // Leave zeroed state
      });
    return () => {
      active = false;
    };
  }, [sessionMode]);

  const maxVal = Math.max(1000, ...monthlyGmv.map((m) => m.value));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Financial & Marketplace Analytics"
        subtitle="Category mix, monthly platform yield, and operational SLAs."
        breadcrumbs={[{ label: 'Admin', to: '/admin' }, { label: 'Analytics' }]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card padding="lg" className="lg:col-span-7 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-editorial text-2xl text-[#141C19]">
                Monthly Platform Revenue (PKR)
              </h2>
              <p className="text-xs text-[#5C6963]">6-month gross concierge fee trajectory</p>
            </div>
            <TrendingUp className="h-5 w-5 text-[#0D7A57]" />
          </div>

          <div className="flex items-end justify-between gap-3 h-52 pt-4">
            {monthlyGmv.map((m) => {
              const pct = Math.max(16, Math.round((m.value / maxVal) * 100));
              return (
                <div key={m.month} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                  <span className="font-mono text-[10px] font-bold text-[#5C6963]">
                    {(m.value / 1000000).toFixed(2)}M
                  </span>
                  <div className="w-full max-w-12 rounded-t-xl bg-[#EFEAE0] h-full flex items-end overflow-hidden">
                    <div
                      style={{ height: `${pct}%` }}
                      className="w-full rounded-t-xl bg-[#0C2E24] hover:bg-[#0D7A57] transition-colors"
                    />
                  </div>
                  <span className="text-xs font-bold text-[#141C19]">{m.month}</span>
                </div>
              );
            })}
          </div>
        </Card>

        <Card padding="lg" className="lg:col-span-5 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-editorial text-2xl text-[#141C19]">Revenue by Category</h2>
              <p className="text-xs text-[#5C6963]">Share across core service verticals</p>
            </div>
            <PieChart className="h-5 w-5 text-[#0C2E24]" />
          </div>

          <div className="space-y-4">
            {categoryShare.map((cat) => (
              <div key={cat.name} className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="font-bold text-[#141C19]">{cat.name}</span>
                  <span className="font-mono text-[#5C6963]">
                    {formatPKR(cat.revenue)} ({cat.pct}%)
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-[#EFEAE0] overflow-hidden">
                  <div style={{ width: `${cat.pct}%` }} className={`h-full rounded-full ${cat.color}`} />
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card variant="mint" className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div className="flex items-center gap-3">
          <BarChart3 className="h-8 w-8 text-[#0C2E24]" />
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#5C6963]">
              Avg Booking Value
            </p>
            <p className="font-editorial text-3xl text-[#141C19]">{formatPKR(avgBookingValue)}</p>
          </div>
        </div>
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#5C6963]">
            Completion Rate
          </p>
          <p className="font-editorial text-3xl text-[#141C19]">{completionRate}%</p>
        </div>
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#5C6963]">
            Repeat Household Rate
          </p>
          <p className="font-editorial text-3xl text-[#141C19]">{repeatRate}%</p>
        </div>
      </Card>
    </div>
  );
}
