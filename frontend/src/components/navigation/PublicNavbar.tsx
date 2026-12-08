import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Menu, X, ArrowRight, LayoutDashboard, LogOut, Shield } from 'lucide-react';
import { BrandLogo } from '@/components/common/BrandLogo';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Dropdown } from '@/components/ui/Dropdown';
import { useAuth } from '@/hooks/useAuth';
import { cn } from '@/utils/cn';
import { getDashboardPathForRole } from '@/utils/roleRouting';

const NAV_LINKS = [
  { label: 'Home', to: '/' },
  { label: 'Services', to: '/services' },
  { label: 'How It Works', to: '/#how-it-works' },
  { label: 'Track Booking', to: '/track' },
  { label: 'About', to: '/about' },
  { label: 'Contact', to: '/contact' },
];

export function PublicNavbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  const dashboardPath = user ? getDashboardPathForRole(user.role) : '/login';

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#E2DDD1]/90 bg-[#F7F4EC]/92 backdrop-blur-md">
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <BrandLogo showTagline />

        <nav aria-label="Primary" className="hidden lg:flex items-center gap-6">
          {NAV_LINKS.map((item) =>
            item.to.includes('#') ? (
              <Link
                key={item.label}
                to={item.to}
                onClick={() => {
                  const id = item.to.split('#')[1];
                  if (id) {
                    setTimeout(() => {
                      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
                    }, 50);
                  }
                }}
                className="relative py-1 text-xs font-bold uppercase tracking-[0.12em] text-[#5C6963] hover:text-[#141C19] transition-colors after:absolute after:bottom-0 after:left-0 after:h-[1.5px] after:w-0 after:bg-[#0C2E24] hover:after:w-full after:transition-all"
              >
                {item.label}
              </Link>
            ) : (
              <NavLink
                key={item.label}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  cn(
                    'relative py-1 text-xs font-bold uppercase tracking-[0.12em] transition-colors after:absolute after:bottom-0 after:left-0 after:h-[1.5px] after:bg-[#0C2E24] after:transition-all',
                    isActive
                      ? 'text-[#0C2E24] after:w-full'
                      : 'text-[#5C6963] hover:text-[#141C19] after:w-0 hover:after:w-full'
                  )
                }
              >
                {item.label}
              </NavLink>
            )
          )}
        </nav>

        <div className="hidden lg:flex items-center gap-3">
          {isAuthenticated && user ? (
            <div className="flex items-center gap-2.5">
              <Button
                variant="lime"
                size="sm"
                onClick={() => navigate(dashboardPath)}
                leftIcon={<LayoutDashboard className="h-4 w-4" />}
              >
                Dashboard
              </Button>
              <Dropdown
                trigger={
                  <button
                    type="button"
                    className="flex items-center gap-2 rounded-full border border-[#D9D3C4] bg-[#FDFCF8] py-1 pl-1.5 pr-3.5 hover:border-[#0C2E24] transition-colors cursor-pointer"
                  >
                    <Avatar name={user.fullName} size="sm" />
                    <span className="text-xs font-bold text-[#141C19] max-w-28 truncate">
                      {user.fullName}
                    </span>
                  </button>
                }
                items={[
                  {
                    id: 'dash',
                    label: `${user.role.charAt(0).toUpperCase() + user.role.slice(1)} Workspace`,
                    icon: <Shield className="h-4 w-4 text-[#0D7A57]" />,
                    onClick: () => navigate(dashboardPath),
                  },
                  {
                    id: 'logout',
                    label: 'Sign out',
                    icon: <LogOut className="h-4 w-4" />,
                    danger: true,
                    onClick: () => void handleLogout(),
                  },
                ]}
              />
            </div>
          ) : (
            <>
              <Link
                to="/login"
                className="rounded-full px-4 py-2 text-xs font-bold uppercase tracking-[0.1em] text-[#141C19] hover:bg-[#EFEAE0] transition-colors"
              >
                Login
              </Link>
              <Button
                size="sm"
                variant="primary"
                onClick={() => navigate('/register')}
                rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
              >
                Create Account
              </Button>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="Toggle navigation menu"
          aria-expanded={mobileOpen}
          className="flex lg:hidden h-10 w-10 items-center justify-center rounded-full border border-[#D9D3C4] bg-[#FDFCF8] text-[#141C19] cursor-pointer"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="lg:hidden border-t border-[#E2DDD1] bg-[#FDFCF8] px-4 py-5 shadow-xl animate-fade-up">
          <nav className="flex flex-col gap-1">
            {NAV_LINKS.map((item) =>
              item.to.includes('#') ? (
                <Link
                  key={item.label}
                  to={item.to}
                  onClick={() => {
                    setMobileOpen(false);
                    const id = item.to.split('#')[1];
                    if (id) {
                      setTimeout(() => {
                        document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
                      }, 50);
                    }
                  }}
                  className="rounded-xl px-4 py-3 text-sm font-semibold text-[#141C19] hover:bg-[#EFEAE0]"
                >
                  {item.label}
                </Link>
              ) : (
                <NavLink
                  key={item.label}
                  to={item.to}
                  end={item.to === '/'}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    cn(
                      'rounded-xl px-4 py-3 text-sm font-semibold',
                      isActive
                        ? 'bg-[#0C2E24] text-[#C7DE8A]'
                        : 'text-[#141C19] hover:bg-[#EFEAE0]'
                    )
                  }
                >
                  {item.label}
                </NavLink>
              )
            )}
          </nav>

          <div className="mt-4 flex flex-col gap-2.5 border-t border-[#E2DDD1] pt-4">
            {isAuthenticated && user ? (
              <>
                <Button
                  fullWidth
                  variant="lime"
                  onClick={() => {
                    setMobileOpen(false);
                    navigate(dashboardPath);
                  }}
                  leftIcon={<LayoutDashboard className="h-4 w-4" />}
                >
                  Open {user.role} Dashboard
                </Button>
                <Button
                  fullWidth
                  variant="outline"
                  onClick={() => {
                    setMobileOpen(false);
                    void handleLogout();
                  }}
                >
                  Sign Out
                </Button>
              </>
            ) : (
              <>
                <Button
                  fullWidth
                  variant="outline"
                  onClick={() => {
                    setMobileOpen(false);
                    navigate('/login');
                  }}
                >
                  Login
                </Button>
                <Button
                  fullWidth
                  onClick={() => {
                    setMobileOpen(false);
                    navigate('/register');
                  }}
                  rightIcon={<ArrowRight className="h-4 w-4" />}
                >
                  Create Account
                </Button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
