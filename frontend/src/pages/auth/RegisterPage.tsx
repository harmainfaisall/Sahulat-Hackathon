import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  Briefcase,
  CreditCard,
  Lock,
  Mail,
  Phone,
  User as UserIcon,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import { getDashboardPathForRole } from '@/utils/roleRouting';
import { DEMO_CATEGORIES, PAKISTANI_CITIES } from '@/data/demoData';
import { servicesApi } from '@/services/api/servicesApi';
import type { ApiErrorPayload, ServiceCategory } from '@/types';
import { cn } from '@/utils/cn';
import {
  isValidCNIC,
  isValidEmail,
  isValidPakistaniPhone,
  validatePasswordStrength,
} from '@/utils/validation';
import { AuthFrame } from './AuthFrame';

export function RegisterPage() {
  const [searchParams] = useSearchParams();
  const initialRole = searchParams.get('role') === 'provider' ? 'provider' : 'customer';

  const { register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [role, setRole] = useState<'customer' | 'provider'>(initialRole);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('Lahore');
  const [area, setArea] = useState('');
  const [categories, setCategories] = useState<ServiceCategory[]>(DEMO_CATEGORIES);
  const [primaryCategory, setPrimaryCategory] = useState(DEMO_CATEGORIES[0].name);

  useEffect(() => {
    let active = true;
    servicesApi
      .getCategories()
      .then((res) => {
        if (!active || res.categories.length === 0) return;
        setCategories(res.categories);
        setPrimaryCategory((prev) =>
          res.categories.some((c) => c.name === prev) ? prev : res.categories[0].name
        );
      })
      .catch(() => {
        // Fallback to default categories list
      });
    return () => {
      active = false;
    };
  }, []);
  const [experienceYears, setExperienceYears] = useState('3');
  const [cnic, setCnic] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const passwordStatus = validatePasswordStrength(password);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};

    if (fullName.trim().length < 3) nextErrors.fullName = 'Enter your full name.';
    if (!isValidEmail(email)) nextErrors.email = 'Enter a valid email address.';
    if (!isValidPakistaniPhone(phone)) {
      nextErrors.phone = 'Use a valid Pakistani mobile e.g. 0300-1234567 or +92 300 1234567.';
    }
    if (!passwordStatus.valid) nextErrors.password = passwordStatus.message;
    if (password !== confirmPassword) nextErrors.confirmPassword = 'Passwords do not match.';

    if (role === 'provider') {
      if (!isValidCNIC(cnic)) {
        nextErrors.cnic = 'Use 13-digit CNIC format: XXXXX-XXXXXXX-X.';
      }
      if (Number(experienceYears) < 0 || Number.isNaN(Number(experienceYears))) {
        nextErrors.experienceYears = 'Enter valid years of experience.';
      }
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setFormError(null);
    setIsLoading(true);

    try {
      const user = await register({
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        password,
        role,
        city,
        area: area.trim() || undefined,
        ...(role === 'provider'
          ? {
              primaryCategory,
              experienceYears: Number(experienceYears),
              cnic: cnic.trim(),
            }
          : {}),
      });

      showToast({
        title: 'Account created successfully',
        description:
          role === 'provider'
            ? 'Your provider profile is queued for admin CNIC verification.'
            : 'Welcome to Sahulat!',
        variant: 'success',
      });

      navigate(getDashboardPathForRole(user.role), { replace: true });
    } catch (err) {
      const apiErr = err as ApiErrorPayload;
      setFormError(
        apiErr.message || 'Registration could not be completed until backend /auth/register is active.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthFrame
      title={role === 'provider' ? 'Partner With Sahulat' : 'Create Your Account'}
      subtitle={
        role === 'provider'
          ? 'Register as a verified specialist to receive neighborhood bookings.'
          : 'Join thousands of Pakistani households booking trusted help.'
      }
    >
      {/* Role Selector Switch */}
      <div className="mb-5 grid grid-cols-2 gap-2 rounded-full border border-[#D9D3C4] bg-[#F7F4EC] p-1.5">
        <button
          type="button"
          onClick={() => setRole('customer')}
          className={cn(
            'flex items-center justify-center gap-2 rounded-full py-2.5 text-xs font-bold transition-colors cursor-pointer',
            role === 'customer'
              ? 'bg-[#0C2E24] text-[#C7DE8A] shadow-xs'
              : 'text-[#5C6963] hover:text-[#141C19]'
          )}
        >
          <UserIcon className="h-4 w-4" />
          Customer Account
        </button>
        <button
          type="button"
          onClick={() => setRole('provider')}
          className={cn(
            'flex items-center justify-center gap-2 rounded-full py-2.5 text-xs font-bold transition-colors cursor-pointer',
            role === 'provider'
              ? 'bg-[#0C2E24] text-[#C7DE8A] shadow-xs'
              : 'text-[#5C6963] hover:text-[#141C19]'
          )}
        >
          <Briefcase className="h-4 w-4" />
          Service Provider
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {formError && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800"
          >
            {formError}
          </div>
        )}

        <Input
          label="Full Name"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          placeholder="e.g. Usman Tariq"
          leftIcon={<UserIcon className="h-4 w-4" />}
          error={errors.fullName}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Email Address"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            leftIcon={<Mail className="h-4 w-4" />}
            error={errors.email}
          />
          <Input
            label="Mobile Number"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="0300-1234567"
            leftIcon={<Phone className="h-4 w-4" />}
            error={errors.phone}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Select
            label="City"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            options={PAKISTANI_CITIES.map((c) => ({ label: c, value: c }))}
          />
          <Input
            label="Neighborhood / Sector"
            value={area}
            onChange={(e) => setArea(e.target.value)}
            placeholder="e.g. DHA Phase 5"
          />
        </div>

        {role === 'provider' && (
          <div className="rounded-2xl border border-[#C7DE8A] bg-[#ECF4D6]/55 p-4 space-y-4">
            <p className="text-xs font-bold uppercase tracking-wider text-[#0C2E24]">
              Provider Credentials
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Select
                label="Primary Category"
                value={primaryCategory}
                onChange={(e) => setPrimaryCategory(e.target.value)}
                options={categories.map((c) => ({ label: c.name, value: c.name }))}
              />
              <Input
                label="Years Experience"
                type="number"
                min={0}
                max={50}
                value={experienceYears}
                onChange={(e) => setExperienceYears(e.target.value)}
                error={errors.experienceYears}
              />
            </div>
            <Input
              label="CNIC Number (For Admin Verification)"
              value={cnic}
              onChange={(e) => setCnic(e.target.value)}
              placeholder="35202-1234567-1"
              leftIcon={<CreditCard className="h-4 w-4" />}
              hint="Admin reviews masked CNIC records before granting Verified status."
              error={errors.cnic}
            />
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Password"
            type="password"
            enablePasswordToggle
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Min 8 characters"
            leftIcon={<Lock className="h-4 w-4" />}
            error={errors.password}
            hint={password ? passwordStatus.message : undefined}
          />
          <Input
            label="Confirm Password"
            type="password"
            enablePasswordToggle
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Re-enter password"
            leftIcon={<Lock className="h-4 w-4" />}
            error={errors.confirmPassword}
          />
        </div>

        <Button
          type="submit"
          fullWidth
          size="lg"
          isLoading={isLoading}
          rightIcon={<ArrowRight className="h-4 w-4" />}
        >
          {role === 'provider' ? 'Submit Provider Application' : 'Create Customer Account'}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-[#5C6963]">
        Already registered?{' '}
        <Link to="/login" className="font-bold text-[#0C2E24] hover:underline">
          Sign in instead
        </Link>
      </p>
    </AuthFrame>
  );
}
