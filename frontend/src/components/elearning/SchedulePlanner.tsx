'use client';

import React, { useState } from 'react';
import {
  CalendarDays,
  Clock,
  ImagePlus,
  Loader2,
  MapPin,
  Sparkles,
  Wand2,
  X,
} from 'lucide-react';
import { ElearningTask } from '@/lib/elearning';

interface PlanBlock {
  time: string;
  title: string;
  type: 'study' | 'deadline' | 'break' | 'campus-event';
  location: string;
  notes: string;
}

interface DayPlan {
  day: string;
  blocks: PlanBlock[];
}

interface StudyPlanResult {
  summary: string;
  dailyPlan: DayPlan[];
  tips: string[];
}

const TYPE_STYLES: Record<PlanBlock['type'], { label: string; className: string }> = {
  study: {
    label: 'Study Block',
    className: 'bg-primary/10 text-primary dark:bg-emerald-500/15 dark:text-emerald-300',
  },
  deadline: {
    label: 'Deadline',
    className: 'bg-destructive/15 text-destructive',
  },
  break: {
    label: 'Campus Break',
    className: 'bg-secondary/15 text-secondary',
  },
  'campus-event': {
    label: 'MSA Event',
    className: 'bg-amber-500/15 text-amber-800 dark:text-amber-300',
  },
};

