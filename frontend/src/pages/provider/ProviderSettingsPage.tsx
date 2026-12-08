import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { BadgeCheck, FileUp, Save } from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import { DEMO_PROVIDERS, PAKISTANI_CITIES } from '@/data/demoData';
import { providersApi } from '@/services/api/providersApi';
import type { ApiErrorPayload, VerificationStatus } from '@/types';

export function ProviderSettingsPage() {
  const { user, sessionMode, updateSessionUser } = useAuth();
  const { showToast } = useToast();
  const baseProfile = DEMO_PROVIDERS[0];

  const [fullName, setFullName] = useState(user?.fullName || baseProfile.fullName);
  const [headline, setHeadline] = useState(
    sessionMode === 'demo_preview' ? baseProfile.headline : ''
  );
  const [bio, setBio] = useState(sessionMode === 'demo_preview' ? baseProfile.bio : '');
  const [city, setCity] = useState(user?.city || baseProfile.city);
  const [experienceYears, setExperienceYears] = useState(
    sessionMode === 'demo_preview' ? String(baseProfile.experienceYears) : '1'
  );
  const [verificationStatus, setVerificationStatus] = useState<VerificationStatus>(
    user?.verificationStatus || (sessionMode === 'demo_preview' ? 'verified' : 'pending')
  );
  const [cnicMasked, setCnicMasked] = useState(
    sessionMode === 'demo_preview' ? baseProfile.cnicMasked || '' : 'Pending check'
  );
  const [uploadedDocNames, setUploadedDocNames] = useState<string[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingDocs, setIsUploadingDocs] = useState(false);

  useEffect(() => {
    if (sessionMode === 'demo_preview') return;

    let active = true;
    providersApi
      .getMyProfile()
      .then((res) => {
        if (!active) return;
        const p = res.provider;
        setFullName(p.fullName);
        setHeadline(p.headline);
        setBio(p.bio);
        setCity(p.city);
        setExperienceYears(String(p.experienceYears));
        setVerificationStatus(p.verificationStatus);
        setCnicMasked(p.cnicMasked || 'Submitted');
        if (res.verificationRequest?.documents) {
          setUploadedDocNames(res.verificationRequest.documents);
        }
      })
      .catch(() => {
        // Keep defaults
      });
    return () => {
      active = false;
    };
  }, [sessionMode, baseProfile]);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      if (sessionMode === 'demo_preview') {
        updateSessionUser({ fullName, city });
        showToast({
          title: 'Provider profile updated (UI Preview)',
          variant: 'info',
        });
        return;
      }
      const res = await providersApi.updateMyProviderProfile({
        fullName,
        headline,
        bio,
        city,
        experienceYears: Number(experienceYears),
      });
      updateSessionUser({ fullName: res.provider.fullName, city: res.provider.city });
      showToast({ title: 'Provider settings saved', variant: 'success' });
    } catch (err) {
      const apiErr = err as ApiErrorPayload;
      showToast({ title: 'Update failed', description: apiErr.message, variant: 'error' });
    } finally {
      setIsSaving(false);
    }
  };

  const handleDocumentUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    if (sessionMode === 'demo_preview') {
      showToast({
        title: 'Document upload disabled in preview',
        description: 'Sign in with a provider account to upload real verification files.',
        variant: 'info',
      });
      e.target.value = '';
      return;
    }

    const formData = new FormData();
    const labels: string[] = [];
    Array.from(files).forEach((file) => {
      formData.append('documents', file);
      labels.push(file.name);
    });
    formData.append('labels', JSON.stringify(labels));

    setIsUploadingDocs(true);
    try {
      const res = await providersApi.uploadVerificationDocuments(formData);
      setUploadedDocNames(res.request.documents);
      setVerificationStatus(res.request.status);
      showToast({
        title: 'Documents uploaded securely',
        description: 'Your verification dossier is queued for admin review.',
        variant: 'success',
      });
    } catch (err) {
      const apiErr = err as ApiErrorPayload;
      showToast({
        title: 'Upload failed',
        description: apiErr.message,
        variant: 'error',
      });
    } finally {
      setIsUploadingDocs(false);
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Provider Profile & Verification"
        subtitle="Maintain your public bio, service city, and CNIC verification credentials."
        breadcrumbs={[{ label: 'Provider', to: '/provider' }, { label: 'Profile Settings' }]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card padding="lg" className="lg:col-span-8">
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Display Name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
              <Input
                label="Professional Headline"
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Select
                label="Primary City"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                options={PAKISTANI_CITIES.map((c) => ({ label: c, value: c }))}
              />
              <Input
                label="Experience (Years)"
                type="number"
                value={experienceYears}
                onChange={(e) => setExperienceYears(e.target.value)}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#141C19]/80">
                Specialist Bio
              </label>
              <textarea
                rows={4}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="w-full rounded-xl border border-[#D9D3C4] p-3.5 text-sm focus:border-[#0D7A57] focus:outline-none"
              />
            </div>

            <Button type="submit" isLoading={isSaving} leftIcon={<Save className="h-4 w-4" />}>
              Save Profile Settings
            </Button>
          </form>
        </Card>

        <Card variant="mint" padding="lg" className="lg:col-span-4 space-y-4">
          <div className="flex items-center gap-2">
            <BadgeCheck className="h-5 w-5 text-[#0D7A57]" />
            <h2 className="font-display text-lg font-bold text-[#0C2E24]">
              Verification Dossier
            </h2>
          </div>
          <div className="space-y-2.5 rounded-xl bg-white p-4 border border-[#E2DDD1] text-xs">
            <div className="flex justify-between items-center">
              <span className="text-[#5C6963]">Status</span>
              <Badge
                variant={
                  verificationStatus === 'verified'
                    ? 'emerald'
                    : verificationStatus === 'rejected'
                      ? 'danger'
                      : 'warning'
                }
              >
                {verificationStatus}
              </Badge>
            </div>
            <div className="flex justify-between">
              <span className="text-[#5C6963]">CNIC Record</span>
              <span className="font-mono font-bold text-[#141C19]">{cnicMasked}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#5C6963]">Trade Cert</span>
              <span className="font-semibold text-[#0D7A57]">
                {verificationStatus === 'verified' ? 'Approved' : 'Under Review'}
              </span>
            </div>
          </div>

          {uploadedDocNames.length > 0 && (
            <div className="rounded-xl bg-white/80 p-3 border border-[#E2DDD1] space-y-1 text-xs">
              <p className="font-bold text-[#0C2E24]">Submitted Files:</p>
              {uploadedDocNames.map((doc, idx) => (
                <p key={`${doc}-${idx}`} className="truncate text-[#5C6963]">
                  • {doc}
                </p>
              ))}
            </div>
          )}

          <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-[#0D7A57]/50 bg-white px-4 py-3 text-xs font-bold text-[#0C2E24] hover:bg-[#F7F4EC] transition-colors">
            <FileUp className="h-4 w-4 text-[#0D7A57]" />
            <span>
              {isUploadingDocs ? 'Uploading documents...' : 'Upload CNIC / Trade Certificates'}
            </span>
            <input
              type="file"
              multiple
              accept=".jpg,.jpeg,.png,.pdf"
              disabled={isUploadingDocs}
              onChange={(e) => void handleDocumentUpload(e)}
              className="hidden"
            />
          </label>
          <p className="text-[11px] text-[#5C6963]">
            JPG, PNG, or PDF (max 5 MB each). Stored privately for admin review only.
          </p>
        </Card>
      </div>
    </div>
  );
}
