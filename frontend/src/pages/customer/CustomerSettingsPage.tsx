import { useState, type FormEvent } from 'react';
import { Save, Lock } from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import { PAKISTANI_CITIES } from '@/data/demoData';
import { usersApi } from '@/services/api/usersApi';
import type { ApiErrorPayload } from '@/types';

export function CustomerSettingsPage() {
  const { user, sessionMode, updateSessionUser } = useAuth();
  const { showToast } = useToast();

  const [fullName, setFullName] = useState(user?.fullName || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [city, setCity] = useState(user?.city || 'Lahore');
  const [area, setArea] = useState(user?.area || '');
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setIsSavingProfile(true);
    try {
      if (sessionMode === 'demo_preview') {
        updateSessionUser({ fullName, phone, city, area });
        showToast({
          title: 'Preview profile updated locally',
          description: 'Connect backend /users/profile to persist changes.',
          variant: 'info',
        });
        return;
      }
      const res = await usersApi.updateProfile({ fullName, phone, city, area });
      updateSessionUser(res.user);
      showToast({ title: 'Profile saved', variant: 'success' });
    } catch (err) {
      const apiErr = err as ApiErrorPayload;
      showToast({ title: 'Save failed', description: apiErr.message, variant: 'error' });
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handlePasswordChange = async (e: FormEvent) => {
    e.preventDefault();
    if (!currentPassword || newPassword.length < 8) {
      showToast({
        title: 'Invalid password input',
        description: 'Enter current password and a new password of at least 8 characters.',
        variant: 'error',
      });
      return;
    }
    setIsUpdatingPassword(true);
    try {
      await usersApi.changePassword({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      showToast({ title: 'Password updated', variant: 'success' });
    } catch (err) {
      const apiErr = err as ApiErrorPayload;
      showToast({
        title: 'Password change requires live backend',
        description: apiErr.message,
        variant: 'error',
      });
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Profile Settings"
        subtitle="Update your contact details, default service city, and account security."
        breadcrumbs={[{ label: 'Customer', to: '/customer' }, { label: 'Profile Settings' }]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card padding="lg" className="lg:col-span-7">
          <h2 className="font-display text-lg font-bold text-[#141C19]">Personal Information</h2>
          <form onSubmit={handleSaveProfile} className="mt-4 space-y-4">
            <Input
              label="Full Name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input label="Email" value={user?.email || ''} disabled hint="Managed by account auth" />
              <Input
                label="Phone Number"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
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
                label="Default Area / Sector"
                value={area}
                onChange={(e) => setArea(e.target.value)}
                placeholder="e.g. DHA Phase 5"
              />
            </div>
            <Button type="submit" isLoading={isSavingProfile} leftIcon={<Save className="h-4 w-4" />}>
              Save Profile Changes
            </Button>
          </form>
        </Card>

        <Card padding="lg" className="lg:col-span-5">
          <h2 className="font-display text-lg font-bold text-[#141C19]">Security & Password</h2>
          <form onSubmit={handlePasswordChange} className="mt-4 space-y-4">
            <Input
              label="Current Password"
              type="password"
              enablePasswordToggle
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              leftIcon={<Lock className="h-4 w-4" />}
            />
            <Input
              label="New Password"
              type="password"
              enablePasswordToggle
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              leftIcon={<Lock className="h-4 w-4" />}
              hint="Minimum 8 characters"
            />
            <Button type="submit" variant="secondary" isLoading={isUpdatingPassword}>
              Update Password
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
}
