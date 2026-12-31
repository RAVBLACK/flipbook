import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { BookOpen, Cloud, HardDrive, LogOut, Plus, Sparkles } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { cn } from '../../lib/utils';

interface NavbarProps {
  onCreateNew?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ onCreateNew }) => {
  const { user, isCloudMode, signOut } = useAuthStore();
  const location = useLocation();
  const navigate = useNavigate();

  const navLink = (to: string, label: string) => {
    const active = location.pathname === to;
    return (
      <Link
        to={to}
        className={cn(
          'rounded-full px-3.5 py-1.5 text-sm transition-colors',
          active
            ? 'bg-[#221F1B]/8 text-[#221F1B] font-medium'
            : 'text-[#6C655D] hover:text-[#221F1B]'
        )}
      >
        {label}
      </Link>
    );
  };

  return (
    <header className="glass-panel sticky top-0 z-40 border-b border-[#E6DDD0]/80">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-6">
          <Link to="/" className="group flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#221F1B] text-[#FAF7F2] shadow-sm transition-transform group-hover:scale-105">
              <BookOpen className="h-4.5 w-4.5" strokeWidth={1.8} />
            </div>
            <div className="flex flex-col leading-none">
              <span className="font-serif text-[22px] font-semibold tracking-tight text-[#221F1B]">
                Flipora
              </span>
            </div>
          </Link>

          <nav className="hidden items-center gap-1 md:flex">
            {navLink('/themes', 'Themes')}
            {navLink('/dashboard', 'My Library')}
          </nav>
        </div>

        <div className="flex items-center gap-2.5">
          <div
            className={cn(
              'hidden items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium sm:flex',
              isCloudMode
                ? 'border-[#7A8B76]/30 bg-[#EDF2EC] text-[#4C5C49]'
                : 'border-[#C9A96E]/35 bg-[#FBF4E7] text-[#8B6A37]'
            )}
            title={
              isCloudMode
                ? 'Synced with Netlify Blobs — private links & passwords work across all devices'
                : 'Local dev mode (IndexedDB). Deploy to Netlify for automatic cross-device cloud sharing.'
            }
          >
            {isCloudMode ? <Cloud className="h-3 w-3" /> : <HardDrive className="h-3 w-3" />}
            <span>{isCloudMode ? 'Netlify Cloud' : 'Local Mode'}</span>
          </div>

          {onCreateNew ? (
            <button
              type="button"
              onClick={onCreateNew}
              className="flex items-center gap-1.5 rounded-full bg-[#221F1B] px-4 py-2 text-xs font-medium text-[#FAF7F2] shadow-sm transition hover:bg-[#3A342E]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>New Book</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => navigate('/dashboard?new=1')}
              className="flex items-center gap-1.5 rounded-full bg-[#221F1B] px-4 py-2 text-xs font-medium text-[#FAF7F2] shadow-sm transition hover:bg-[#3A342E]"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Create</span>
            </button>
          )}

          {user && !user.isLocal ? (
            <button
              type="button"
              onClick={signOut}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[#E6DDD0] bg-white/70 text-[#6C655D] transition hover:bg-white hover:text-[#221F1B]"
              title="Sign out"
            >
              <LogOut className="h-4 w-4" />
            </button>
          ) : (
            <Link
              to="/auth"
              className="rounded-full border border-[#E6DDD0] bg-white/70 px-3.5 py-1.5 text-xs font-medium text-[#221F1B] transition hover:bg-white"
            >
              {isCloudMode ? 'Sign in' : user?.username?.split(' ')[0] || 'Account'}
            </Link>
          )}
        </div>
      </div>
    </header>
  );
};
