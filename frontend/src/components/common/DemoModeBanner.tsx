import { Eye, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';

export function DemoModeBanner() {
  const { sessionMode, user } = useAuth();
  if (sessionMode !== 'demo_preview') return null;

  return (
    <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-[#C7DE8A] bg-[#ECF4D6]/70 px-4 py-3 text-xs text-[#141C19]">
      <div className="flex items-center gap-2.5">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#0C2E24] text-[#C7DE8A]">
          <Eye className="h-3.5 w-3.5" />
        </span>
        <div>
          <span className="font-bold">Sample Preview Mode:</span>{' '}
          <span className="text-[#4B5852]">
            Exploring <strong className="capitalize text-[#141C19]">{user?.role}</strong>{' '}
            workspace. Live bookings, wallet charges, and sockets activate when backend APIs connect.
          </span>
        </div>
      </div>
      <Link
        to="/login"
        className="inline-flex items-center gap-1.5 self-start sm:self-center rounded-full bg-[#0C2E24] px-3.5 py-1.5 font-semibold text-[#F7F4EC] hover:bg-[#0D7A57] transition-colors shrink-0"
      >
        <Sparkles className="h-3.5 w-3.5 text-[#C7DE8A]" />
        Switch Role
      </Link>
    </div>
  );
}
