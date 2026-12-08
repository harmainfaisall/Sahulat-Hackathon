import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Lock,
  PlusCircle,
  ShieldCheck,
  Wallet as WalletIcon,
} from 'lucide-react';
import { ErrorState } from '@/components/common/ErrorState';
import { PageHeader } from '@/components/common/PageHeader';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { DEMO_TRANSACTIONS, DEMO_WALLET } from '@/data/demoData';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import { walletApi, type TopUpPayload } from '@/services/api/walletApi';
import type { ApiErrorPayload, WalletSummary, WalletTransaction } from '@/types';
import { formatDateTime, formatPKR, generateIdempotencyKey } from '@/utils/format';

const TOPUP_PRESETS = [2000, 5000, 10000, 15000];

export function WalletPage() {
  const { sessionMode } = useAuth();
  const { showToast } = useToast();

  const [wallet, setWallet] = useState<WalletSummary>(() =>
    sessionMode === 'demo_preview'
      ? DEMO_WALLET
      : {
          balance: 0,
          pendingBalance: 0,
          totalSpent: 0,
          totalTopUps: 0,
          currency: 'PKR',
          lastUpdated: new Date().toISOString(),
        }
  );
  const [recentTxns, setRecentTxns] = useState<WalletTransaction[]>(() =>
    sessionMode === 'demo_preview' ? DEMO_TRANSACTIONS.slice(0, 4) : []
  );

  useEffect(() => {
    if (sessionMode === 'demo_preview') return;

    let active = true;
    Promise.all([walletApi.getWalletSummary(), walletApi.getTransactions({ limit: 5 })])
      .then(([wRes, tRes]) => {
        if (!active) return;
        setWallet(wRes.wallet);
        setRecentTxns(tRes.items);
      })
      .catch(() => {
        // Leave clean empty wallet state on error
      });
    return () => {
      active = false;
    };
  }, [sessionMode]);
  const [amount, setAmount] = useState('5000');
  const [channel, setChannel] = useState<TopUpPayload['channel']>('JazzCash');
  const [idempotencyKey, setIdempotencyKey] = useState(() => generateIdempotencyKey('topup'));
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [topUpError, setTopUpError] = useState<string | null>(null);

  const handleTopUp = async (e: FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount < 500) {
      setTopUpError('Minimum wallet top-up is PKR 500.');
      return;
    }

    setTopUpError(null);
    setIsSubmitting(true);

    try {
      const res = await walletApi.topUpWallet(
        { amount: numericAmount, channel },
        idempotencyKey
      );
      setWallet(res.wallet);
      setRecentTxns((prev) => [res.transaction, ...prev]);
      setIdempotencyKey(generateIdempotencyKey('topup'));
      showToast({
        title: 'Wallet funded successfully',
        description: `${formatPKR(numericAmount)} added via ${channel}.`,
        variant: 'success',
      });
    } catch (err) {
      const apiErr = err as ApiErrorPayload;
      setTopUpError(
        apiErr.message ||
          'Wallet top-up requires an active Sahulat backend server. No balance was modified.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Sahulat Wallet"
        subtitle="Manage your PKR balance, idempotent top-ups, and escrow-protected booking payments."
        breadcrumbs={[{ label: 'Customer', to: '/customer' }, { label: 'Wallet' }]}
        actions={
          <Link to="/customer/transactions">
            <Button variant="outline" size="sm">
              Full Ledger
            </Button>
          </Link>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 space-y-6">
          <Card variant="forest" padding="lg" className="bg-arch-dark space-y-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-[#C7DE8A]">
                <WalletIcon className="h-4 w-4" />
                Available Wallet Balance
              </div>
              <Badge variant="gold">PKR</Badge>
            </div>
            <p className="font-editorial text-5xl font-normal tracking-tight text-[#F7F4EC]">
              {formatPKR(wallet.balance)}
            </p>
            <div className="grid grid-cols-2 gap-3 border-t border-white/15 pt-4 text-xs">
              <div>
                <p className="text-[#F7F4EC]/65">Escrow Pending</p>
                <p className="mt-0.5 font-mono text-sm font-bold text-[#C7DE8A]">
                  {formatPKR(wallet.pendingBalance)}
                </p>
              </div>
              <div>
                <p className="text-[#F7F4EC]/65">Lifetime Top-ups</p>
                <p className="mt-0.5 font-mono text-sm font-bold">
                  {formatPKR(wallet.totalTopUps)}
                </p>
              </div>
            </div>
          </Card>

          <Card padding="lg">
            <div className="flex items-center justify-between">
              <h2 className="font-editorial text-2xl text-[#141C19]">Add Funds</h2>
              <ShieldCheck className="h-5 w-5 text-[#0D7A57]" />
            </div>
            <p className="mt-1 text-xs text-[#5C6963]">
              Single-use idempotency keys ensure zero duplicate wallet charges.
            </p>

            <form onSubmit={handleTopUp} className="mt-4 space-y-4">
              <div className="flex flex-wrap gap-2">
                {TOPUP_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setAmount(String(preset))}
                    className={`rounded-full border px-3.5 py-1.5 font-mono text-xs font-bold transition-colors cursor-pointer ${
                      amount === String(preset)
                        ? 'border-[#0C2E24] bg-[#0C2E24] text-[#C7DE8A]'
                        : 'border-[#D9D3C4] bg-[#F7F4EC] text-[#141C19] hover:bg-white'
                    }`}
                  >
                    {formatPKR(preset)}
                  </button>
                ))}
              </div>

              <Input
                label="Amount (PKR)"
                type="number"
                min={500}
                max={250000}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />

              <Select
                label="Funding Channel"
                value={channel}
                onChange={(e) => setChannel(e.target.value as TopUpPayload['channel'])}
                options={[
                  { label: 'JazzCash Mobile Account', value: 'JazzCash' },
                  { label: 'Easypaisa Wallet', value: 'Easypaisa' },
                  { label: 'Bank Transfer (IBFT)', value: 'Bank Transfer' },
                  { label: 'Debit / Credit Card', value: 'Card' },
                ]}
              />

              <div className="rounded-xl border border-[#E2DDD1] bg-[#F7F4EC] px-3 py-2 text-[11px] text-[#5C6963] flex items-center gap-2">
                <Lock className="h-3.5 w-3.5 shrink-0 text-[#0D7A57]" />
                <span className="font-mono truncate">Idempotency-Key: {idempotencyKey}</span>
              </div>

              {topUpError && <ErrorState title="Top-Up Not Processed" message={topUpError} />}

              <Button
                type="submit"
                fullWidth
                size="lg"
                variant="lime"
                isLoading={isSubmitting}
                leftIcon={<PlusCircle className="h-4.5 w-4.5" />}
              >
                Add {formatPKR(Number(amount) || 0)} via {channel}
              </Button>
            </form>
          </Card>
        </div>

        <div className="lg:col-span-7">
          <Card padding="lg" className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-editorial text-2xl text-[#141C19]">
                  Recent Wallet Activity
                </h2>
                <p className="text-xs text-[#5C6963]">
                  Latest credits, booking settlements, and refunds.
                </p>
              </div>
              <Link
                to="/customer/transactions"
                className="text-xs font-bold text-[#0C2E24] hover:underline"
              >
                See full ledger →
              </Link>
            </div>

            <div className="divide-y divide-[#EAE5DA]">
              {recentTxns.map((txn) => {
                const isCredit = txn.type === 'credit' || txn.type === 'refund';
                return (
                  <div
                    key={txn.id}
                    className="flex items-center justify-between gap-4 py-4 first:pt-0 last:pb-0"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
                          isCredit
                            ? 'bg-[#ECF4D6] text-[#0C2E24]'
                            : 'bg-[#EFEAE0] text-[#141C19]'
                        }`}
                      >
                        {isCredit ? (
                          <ArrowDownLeft className="h-4.5 w-4.5" />
                        ) : (
                          <ArrowUpRight className="h-4.5 w-4.5" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[#141C19]">
                          {txn.description}
                        </p>
                        <p className="text-xs text-[#5C6963]">
                          <span className="font-mono">{txn.reference}</span> · {txn.paymentChannel}{' '}
                          · {formatDateTime(txn.createdAt)}
                        </p>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <p
                        className={`font-mono text-sm font-bold ${
                          isCredit ? 'text-[#0D7A57]' : 'text-[#141C19]'
                        }`}
                      >
                        {isCredit ? '+' : '-'}
                        {formatPKR(txn.amount)}
                      </p>
                      <Badge variant={txn.status === 'completed' ? 'mint' : 'warning'}>
                        {txn.status}
                      </Badge>
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