export function SchedulePlanner({ tasks }: { tasks: ElearningTask[] }) {
  const [scheduleText, setScheduleText] = useState('');
  const [imageDataUrl, setImageDataUrl] = useState('');
  const [imageName, setImageName] = useState('');
  const [preferences, setPreferences] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [plan, setPlan] = useState<StudyPlanResult | null>(null);
  const [meta, setMeta] = useState<{
    events: number;
    clubs: number;
    outlets: number;
    tasks: number;
  } | null>(null);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      setError('Please choose a schedule image smaller than 4 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImageDataUrl(reader.result);
        setImageName(file.name);
        setError(null);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleTextFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setScheduleText(text.slice(0, 8000));
    setError(null);
    e.target.value = '';
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!scheduleText.trim() && !imageDataUrl) {
      setError('Upload a screenshot of your MSA timetable or paste your class schedule first.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/elearning/plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          scheduleText: scheduleText.trim(),
          scheduleImageDataUrl: imageDataUrl,
          preferences: preferences.trim(),
          tasks,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json?.message || 'Could not generate your weekly plan.');
        return;
      }
      setPlan(json.plan);
      setMeta(json.resourcesUsed || null);
    } catch {
      setError('Could not reach the schedule organizer right now. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="rounded-3xl border border-border bg-card p-6 sm:p-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-widest text-secondary inline-flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            MSA Smart Planner
          </p>
          <h2 className="text-2xl font-bold mt-0.5">Organize Tasks Around Your Class Schedule</h2>
          <p className="text-xs text-muted-foreground mt-1 max-w-2xl">
            Upload your MSA timetable screenshot or paste your lectures. Our AI builds a
            conflict-free weekly study plan using <strong>only</strong> your deadlines and live MSA
            Life campus spaces, food court outlets, and events.
          </p>
        </div>
      </div>

      <form onSubmit={handleGenerate} className="space-y-4">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Upload Schedule Image */}
          <div className="rounded-2xl border border-dashed border-border bg-background/60 p-5 flex flex-col justify-between gap-3">
            <div className="space-y-1">
              <p className="text-xs font-semibold">Option A · Upload Schedule Screenshot</p>
              <p className="text-[11px] text-muted-foreground">
                Upload a PNG, JPG, or WebP screenshot of your MSA timetable.
              </p>
            </div>

            {imageDataUrl ? (
              <div className="relative rounded-xl overflow-hidden border border-border bg-card">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={imageDataUrl}
                  alt="Uploaded MSA class schedule"
                  className="w-full max-h-44 object-contain bg-muted/40"
                />
                <div className="px-3 py-2 flex items-center justify-between text-xs border-t border-border">
                  <span className="truncate font-medium">{imageName}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setImageDataUrl('');
                      setImageName('');
                    }}
                    className="text-muted-foreground hover:text-destructive p-1"
                    aria-label="Remove schedule image"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ) : (
              <label className="cursor-pointer flex flex-col items-center justify-center py-7 rounded-xl border border-border/80 bg-card hover:border-secondary transition-colors text-center gap-2">
                <ImagePlus className="w-6 h-6 text-primary dark:text-secondary" aria-hidden="true" />
                <span className="text-xs font-medium">Choose Schedule Image</span>
                <span className="text-[11px] text-muted-foreground">PNG, JPG, WebP up to 4 MB</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleImageChange}
                  className="hidden"
                />
              </label>
            )}
          </div>

          {/* Paste or Upload Schedule Text */}
          <div className="rounded-2xl border border-border bg-background/60 p-5 flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <label htmlFor="schedule-text" className="text-xs font-semibold">
                Option B · Paste Schedule Text / CSV
              </label>
              <label className="cursor-pointer text-[11px] font-medium text-secondary hover:underline">
                Load .txt / .csv
                <input
                  type="file"
                  accept=".txt,.csv,.ics"
                  onChange={handleTextFile}
                  className="hidden"
                />
              </label>
            </div>
            <textarea
              id="schedule-text"
              rows={5}
              value={scheduleText}
              onChange={(e) => setScheduleText(e.target.value)}
              placeholder={
                'Sun: 9:00–11:00 CS425 Lecture (Bldg D), 1:00–3:00 Lab\nTue: 10:00–12:00 Distributed Systems, 2:00–4:00 SE401'
              }
              className="w-full flex-1 rounded-xl border border-border bg-card p-3 text-xs focus:outline-none focus:ring-2 focus:ring-secondary resize-none"
            />
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={preferences}
            onChange={(e) => setPreferences(e.target.value)}
            placeholder="Optional preference (e.g., Study at Main Library after 2 PM, coffee break before afternoon lab)"
            className="flex-1 px-3.5 py-2.5 rounded-xl border border-border bg-background text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-secondary"
          />
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-on-primary text-xs sm:text-sm font-semibold hover:opacity-95 disabled:opacity-60 shrink-0"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                Organizing your week...
              </>
            ) : (
              <>
                <Wand2 className="w-4 h-4 text-[#f3ce6b]" aria-hidden="true" />
                Organize My Week
              </>
            )}
          </button>
        </div>
      </form>

      {error && (
        <div className="rounded-2xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-xs text-destructive">
          {error}
        </div>
      )}

      {/* Generated Weekly Plan */}
      {plan && (
        <div className="space-y-5 pt-4 border-t border-border">
          <div className="rounded-2xl bg-primary/5 dark:bg-primary/15 border border-primary/20 p-4 space-y-1.5">
            <p className="text-xs font-semibold text-primary dark:text-[#f3ce6b]">
              Your Personalized MSA Weekly Plan
            </p>
            <p className="text-xs sm:text-sm leading-relaxed">{plan.summary}</p>
            {meta && (
              <p className="text-[11px] text-muted-foreground pt-1">
                Grounded in {meta.tasks} E-Learning tasks · {meta.events} live MSA events ·{' '}
                {meta.outlets} Food Court outlets · {meta.clubs} student clubs
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {plan.dailyPlan.map((day, idx) => (
              <div
                key={`${day.day}-${idx}`}
                className="rounded-2xl border border-border bg-background/60 p-5 space-y-3"
              >
                <div className="flex items-center gap-2 pb-2 border-b border-border/70">
                  <CalendarDays className="w-4 h-4 text-primary dark:text-secondary" aria-hidden="true" />
                  <h3 className="font-display text-base font-bold">{day.day}</h3>
                </div>

                <div className="space-y-2.5">
                  {(day.blocks || []).map((block, bIdx) => {
                    const style = TYPE_STYLES[block.type] || TYPE_STYLES.study;
                    return (
                      <div
                        key={`${block.time}-${bIdx}`}
                        className="rounded-xl border border-border/80 bg-card p-3.5 space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1 text-[11px] font-mono text-muted-foreground">
                            <Clock className="w-3 h-3" aria-hidden="true" />
                            {block.time}
                          </span>
                          <span
                            className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${style.className}`}
                          >
                            {style.label}
                          </span>
                        </div>
                        <p className="text-xs font-semibold">{block.title}</p>
                        {block.location && (
                          <p className="text-[11px] text-muted-foreground flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-secondary shrink-0" aria-hidden="true" />
                            {block.location}
                          </p>
                        )}
                        {block.notes && (
                          <p className="text-[11px] text-muted-foreground">{block.notes}</p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {Array.isArray(plan.tips) && plan.tips.length > 0 && (
            <div className="rounded-2xl border border-border bg-muted/40 p-4 space-y-1.5">
              <p className="text-xs font-semibold">Campus Study Tips</p>
              <ul className="list-disc pl-4 space-y-1 text-xs text-muted-foreground">
                {plan.tips.map((tip, i) => (
                  <li key={i}>{tip}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
