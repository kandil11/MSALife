'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  BellRing,
  BookOpen,
  Calendar,
  ChevronDown,
  GraduationCap,
  Home,
  LayoutGrid,
  Lightbulb,
  LogIn,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  PackageSearch,
  ShoppingBag,
  Sun,
  Trophy,
  Users,
  UtensilsCrossed,
  Vote,
  X,
} from 'lucide-react';
import { useTheme } from './ThemeProvider';
import { useAuth } from './AuthContext';
import { PageMotion } from './PageMotion';
import { GoogleMsaButton } from './GoogleMsaButton';
import { UserRole } from '@/lib/types';

export const OpenSignIn = React.createContext<() => void>(() => {});

const PRIMARY_LINKS = [
  { href: '/', label: 'Home', icon: Home },
  { href: '/clubs', label: 'Clubs', icon: Users },
  { href: '/events', label: 'Events', icon: Calendar },
  { href: '/food-court', label: 'Food Court', icon: UtensilsCrossed },
  { href: '/sports', label: 'Sports', icon: Trophy },
  { href: '/community/channels', label: 'Community', icon: MessageSquare },
];

const MORE_SERVICES = [
  {
    href: '/elearning',
    label: 'E-Learning Deadlines',
    desc: 'Auto-synced Moodle tasks & reminders',
    icon: BellRing,
  },
  {
    href: '/marketplace',
    label: 'Marketplace',
    desc: 'Buy & sell textbooks and gear',
    icon: ShoppingBag,
  },
  {
    href: '/lost-and-found',
    label: 'Lost & Found',
    desc: 'Report or claim campus items',
    icon: PackageSearch,
  },
  {
    href: '/polls',
    label: 'Campus Polls',
    desc: 'Vote on student union topics',
    icon: Vote,
  },
  {
    href: '/polls/suggestions',
    label: 'Suggestion Box',
    desc: 'Share ideas for MSA campus',
    icon: Lightbulb,
  },
  {
    href: '/guide',
    label: 'Campus Guide',
    desc: 'Handbook, hours & buildings',
    icon: BookOpen,
  },
];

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
      { href: '/elearning', label: 'E-Learning Deadlines', icon: BellRing },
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
    return (
      pathname === '/polls' ||
      (pathname.startsWith('/polls/') && !pathname.startsWith('/polls/suggestions'))
    );
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { theme, toggleTheme } = useTheme();
  const { user, login, register, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const moreRef = useRef<HTMLDivElement>(null);

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [studentId, setStudentId] = useState('');
  const [role, setRole] = useState<UserRole>('Student');
  const [authError, setAuthError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setMoreOpen(false);
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) {
        setMoreOpen(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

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

  const isMoreActive = MORE_SERVICES.some((item) => isNavActive(item.href, pathname));

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      {/* Top MSA Emerald-to-Gold Institutional Hairline */}
      <div className="h-1 w-full msa-accent-bar fixed top-0 inset-x-0 z-50" aria-hidden="true" />

      {/* Floating Glass Top Navigation Bar */}
      <div className="sticky top-3 z-40 px-3 sm:px-6 pt-3">
        <header className="max-w-7xl mx-auto rounded-2xl border border-border/80 msa-glass shadow-sm px-3.5 sm:px-5 h-16 flex items-center justify-between gap-3">
          {/* Brand Crest */}
          <Link href="/" className="flex items-center gap-2.5 shrink-0 group">
            <div className="w-9 h-9 rounded-xl bg-primary text-on-primary ring-1 ring-accent/50 flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform">
              <GraduationCap className="w-5 h-5 text-[#f3ce6b]" aria-hidden="true" />
            </div>
            <div className="leading-tight">
              <p className="font-display text-base font-bold tracking-tight">MSA Life</p>
              <p className="text-[10px] font-medium uppercase tracking-widest text-secondary">
                MSA University
              </p>
            </div>
          </Link>

          {/* Desktop Floating Pill Navigation */}
          <nav className="hidden xl:flex items-center gap-1" aria-label="Primary">
            {PRIMARY_LINKS.map((item) => {
              const Icon = item.icon;
              const active = isNavActive(item.href, pathname);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium transition-all ${
                    active
                      ? 'bg-primary text-on-primary shadow-sm'
                      : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                  {item.label}
                </Link>
              );
            })}

            {/* More Services Popover */}
            <div ref={moreRef} className="relative">
              <button
                type="button"
                onClick={() => setMoreOpen((v) => !v)}
                aria-expanded={moreOpen}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium transition-all ${
                  isMoreActive || moreOpen
                    ? 'bg-primary text-on-primary shadow-sm'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
                Services
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform ${moreOpen ? 'rotate-180' : ''}`}
                  aria-hidden="true"
                />
              </button>

              {moreOpen && (
                <div className="absolute right-0 mt-2.5 w-72 rounded-2xl border border-border bg-card shadow-xl p-2 space-y-1 z-50">
                  {MORE_SERVICES.map((item) => {
                    const Icon = item.icon;
                    const active = isNavActive(item.href, pathname);
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        className={`flex items-start gap-3 p-2.5 rounded-xl transition-colors ${
                          active
                            ? 'bg-primary/10 text-primary dark:bg-primary/20 dark:text-foreground'
                            : 'hover:bg-muted'
                        }`}
                      >
                        <div className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center text-primary shrink-0 mt-0.5">
                          <Icon className="w-4 h-4" aria-hidden="true" />
                        </div>
                        <div>
                          <p className="text-xs font-semibold">{item.label}</p>
                          <p className="text-[11px] text-muted-foreground">{item.desc}</p>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          </nav>

          {/* Right Utility Controls */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
              className="p-2 rounded-xl border border-border/80 bg-background/60 hover:bg-muted transition-colors"
            >
              {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </button>

            {user ? (
              <div className="flex items-center gap-2 pl-2 border-l border-border">
                <div className="text-right hidden sm:block">
                  <p className="text-xs font-semibold leading-tight" title={user.name}>
                    {user.name.trim().split(/\s+/)[0] || user.name}
                  </p>
                  <p className="text-[10px] text-secondary font-medium">{user.role}</p>
                </div>
                <button
                  type="button"
                  onClick={logout}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-border bg-background/60 text-xs font-medium hover:bg-muted transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">Sign out</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={openSignIn}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary text-on-primary text-xs font-semibold hover:opacity-95 transition-opacity shadow-sm"
              >
                <LogIn className="w-3.5 h-3.5 text-[#f3ce6b]" aria-hidden="true" />
                Sign in
              </button>
            )}

            {/* Mobile & Tablet Menu Drawer Button */}
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open campus menu"
              className="xl:hidden p-2 rounded-xl border border-border/80 bg-background/60 hover:bg-muted transition-colors"
            >
              <Menu className="w-4 h-4" />
            </button>
          </div>
        </header>
      </div>

      {/* Mobile / Tablet Slide-Over Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 xl:hidden flex justify-end">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <div className="relative w-72 max-w-[85vw] bg-card border-l border-border flex flex-col shadow-2xl">
            <div className="h-1 w-full msa-accent-bar" aria-hidden="true" />
            <div className="h-16 px-5 flex items-center justify-between border-b border-border">
              <span className="font-display font-bold text-base flex items-center gap-2">
                <GraduationCap className="w-5 h-5 text-primary" aria-hidden="true" />
                MSA Life
              </span>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close campus menu"
                className="p-2 rounded-xl hover:bg-muted"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-4 py-4 space-y-5" aria-label="Mobile Primary">
              {NAV_GROUPS.map((group) => (
                <div key={group.title} className="space-y-1">
                  <p className="px-3 text-[10px] font-semibold uppercase tracking-widest text-secondary">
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
                        className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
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

      {/* Main Content Canvas */}
      <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 sm:py-8 max-w-7xl w-full mx-auto">
        <OpenSignIn.Provider value={openSignIn}>
          <PageMotion>{children}</PageMotion>
        </OpenSignIn.Provider>
      </main>

      {/* Clean Editorial University Footer */}
      <footer className="border-t border-border/80 bg-card/60 mt-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-muted-foreground">
          <div className="flex items-center gap-2.5">
            <span className="w-6 h-6 rounded-md bg-primary text-[#f3ce6b] flex items-center justify-center">
              <GraduationCap className="w-3.5 h-3.5" aria-hidden="true" />
            </span>
            <span>
              <strong className="text-foreground font-semibold">MSA Life</strong> · October
              University for Modern Sciences &amp; Arts
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <Link href="/clubs" className="hover:text-foreground transition-colors">
              Clubs
            </Link>
            <Link href="/events" className="hover:text-foreground transition-colors">
              Events
            </Link>
            <Link href="/food-court" className="hover:text-foreground transition-colors">
              Food Court
            </Link>
            <Link href="/community/announcements" className="hover:text-foreground transition-colors">
              Announcements
            </Link>
            <Link href="/guide" className="hover:text-foreground transition-colors">
              Campus Guide
            </Link>
          </div>
        </div>
      </footer>

      {/* Auth Modal */}
      {authModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-sm">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="auth-modal-title"
            className="w-full max-w-md rounded-2xl border border-border bg-card overflow-hidden shadow-2xl"
          >
            <div className="h-1 w-full msa-accent-bar" aria-hidden="true" />
            <div className="p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 id="auth-modal-title" className="text-xl font-bold">
                  {authMode === 'login' ? 'Sign in to MSA Life' : 'Join MSA Life'}
                </h2>
                <button
                  type="button"
                  onClick={() => setAuthModalOpen(false)}
                  aria-label="Close modal"
                  className="p-1.5 rounded-xl hover:bg-muted"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <GoogleMsaButton
                onSuccess={() => {
                  setAuthModalOpen(false);
                  setAuthError(null);
                }}
                onError={(msg) => setAuthError(msg)}
              />

              <div className="relative flex items-center py-1">
                <div className="flex-grow border-t border-border" />
                <span className="mx-3 text-[11px] text-muted-foreground">or continue with email</span>
                <div className="flex-grow border-t border-border" />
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
                        className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-secondary"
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
                          className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-secondary"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium mb-1">Account Type</label>
                        <select
                          value={role}
                          onChange={(e) => setRole(e.target.value as UserRole)}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-secondary"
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
                    className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-secondary"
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
                    className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-secondary"
                  />
                </div>

                {authError && (
                  <p className="text-xs text-destructive bg-destructive/10 px-3 py-2 rounded-xl">
                    {authError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-2.5 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:opacity-95 disabled:opacity-60 transition-opacity"
                >
                  {submitting
                    ? 'Please wait...'
                    : authMode === 'login'
                      ? 'Sign in'
                      : 'Create account'}
                </button>
              </form>

              <div className="text-center text-xs text-muted-foreground pt-1">
                {authMode === 'login' ? (
                  <>
                    New to MSA Life?{' '}
                    <button
                      type="button"
                      onClick={() => {
                        setAuthMode('register');
                        setAuthError(null);
                      }}
                      className="text-secondary font-semibold hover:underline"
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
                      className="text-secondary font-semibold hover:underline"
                    >
                      Sign in
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
