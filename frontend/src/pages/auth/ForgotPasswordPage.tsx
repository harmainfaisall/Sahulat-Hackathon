import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Mail, ArrowLeft, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { authApi } from '@/services/api/authApi';
import type { ApiErrorPayload } from '@/types';
import { isValidEmail } from '@/utils/validation';
import { AuthFrame } from './AuthFrame';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sentMessage, setSentMessage] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!isValidEmail(email)) {
      setError('Enter a valid email address.');
      return;
    }
    setError(null);
    setIsLoading(true);
    try {
      const res = await authApi.forgotPassword({ email: email.trim() });
      setSentMessage(
        res.message || 'If an account matches that email, a reset link has been sent.'
      );
    } catch (err) {
      const apiErr = err as ApiErrorPayload;
      setError(apiErr.message || 'Unable to send reset email right now.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthFrame
      title="Forgot Password"
      subtitle="Enter your registered email to receive a secure password reset link."
    >
      {sentMessage ? (
        <div className="space-y-4 text-center py-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#ECF4D6] text-[#0C2E24]">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <p className="text-sm text-[#141C19] font-medium">{sentMessage}</p>
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-[#0C2E24] hover:underline"
          >
            <ArrowLeft className="h-4 w-4" />
            Return to Sign In
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800">
              {error}
            </div>
          )}
          <Input
            label="Email Address"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@example.com"
            leftIcon={<Mail className="h-4 w-4" />}
          />
          <Button type="submit" fullWidth size="lg" isLoading={isLoading}>
            Send Reset Link
          </Button>
          <div className="pt-2 text-center">
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#5C6963] hover:text-[#0C2E24]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Sign In
            </Link>
          </div>
        </form>
      )}
    </AuthFrame>
  );
}
