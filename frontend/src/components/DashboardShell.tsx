'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  BookOpen,
  UtensilsCrossed,
  Calendar,
  GraduationCap,
  Home,
  Lightbulb,
  LogIn,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  PackageSearch,
  ShoppingBag,
  PanelLeftClose,
  PanelLeftOpen,
  Sun,
  Trophy,
  Users,
  Vote,
  X,
} from 'lucide-react';
import { useTheme } from './ThemeProvider';
import { useAuth } from './AuthContext';
import { PageMotion } from './PageMotion';
import { UserRole } from '@/lib/types';

export const OpenSignIn = React.createContext<() => void>(() => {});

const NAV_GROUPS = [
  {
    title: 'Overview',
    items: [{ href: '/', label: 'Home', icon: Home }],
  },
  {
    title: 'Campus Life',
    items: [
      { href: '/clubs', label: 'Student Clubs', icon: Users },
      { href: '/events', label: 'Campus Events', icon: Calendar },
      { href: '/sports', label: 'Campus Sports', icon: Trophy },
      { href: '/community/channels', label: 'Community', icon: MessageSquare },
    ],
  },
  {
    title: 'Campus Services',
    items: [
      { href: '/food-court', label: 'Food Court', icon: UtensilsCrossed },
      { href: '/marketplace', label: 'Marketplace', icon: ShoppingBag },
      { href: '/lost-and-found', label: 'Lost & Found', icon: PackageSearch },
    ],
  },
  {
    title: 'Student Voice & Info',
    items: [
      { href: '/polls', label: 'Campus Polls', icon: Vote },
      { href: '/polls/suggestions', label: 'Suggestion Box', icon: Lightbulb },
      { href: '/guide', label: 'Campus Guide', icon: BookOpen },
    ],
  },
];

