import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Lock, Mail, ArrowRight, Eye, Shield, Briefcase, User as UserIcon } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import type { ApiErrorPayload, UserRole } from '@/types';
import { getDashboardPathForRole } from '@/utils/roleRouting';
import { AuthFrame } from './AuthFrame';

export function LoginPage() {
  const { login, enterDemoPreview } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const redirectFrom = (location.state as { from?: string } | null)?.from;

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!identifier.trim()) errs.identifier = 'Enter your registered email or phone number.';
    if (!password) errs.password = 'Enter your password.';

    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      return;
    }

    setFieldErrors({});
    setFormError(null);
    setIsLoading(true);

    try {
      const user = await login({ identifier: identifier.trim(), password });
      showToast({
        title: `Welcome back, ${user.fullName}`,
        variant: 'success',
      });
      navigate(redirectFrom || getDashboardPathForRole(user.role), { replace: true });
    } catch (err) {
      const apiErr = err as ApiErrorPayload;
      setFormError(
        apiErr.message || 'Authentication failed. Check your credentials or backend connection.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handlePreviewRole = (role: UserRole) => {
    const previewUser = enterDemoPreview(role);
    showToast({
      title: `UI Preview: ${role.toUpperCase()} Workspace`,
      description: 'Exploring workspace in interactive sample preview mode.',
      variant: 'info',
    });
    navigate(getDashboardPathForRole(previewUser.role), { replace: true });
  };

  return (
    <AuthFrame
      title="Welcome Back"
      subtitle="Sign in with your Sahulat account to continue."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {formError && (
          <div
            role="alert"
            className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-xs font-medium text-[#991B1B]"
          >
            {formError}
          </div>
        )}

        <Input
          label="Email or Phone Number"
          value={identifier}
          onChange={(e) => setIdentifier(e.target.value)}
          placeholder="ayesha@example.com or +92 300 1234567"
          leftIcon={<Mail className="h-4 w-4" />}
          error={fieldErrors.identifier}
          autoComplete="username"
        />

        <Input
          label="Password"
          type="password"
          enablePasswordToggle
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Enter your password"
          leftIcon={<Lock className="h-4 w-4" />}
          error={fieldErrors.password}
          autoComplete="current-password"
        />

        <div className="flex items-center justify-between text-xs">
          <span className="text-[#5C6963]">Protected by JWT authorization</span>
          <Link to="/forgot-password" className="font-bold text-[#0C2E24] hover:underline">
            Forgot password?
          </Link>
        </div>

        <Button
          type="submit"
          fullWidth
          size="lg"
          isLoading={isLoading}
          rightIcon={<ArrowRight className="h-4 w-4" />}
        >
          Sign In
        </Button>
      </form>

      <div className="mt-7 rounded-2xl border border-[#C7DE8A] bg-[#ECF4D6]/65 p-4 space-y-3">
        <div className="flex items-center gap-2">
          <Eye className="h-4 w-4 text-[#0C2E24]" />
          <p className="text-xs font-bold text-[#141C19]">
            Interactive Role Preview (Sample Mode)
          </p>
        </div>
        <p className="text-[11px] text-[#5C6963] leading-relaxed">
          Explore any Sahulat workspace with sample data before signing in:
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => handlePreviewRole('customer')}
            leftIcon={<UserIcon className="h-3.5 w-3.5 text-[#0D7A57]" />}
          >
            Customer
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => handlePreviewRole('provider')}
            leftIcon={<Briefcase className="h-3.5 w-3.5 text-[#0C2E24]" />}
          >
            Provider
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => handlePreviewRole('admin')}
            leftIcon={<Shield className="h-3.5 w-3.5 text-[#141C19]" />}
          >
            Admin
          </Button>
        </div>
      </div>

      <p className="mt-6 text-center text-sm text-[#5C6963]">
        New to Sahulat?{' '}
        <Link to="/register" className="font-bold text-[#0C2E24] hover:underline">
          Create an account
        </Link>
      </p>
    </AuthFrame>
  );
}
