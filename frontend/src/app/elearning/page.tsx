'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Bell,
  BellOff,
  BookMarked,
  CalendarClock,
  CheckCircle2,
  Circle,
  ExternalLink,
  Link2,
  RefreshCw,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { useAuth } from '@/components/AuthContext';
import { SchedulePlanner } from '@/components/elearning/SchedulePlanner';
import {
  ElearningState,
  createSampleMsaDeadlines,
  formatRelativeDue,
  loadElearningState,
  saveElearningState,
  triggerDueReminders,
} from '@/lib/elearning';

export default function ElearningDeadlinesPage() {
  const { user } = useAuth();
  const userKey = user?.id || user?.email || 'guest';

  const [state, setState] = useState<ElearningState>(() => loadElearningState(userKey));
  const [urlInput, setUrlInput] = useState('');
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [showCompleted, setShowCompleted] = useState(false);

  const syncFromUrl = useCallback(
    async (targetUrl: string, silent = false) => {
      if (!targetUrl.trim()) return;
      if (!silent) {
        setSyncing(true);
        setError(null);
        setNotice(null);
      }
      try {
        const res = await fetch('/api/elearning/sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url: targetUrl.trim() }),
        });
        const json = await res.json();
        if (!res.ok) {
          if (!silent) setError(json?.message || 'Could not sync calendar.');
          return;
        }
        setState((prev) => {
          const next: ElearningState = {
            ...prev,
            calendarUrl: targetUrl.trim(),
            tasks: json.tasks || [],
            lastSyncedAt: json.syncedAt || new Date().toISOString(),
            mode: 'live',
          };
          saveElearningState(next, userKey);
          triggerDueReminders(next, userKey);
          return next;
        });
        if (!silent) {
          setNotice(
            `Connected! Synced ${json.count} E-Learning tasks. New assignments will now refresh automatically.`,
          );
        }
      } catch {
        if (!silent) setError('Network error while syncing with MSA E-Learning.');
      } finally {
        if (!silent) setSyncing(false);
      }
    },
    [userKey],
  );

  // Load saved state when user changes & auto-sync live URL every 5 minutes
  useEffect(() => {
    const loaded = loadElearningState(userKey);
    setState(loaded);
    setUrlInput(loaded.calendarUrl || '');

    if (loaded.mode === 'live' && loaded.calendarUrl) {
      void syncFromUrl(loaded.calendarUrl, true);
      const timer = setInterval(() => {
        void syncFromUrl(loaded.calendarUrl, true);
      }, 5 * 60 * 1000);
      return () => clearInterval(timer);
    }
  }, [userKey, syncFromUrl]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSyncing(true);
    setError(null);
    setNotice(null);
    try {
      const icsText = await file.text();
      const res = await fetch('/api/elearning/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ icsText }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json?.message || 'Invalid .ics file.');
        return;
      }
      const next: ElearningState = {
        ...state,
        tasks: json.tasks || [],
        lastSyncedAt: json.syncedAt || new Date().toISOString(),
        mode: 'file',
      };
      setState(next);
      saveElearningState(next, userKey);
      triggerDueReminders(next, userKey);
      setNotice(`Imported ${json.count} deadlines from ${file.name}.`);
    } catch {
      setError('Could not read the uploaded calendar file.');
    } finally {
      setSyncing(false);
      e.target.value = '';
    }
  };

  const handleLoadSample = () => {
    const sampleTasks = createSampleMsaDeadlines();
    const next: ElearningState = {
      ...state,
      tasks: sampleTasks,
      lastSyncedAt: new Date().toISOString(),
      mode: 'sample',
    };
    setState(next);
    saveElearningState(next, userKey);
    setError(null);
    setNotice('Loaded sample MSA deadlines so you can preview reminders right away.');
  };

  const toggleTaskDone = (taskId: string) => {
    setState((prev) => {
      const exists = prev.completedIds.includes(taskId);
      const completedIds = exists
        ? prev.completedIds.filter((id) => id !== taskId)
        : [...prev.completedIds, taskId];
      const next = { ...prev, completedIds };
      saveElearningState(next, userKey);
      return next;
    });
  };

  const toggleReminders = async () => {
    if (!state.remindersEnabled) {
      if (typeof window !== 'undefined' && 'Notification' in window) {
        const permission = await Notification.requestPermission();
        if (permission !== 'granted') {
          setError('Browser notifications were blocked. Enable them in your browser site settings.');
          return;
        }
      }
      const next = { ...state, remindersEnabled: true };
      setState(next);
      saveElearningState(next, userKey);
      triggerDueReminders(next, userKey);
      setNotice('Deadline reminders enabled! You will be alerted when tasks are due within 24 hours.');
    } else {
      const next = { ...state, remindersEnabled: false };
      setState(next);
      saveElearningState(next, userKey);
    }
  };

  const handleDisconnect = () => {
    const empty: ElearningState = {
      calendarUrl: '',
      tasks: [],
      completedIds: [],
      notifiedIds: [],
      remindersEnabled: false,
      lastSyncedAt: null,
      mode: null,
    };
    setState(empty);
    setUrlInput('');
    saveElearningState(empty, userKey);
    setNotice('Disconnected E-Learning calendar.');
  };

  const activeTasks = state.tasks.filter((t) => !state.completedIds.includes(t.id));
  const completedTasks = state.tasks.filter((t) => state.completedIds.includes(t.id));
  const dueSoonCount = activeTasks.filter((t) => {
    const u = formatRelativeDue(t.dueAt).urgency;
    return u === 'overdue' || u === 'today' || u === 'soon';
  }).length;

  return (
    <div className="space-y-8">
      {/* Header */}
      <section className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-secondary mb-1">
            MSA E-Learning Sync
          </p>
          <h1 className="text-3xl font-bold tracking-tight">Tasks &amp; Deadlines</h1>
          <p className="text-sm text-muted-foreground mt-1 max-w-2xl">
            Connect your personal MSA Moodle calendar URL once — new assignments, quizzes, and lab
            deadlines sync automatically with timely reminders.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={toggleReminders}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors ${
              state.remindersEnabled
                ? 'bg-primary text-on-primary border-primary'
                : 'bg-card border-border hover:bg-muted'
            }`}
          >
            {state.remindersEnabled ? (
              <Bell className="w-3.5 h-3.5 text-[#f3ce6b]" aria-hidden="true" />
            ) : (
              <BellOff className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            {state.remindersEnabled ? 'Reminders On' : 'Enable Reminders'}
          </button>

          {state.mode === 'live' && state.calendarUrl && (
            <button
              type="button"
              disabled={syncing}
              onClick={() => void syncFromUrl(state.calendarUrl, false)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-border bg-card text-xs font-medium hover:bg-muted disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} aria-hidden="true" />
              Sync Now
            </button>
          )}
        </div>
      </section>

      {error && (
        <div className="rounded-2xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-xs text-destructive">
          {error}
        </div>
      )}
      {notice && (
        <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-800 dark:text-emerald-300">
          {notice}
        </div>
      )}

      {/* Bento Row: Connection Setup + Status */}
      <section data-gsap="bento" className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Connect Card (8 cols) */}
        <div className="lg:col-span-8 rounded-3xl border border-border bg-card p-6 space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold">One-Time MSA Moodle Connect</h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                No MSA password required. Paste your live calendar subscription link from{' '}
                <a
                  href="https://e-learning.msa.edu.eg/calendar/export.php"
                  target="_blank"
                  rel="noreferrer"
                  className="text-secondary font-medium hover:underline inline-flex items-center gap-1"
                >
                  e-learning.msa.edu.eg
                  <ExternalLink className="w-3 h-3" aria-hidden="true" />
                </a>
                .
              </p>
            </div>
            {state.mode && (
              <button
                type="button"
                onClick={handleDisconnect}
                className="text-xs text-muted-foreground hover:text-destructive inline-flex items-center gap-1"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                Disconnect
              </button>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void syncFromUrl(urlInput, false);
            }}
            className="flex flex-col sm:flex-row gap-2.5"
          >
            <div className="relative flex-1">
              <Link2
                className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="url"
                required
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="https://e-learning.msa.edu.eg/calendar/export_execute.php?userid=..."
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-border bg-background text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-secondary"
              />
            </div>
            <button
              type="submit"
              disabled={syncing}
              className="px-5 py-2.5 rounded-xl bg-primary text-on-primary text-xs font-semibold hover:opacity-95 disabled:opacity-60 shrink-0"
            >
              {syncing ? 'Syncing...' : 'Connect & Auto-Sync'}
            </button>
          </form>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-border/70 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border bg-background hover:bg-muted font-medium">
                <Upload className="w-3.5 h-3.5 text-primary dark:text-secondary" aria-hidden="true" />
                Upload .ics File
                <input
                  type="file"
                  accept=".ics,text/calendar"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>

              <button
                type="button"
                onClick={handleLoadSample}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border bg-background hover:bg-muted font-medium"
              >
                <Sparkles className="w-3.5 h-3.5 text-secondary" aria-hidden="true" />
                Preview Sample Deadlines
              </button>
            </div>

            {state.lastSyncedAt && (
              <span className="text-[11px] text-muted-foreground">
                {state.mode === 'live' ? 'Auto-sync active · ' : ''}
                Updated {new Date(state.lastSyncedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            )}
          </div>
        </div>

        {/* How-To Mini Card (4 cols) */}
        <div className="lg:col-span-4 rounded-3xl border border-border bg-card p-6 space-y-3">
          <div className="flex items-center gap-2">
            <BookMarked className="w-4 h-4 text-primary dark:text-secondary" aria-hidden="true" />
            <h2 className="text-base font-bold">How to Get Your Link</h2>
          </div>
          <ol className="space-y-2 text-xs text-muted-foreground list-decimal pl-4 leading-relaxed">
            <li>
              Sign in to <strong className="text-foreground">e-learning.msa.edu.eg</strong> and open{' '}
              <strong className="text-foreground">Calendar</strong>.
            </li>
            <li>
              Click <strong className="text-foreground">Import or export calendars → Export calendar</strong>.
            </li>
            <li>
              Choose <strong className="text-foreground">All events</strong> +{' '}
              <strong className="text-foreground">Recent and next 60 days</strong>, then click{' '}
              <strong className="text-foreground">Get calendar URL</strong>.
            </li>
            <li>Paste it once here — MSA Life handles every future deadline automatically.</li>
          </ol>
        </div>
      </section>

      {/* Summary Strip */}
      {state.tasks.length > 0 && (
        <section data-gsap="bento" className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-2xl border border-border bg-card p-5">
            <p className="text-xs text-muted-foreground">Pending Tasks</p>
            <p className="font-display text-3xl font-bold mt-1 tabular-nums">{activeTasks.length}</p>
          </div>
          <div className="rounded-2xl border border-border bg-card p-5">
            <p className="text-xs text-muted-foreground">Due Within 3 Days</p>
            <p className="font-display text-3xl font-bold mt-1 text-secondary tabular-nums">
              {dueSoonCount}
            </p>
          </div>
          <div className="rounded-2xl border border-border bg-card p-5">
            <p className="text-xs text-muted-foreground">Completed</p>
            <p className="font-display text-3xl font-bold mt-1 text-emerald-700 dark:text-emerald-400 tabular-nums">
              {completedTasks.length}
            </p>
          </div>
        </section>
      )}

      {/* AI Schedule & Task Organizer (OpenRouter Llama) */}
      <SchedulePlanner tasks={activeTasks} />

      {/* Deadlines List */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold">Upcoming Deadlines</h2>
          {completedTasks.length > 0 && (
            <button
              type="button"
              onClick={() => setShowCompleted((v) => !v)}
              className="text-xs font-medium text-secondary hover:underline"
            >
              {showCompleted ? 'Hide completed' : `Show completed (${completedTasks.length})`}
            </button>
          )}
        </div>

        {activeTasks.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-border bg-card/60 p-10 text-center space-y-2">
            <CalendarClock className="w-8 h-8 text-muted-foreground mx-auto" aria-hidden="true" />
            <p className="text-sm font-semibold">No deadlines synced yet</p>
            <p className="text-xs text-muted-foreground max-w-md mx-auto">
              Paste your MSA E-Learning calendar URL above for automatic syncing, or click{' '}
              <strong>Preview Sample Deadlines</strong> to see how reminders work.
            </p>
          </div>
        ) : (
          <div data-gsap="bento" className="space-y-3">
            {activeTasks.map((task) => {
              const { label, urgency } = formatRelativeDue(task.dueAt);
              const badgeStyle =
                urgency === 'overdue'
                  ? 'bg-destructive/15 text-destructive'
                  : urgency === 'today'
                    ? 'bg-amber-500/15 text-amber-800 dark:text-amber-300'
                    : urgency === 'soon'
                      ? 'bg-secondary/15 text-secondary'
                      : 'bg-primary/10 text-primary dark:text-emerald-300';

              return (
                <article
                  key={task.id}
                  className="bento-card rounded-2xl border border-border bg-card p-5 flex items-start gap-4"
                >
                  <button
                    type="button"
                    onClick={() => toggleTaskDone(task.id)}
                    aria-label={`Mark ${task.title} as done`}
                    className="mt-0.5 text-muted-foreground hover:text-primary transition-colors shrink-0"
                  >
                    <Circle className="w-5 h-5" />
                  </button>
                  <div className="flex-1 min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-secondary">{task.course}</span>
                      <span className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${badgeStyle}`}>
                        {label}
                      </span>
                    </div>
                    <h3 className="text-sm font-semibold">{task.title}</h3>
                    {task.description && (
                      <p className="text-xs text-muted-foreground line-clamp-2">{task.description}</p>
                    )}
                    <p className="text-[11px] text-muted-foreground">
                      Due{' '}
                      {new Date(task.dueAt).toLocaleString('en-US', {
                        weekday: 'short',
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {showCompleted && completedTasks.length > 0 && (
          <div className="space-y-2 pt-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Completed
            </p>
            {completedTasks.map((task) => (
              <div
                key={task.id}
                className="rounded-2xl border border-border/70 bg-muted/40 p-4 flex items-center gap-3 opacity-75"
              >
                <button
                  type="button"
                  onClick={() => toggleTaskDone(task.id)}
                  aria-label={`Mark ${task.title} as not done`}
                  className="text-emerald-600 shrink-0"
                >
                  <CheckCircle2 className="w-5 h-5" />
                </button>
                <div className="min-w-0">
                  <p className="text-sm font-medium line-through truncate">{task.title}</p>
                  <p className="text-[11px] text-muted-foreground">{task.course}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