function isNavActive(href: string, pathname: string): boolean {
  if (href === '/') return pathname === '/';
  if (href === '/community/channels') return pathname.startsWith('/community');
  if (href === '/polls') {
    return pathname === '/polls' || (pathname.startsWith('/polls/') && !pathname.startsWith('/polls/suggestions'));
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { theme, toggleTheme } = useTheme();
  const { user, login, register, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [studentId, setStudentId] = useState('');
  const [role, setRole] = useState<UserRole>('Student');
  const [authError, setAuthError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function openSignIn() {
    setAuthError(null);
    setAuthMode('login');
    setAuthModalOpen(true);
  }

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setSubmitting(true);
    const result =
      authMode === 'login'
        ? await login(email, password)
        : await register({ name, email, password, studentId, role });
    setSubmitting(false);
    if (result.ok) {
      setAuthModalOpen(false);
      setPassword('');
    } else {
      setAuthError(result.error || 'Could not sign in. Please try again.');
    }
  };

  return (
    <div className="min-h-screen flex bg-background text-foreground">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 border-r border-border bg-card transition-transform duration-200 ease-in-out z-40 ${
          sidebarOpen ? 'lg:translate-x-0' : 'lg:-translate-x-full'
        }`}
      >
        <div className="h-1 w-full msa-accent-bar shrink-0" aria-hidden="true" />
        <div className="h-16 px-6 flex items-center gap-3 border-b border-border">
          <div className="w-9 h-9 rounded-lg bg-primary text-on-primary ring-1 ring-accent/40 flex items-center justify-center">
            <GraduationCap className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-sm font-semibold tracking-tight">MSA Life</p>
            <p className="text-[11px] font-medium text-secondary">MSA University Hub</p>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5" aria-label="Primary">
          {NAV_GROUPS.map((group) => (
            <div key={group.title} className="space-y-1">
              <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/80">
                {group.title}
              </p>
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = isNavActive(item.href, pathname);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? 'page' : undefined}
                    className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                      active
                        ? 'bg-primary text-on-primary'
                        : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    {item.label}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="p-4 border-t border-border">
          <div className="rounded-lg bg-muted/70 p-3.5 text-xs space-y-1">
            <p className="font-medium text-foreground">MSA Student Union</p>
            <p className="text-muted-foreground">Building G · Ground Floor</p>
            <p className="text-muted-foreground">Sun – Thu · 9:00 AM – 4:00 PM</p>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <div className="relative w-64 max-w-[80vw] bg-card border-r border-border flex flex-col">
            <div className="h-16 px-4 flex items-center justify-between border-b border-border">
              <span className="font-semibold text-sm flex items-center gap-2">
                <GraduationCap className="w-5 h-5 text-primary" aria-hidden="true" />
                MSA Life
              </span>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation menu"
                className="p-2 rounded-lg hover:bg-muted"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5" aria-label="Mobile Primary">
              {NAV_GROUPS.map((group) => (
                <div key={group.title} className="space-y-1">
                  <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/80">
                    {group.title}
                  </p>
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const active = isNavActive(item.href, pathname);
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        aria-current={active ? 'page' : undefined}
                        onClick={() => setMobileOpen(false)}
                        className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                          active
                            ? 'bg-primary text-on-primary'
                            : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                        }`}
                      >
                        <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                        {item.label}
                      </Link>
                    );
                  })}
                </div>
              ))}
            </nav>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div
        className={`flex-1 flex flex-col min-w-0 transition-[padding] duration-200 ease-in-out ${
          sidebarOpen ? 'lg:pl-64' : 'lg:pl-0'
        }`}
      >
        <header className="sticky top-0 z-30 border-b border-border bg-card/90 backdrop-blur">
          <div className="h-1 w-full msa-accent-bar" aria-hidden="true" />
          <div className="h-16 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 rounded-lg border border-border hover:bg-muted transition-colors"
            >
              <Menu className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => setSidebarOpen((prev) => !prev)}
              aria-label={sidebarOpen ? 'Hide sidebar menu' : 'Show sidebar menu'}
              title={sidebarOpen ? 'Hide sidebar menu' : 'Show sidebar menu'}
              className="hidden lg:inline-flex items-center justify-center p-2 rounded-lg border border-border hover:bg-muted transition-colors"
            >
              {sidebarOpen ? (
                <PanelLeftClose className="w-4 h-4" />
              ) : (
                <PanelLeftOpen className="w-4 h-4" />
              )}
            </button>
            {!sidebarOpen && (
              <Link href="/" className="hidden lg:flex items-center gap-2 font-semibold text-sm">
                <span className="w-7 h-7 rounded-md bg-primary text-on-primary flex items-center justify-center">
                  <GraduationCap className="w-4 h-4" aria-hidden="true" />
                </span>
                MSA Life
              </Link>
            )}
            <span className="text-sm font-medium text-muted-foreground hidden sm:inline">
              October University for Modern Sciences &amp; Arts
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
              className="p-2 rounded-lg border border-border hover:bg-muted transition-colors"
            >
              {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </button>

            {user ? (
              <div className="flex items-center gap-2 pl-2 border-l border-border">
                <div className="text-right hidden sm:block">
                  <p className="text-xs font-medium leading-tight">{user.name}</p>
                  <p className="text-[11px] text-muted-foreground">{user.role}</p>
                </div>
                <button
                  type="button"
                  onClick={logout}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border text-xs font-medium hover:bg-muted transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                  Sign out
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={openSignIn}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-primary text-on-primary text-xs font-medium hover:opacity-95 transition-opacity"
              >
                <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
                Sign in
              </button>
            )}
          </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <OpenSignIn.Provider value={openSignIn}>
            <PageMotion>{children}</PageMotion>
          </OpenSignIn.Provider>
        </main>
      </div>

      {/* Auth Modal */}
      {authModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="auth-modal-title"
            className="w-full max-w-md rounded-xl border border-border bg-card p-6 shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 id="auth-modal-title" className="text-lg font-semibold">
                {authMode === 'login' ? 'Sign in to MSA Life' : 'Join MSA Life'}
              </h2>
              <button
                type="button"
                onClick={() => setAuthModalOpen(false)}
                aria-label="Close modal"
                className="p-1.5 rounded-lg hover:bg-muted"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAuthSubmit} className="space-y-3">
              {authMode === 'register' && (
                <>
                  <div>
                    <label className="block text-xs font-medium mb-1">Full Name</label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Ahmed Mohamed"
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-secondary"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium mb-1">Student ID</label>
                      <input
                        type="text"
                        required
                        value={studentId}
                        onChange={(e) => setStudentId(e.target.value)}
                        placeholder="22100123"
                        className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-secondary"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium mb-1">Account Type</label>
                      <select
                        value={role}
                        onChange={(e) => setRole(e.target.value as UserRole)}
                        className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-secondary"
                      >
                        <option value="Student">Student</option>
                        <option value="Vendor/Club Admin">Club / Vendor Organizer</option>
                        <option value="Admin">Campus Admin</option>
                      </select>
                    </div>
                  </div>
                </>
              )}

              <div>
                <label className="block text-xs font-medium mb-1">MSA Email</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="student@msa.edu.eg"
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-secondary"
                />
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">Password</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-secondary"
                />
              </div>

              {authError && (
                <p className="text-xs text-destructive bg-destructive/10 px-3 py-2 rounded-lg">
                  {authError}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 rounded-lg bg-primary text-on-primary text-sm font-medium hover:opacity-95 disabled:opacity-60"
              >
                {submitting
                  ? 'Please wait...'
                  : authMode === 'login'
                    ? 'Sign in'
                    : 'Create account'}
              </button>
            </form>

            <div className="text-center text-xs text-muted-foreground">
              {authMode === 'login' ? (
                <>
                  New to MSA Life?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode('register');
                      setAuthError(null);
                    }}
                    className="text-secondary font-medium hover:underline"
                  >
                    Create an account
                  </button>
                </>
              ) : (
                <>
                  Already have an account?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode('login');
                      setAuthError(null);
                    }}
                    className="text-secondary font-medium hover:underline"
                  >
                    Sign in
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
