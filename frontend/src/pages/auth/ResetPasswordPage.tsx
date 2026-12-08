import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Lock, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { authApi } from '@/services/api/authApi';
import { useToast } from '@/hooks/useToast';
import type { ApiErrorPayload } from '@/types';
import { validatePasswordStrength } from '@/utils/validation';
import { AuthFrame } from './AuthFrame';

export function ResetPasswordPage() {
  const { token: paramToken } = useParams<{ token?: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const token = paramToken || searchParams.get('token') || '';

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!token) {
      setError('Reset token is missing or expired. Request a new password reset email.');
      return;
    }
    const strength = validatePasswordStrength(password);
    if (!strength.valid) {
      setError(strength.message);
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setError(null);
    setIsLoading(true);
    try {
      await authApi.resetPassword({ token, password });
      setSuccess(true);
      showToast({ title: 'Password updated', variant: 'success' });
    } catch (err) {
      const apiErr = err as ApiErrorPayload;
      setError(apiErr.message || 'Unable to reset password.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthFrame
      title="Set New Password"
      subtitle="Choose a strong new password for your Sahulat account."
    >
      {success ? (
        <div className="space-y-4 text-center py-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#ECF4D6] text-[#0C2E24]">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <p className="text-sm font-semibold text-[#141C19]">
            Your password has been updated successfully.
          </p>
          <Button onClick={() => navigate('/login')}>Sign In Now</Button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800">
              {error}
            </div>
          )}
          <Input
            label="New Password"
            type="password"
            enablePasswordToggle
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Minimum 8 characters"
            leftIcon={<Lock className="h-4 w-4" />}
          />
          <Input
            label="Confirm New Password"
            type="password"
            enablePasswordToggle
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Repeat new password"
            leftIcon={<Lock className="h-4 w-4" />}
          />
          <Button type="submit" fullWidth size="lg" isLoading={isLoading}>
            Update Password
          </Button>
          <p className="text-center text-xs text-[#5C6963]">
            Need a fresh link?{' '}
            <Link to="/forgot-password" className="font-bold text-[#0C2E24] hover:underline">
              Request reset email
            </Link>
          </p>
        </form>
      )}
    </AuthFrame>
  );
}
