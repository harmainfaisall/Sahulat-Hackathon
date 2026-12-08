import { useEffect, useState } from 'react';
import { BadgeCheck, ExternalLink, FileCheck, ShieldAlert, XCircle } from 'lucide-react';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { EmptyState } from '@/components/common/EmptyState';
import { PageHeader } from '@/components/common/PageHeader';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Modal } from '@/components/ui/Modal';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import { DEMO_VERIFICATION_QUEUE } from '@/data/demoData';
import { adminApi } from '@/services/api/adminApi';
import type { ApiErrorPayload, VerificationRequestRecord } from '@/types';
import { formatDate } from '@/utils/format';

export function AdminVerificationPage() {
  const { sessionMode } = useAuth();
  const { showToast } = useToast();

  const [queue, setQueue] = useState<VerificationRequestRecord[]>(() =>
    sessionMode === 'demo_preview' ? DEMO_VERIFICATION_QUEUE : []
  );
  const [approveTarget, setApproveTarget] = useState<VerificationRequestRecord | null>(null);
  const [rejectTarget, setRejectTarget] = useState<VerificationRequestRecord | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [isBusy, setIsBusy] = useState(false);

  useEffect(() => {
    if (sessionMode === 'demo_preview') return;
    let active = true;
    adminApi
      .getVerificationQueue('pending')
      .then((res) => {
        if (active) setQueue(res.requests);
      })
      .catch(() => {
        if (active) setQueue([]);
      });
    return () => {
      active = false;
    };
  }, [sessionMode]);

  const handleOpenDocument = async (requestId: string, filename: string) => {
    try {
      const blob = await adminApi.fetchVerificationDocumentBlob(requestId, filename);
      const url = URL.createObjectURL(blob);
      window.open(url, '_blank', 'noopener,noreferrer');
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (err) {
      const apiErr = err as ApiErrorPayload;
      showToast({
        title: 'Cannot open document',
        description: apiErr.message,
        variant: 'error',
      });
    }
  };

  const processDecision = async (
    item: VerificationRequestRecord,
    decision: 'verified' | 'rejected',
    notes?: string
  ) => {
    setIsBusy(true);
    try {
      if (sessionMode === 'demo_preview') {
        setQueue((prev) => prev.filter((q) => q.id !== item.id));
        showToast({
          title: `Provider ${decision} (UI Preview)`,
          description: `${item.providerName} processed in preview mode.`,
          variant: 'info',
        });
        setApproveTarget(null);
        setRejectTarget(null);
        setRejectReason('');
        return;
      }
      await adminApi.reviewVerification(item.id, decision, notes);
      setQueue((prev) => prev.filter((q) => q.id !== item.id));
      showToast({ title: `Provider ${decision}`, variant: 'success' });
      setApproveTarget(null);
      setRejectTarget(null);
      setRejectReason('');
    } catch (err) {
      const apiErr = err as ApiErrorPayload;
      showToast({ title: 'Verification failed', description: apiErr.message, variant: 'error' });
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Provider Verification Queue"
        subtitle="Audit CNIC records, trade certificates, and police clearances before granting Verified status."
        breadcrumbs={[{ label: 'Admin', to: '/admin' }, { label: 'Provider Verification' }]}
      />

      {queue.length === 0 ? (
        <EmptyState
          icon={<BadgeCheck className="h-7 w-7" />}
          title="Verification queue cleared"
          description="All submitted provider applications have been reviewed."
        />
      ) : (
        <div className="space-y-4">
          {queue.map((req) => (
            <Card key={req.id} className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#EAE5DA] pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-display text-lg font-bold text-[#141C19]">
                      {req.providerName}
                    </h3>
                    <Badge variant="warning">Pending Review</Badge>
                  </div>
                  <p className="text-xs text-[#5C6963]">
                    {req.primaryCategory} · {req.city} · {req.experienceYears} years experience ·
                    Submitted {formatDate(req.submittedAt)}
                  </p>
                </div>
                <span className="font-mono text-xs font-bold text-[#141C19] bg-[#F7F4EC] px-3 py-1.5 rounded-xl border border-[#E2DDD1]">
                  CNIC: {req.cnicMasked}
                </span>
              </div>

              <div className="flex flex-wrap gap-2">
                {req.documents.map((doc, idx) => (
                  <span
                    key={`${doc}-${idx}`}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#ECF4D6] px-3 py-1.5 text-xs font-semibold text-[#0C2E24]"
                  >
                    <FileCheck className="h-3.5 w-3.5 text-[#0D7A57]" />
                    {doc}
                  </span>
                ))}
                {req.documentFiles?.map((file) => (
                  <button
                    key={file.filename}
                    type="button"
                    onClick={() => void handleOpenDocument(req.id, file.filename)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#0D7A57]/30 bg-white px-3 py-1.5 text-xs font-bold text-[#0C2E24] hover:bg-[#ECF4D6] cursor-pointer"
                  >
                    <ExternalLink className="h-3.5 w-3.5 text-[#0D7A57]" />
                    Inspect {file.label || file.originalName || file.filename}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <span className="text-xs text-[#5C6963]">
                  Contact: {req.phone} · {req.email}
                </span>
                <div className="flex items-center gap-2.5">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setRejectTarget(req)}
                    leftIcon={<XCircle className="h-4 w-4 text-red-600" />}
                    className="border-red-200 text-red-700 hover:bg-red-50"
                  >
                    Reject
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => setApproveTarget(req)}
                    leftIcon={<BadgeCheck className="h-4 w-4" />}
                  >
                    Approve Verification
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(approveTarget)}
        onClose={() => setApproveTarget(null)}
        onConfirm={() =>
          approveTarget && void processDecision(approveTarget, 'verified', 'Documents verified')
        }
        isLoading={isBusy}
        title={`Approve ${approveTarget?.providerName}?`}
        description="Confirm that CNIC and trade credential checks are complete. This unlocks Verified badge status immediately."
        confirmLabel="Approve Provider"
      />

      <Modal
        isOpen={Boolean(rejectTarget)}
        onClose={() => setRejectTarget(null)}
        title={`Reject ${rejectTarget?.providerName || ''}`}
        subtitle="Specify missing or invalid documents."
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setRejectTarget(null)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              size="sm"
              isLoading={isBusy}
              onClick={() =>
                rejectTarget &&
                void processDecision(
                  rejectTarget,
                  'rejected',
                  rejectReason.trim() || 'Incomplete documentation'
                )
              }
              leftIcon={<ShieldAlert className="h-4 w-4" />}
            >
              Confirm Rejection
            </Button>
          </>
        }
      >
        <textarea
          rows={3}
          value={rejectReason}
          onChange={(e) => setRejectReason(e.target.value)}
          placeholder="e.g. Unclear CNIC scan; please re-upload front and back."
          className="w-full rounded-xl border border-[#D9D3C4] p-3 text-sm focus:border-[#0D7A57] focus:outline-none"
        />
      </Modal>
    </div>
  );
}
