import { Coins, Shield, LogOut, Menu, X } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext';

export default function Navbar({ activeTab, onNavigate }) {
  const { user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = user
    ? [
        { id: 'explore', label: 'Explore Skills' },
        { id: 'sessions', label: 'Sessions' },
        { id: 'ledger', label: 'Credit Ledger' },
        { id: 'profile', label: 'Profile & Skills' },
        ...(user.role === 'coordinator'
          ? [{ id: 'coordinator', label: 'Coordinator Console' }]
          : []),
      ]
    : [
        { id: 'overview', label: 'Overview' },
        { id: 'explore', label: 'Browse Skills' },
        { id: 'auth', label: 'Sign In' },
      ];

  const availableCredits = user
    ? Math.max(0, (user.creditBalance || 0) - (user.reservedCredits || 0))
    : 0;

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
        <button
          type="button"
          onClick={() => onNavigate(user ? 'explore' : 'overview')}
          className="flex items-center gap-2.5 text-left"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-emerald-400">
            <Coins className="h-5 w-5" />
          </div>
          <div>
            <span className="block text-base font-bold tracking-tight text-slate-900">
              SkillLedger
            </span>
            <span className="block text-[11px] font-medium text-slate-500">
              Trust-First Skill Exchange
            </span>
          </div>
        </button>

        {/* Desktop Nav */}
        <nav aria-label="Primary navigation" className="hidden items-center gap-1 md:flex">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                  active
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* User Balance & Actions */}
        <div className="flex items-center gap-3">
          {user && (
            <div className="hidden items-center gap-2 sm:flex">
              <div className="flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800 tabular-nums">
                <Coins className="h-3.5 w-3.5 text-emerald-600" />
                <span>{availableCredits.toFixed(2)} avail</span>
                {user.reservedCredits > 0 && (
                  <span className="text-emerald-600/80">
                    ({user.reservedCredits.toFixed(2)} reserved)
                  </span>
                )}
              </div>
              {user.role === 'coordinator' && (
                <span className="inline-flex items-center gap-1 rounded-full bg-slate-900 px-2.5 py-1 text-xs font-medium text-white">
                  <Shield className="h-3 w-3 text-emerald-400" />
                  Coordinator
                </span>
              )}
              <button
                type="button"
                onClick={logout}
                title="Sign out"
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden lg:inline">Sign out</span>
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle menu"
            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 md:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Nav */}
      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-3 md:hidden">
          <div className="flex flex-col gap-1">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onNavigate(item.id);
                  setMobileOpen(false);
                }}
                className={`rounded-lg px-3 py-2 text-left text-sm font-medium ${
                  activeTab === item.id
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                {item.label}
              </button>
            ))}
            {user && (
              <div className="mt-2 flex items-center justify-between border-t border-slate-100 pt-2">
                <span className="text-xs font-semibold text-emerald-700 tabular-nums">
                  {availableCredits.toFixed(2)} credits available
                </span>
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    setMobileOpen(false);
                  }}
                  className="text-xs font-medium text-rose-600"
                >
                  Sign out
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
