'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, Trash2, X } from 'lucide-react';
import { API_GATEWAY_URL, POLL_CATEGORIES } from '@/lib/api';
import { useAuth } from '../AuthContext';

interface EventOption {
  eventId: string;
  title: string;
  clubName: string;
  startTime: string;
}

const inputClass =
  'w-full px-3 py-2 rounded-lg border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-secondary';

function defaultDeadline() {
  const d = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  d.setMinutes(0, 0, 0);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:00`;
}

/** Only visible to Student Union staff and club organisers. */
export function CreatePollClient() {
  const router = useRouter();
  const { user, token } = useAuth();
  const [open, setOpen] = useState(false);
  const [question, setQuestion] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<string>('Student Union');
  const [options, setOptions] = useState<string[]>(['', '']);
  const [closesAt, setClosesAt] = useState(defaultDeadline());
  const [eventId, setEventId] = useState('');
  const [events, setEvents] = useState<EventOption[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const canCreate = user && (user.role === 'Admin' || user.role === 'Vendor/Club Admin');

  useEffect(() => {
    if (!open) return;
    fetch(`${API_GATEWAY_URL}/api/polls/event-options`)
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => setEvents(json?.data?.events ?? []))
      .catch(() => setEvents([]));
  }, [open]);

  if (!canCreate) return null;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const cleaned = options.map((o) => o.trim()).filter(Boolean);
    if (cleaned.length < 2) {
      setError('Add at least two answer choices.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch(`${API_GATEWAY_URL}/api/polls`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          question,
          description: description || undefined,
          category,
          options: cleaned,
          closesAt: new Date(closesAt).toISOString(),
          eventId: eventId || undefined,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg = Array.isArray(json?.message) ? json.message[0] : json?.message;
        setError(msg || 'Could not create the poll. Please try again.');
        return;
      }
      setOpen(false);
      router.push(`/polls/${json.data._id}`);
    } catch {
      setError('We could not reach MSA Life right now. Please try again in a moment.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-primary text-on-primary text-xs font-medium hover:opacity-95"
      >
        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
        New poll
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-poll-title"
            className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-xl border border-border bg-card p-6 shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 id="create-poll-title" className="text-lg font-semibold">
                Start a campus poll
              </h2>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close"
                className="p-1.5 rounded-lg hover:bg-muted"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={submit} className="space-y-3">
              <div>
                <label className="block text-xs font-medium mb-1">Question</label>
                <input
                  required
                  minLength={5}
                  maxLength={200}
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder="e.g. Which day should the spring fair be held?"
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Details (optional)</label>
                <textarea
                  rows={2}
                  maxLength={1000}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">Topic</label>
                  <select value={category} onChange={(e) => setCategory(e.target.value)} className={inputClass}>
                    {POLL_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Closes</label>
                  <input
                    type="datetime-local"
                    required
                    value={closesAt}
                    onChange={(e) => setClosesAt(e.target.value)}
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">Is this feedback for an event? (optional)</label>
                <select value={eventId} onChange={(e) => setEventId(e.target.value)} className={inputClass}>
                  <option value="">Not linked to an event</option>
                  {events.map((ev) => (
                    <option key={ev.eventId} value={ev.eventId}>
                      {ev.title} — {ev.clubName}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-medium">Answer choices</label>
                {options.map((opt, i) => (
                  <div key={i} className="flex gap-2">
                    <input
                      required={i < 2}
                      maxLength={120}
                      value={opt}
                      onChange={(e) =>
                        setOptions((prev) => prev.map((o, idx) => (idx === i ? e.target.value : o)))
                      }
                      placeholder={`Choice ${i + 1}`}
                      className={inputClass}
                    />
                    {options.length > 2 && (
                      <button
                        type="button"
                        onClick={() => setOptions((prev) => prev.filter((_, idx) => idx !== i))}
                        aria-label={`Remove choice ${i + 1}`}
                        className="p-2 rounded-lg border border-border hover:bg-muted"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))}
                {options.length < 8 && (
                  <button
                    type="button"
                    onClick={() => setOptions((prev) => [...prev, ''])}
                    className="text-xs font-medium text-secondary hover:underline inline-flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" /> Add another choice
                  </button>
                )}
              </div>

              {error && (
                <p className="text-xs text-destructive bg-destructive/10 px-3 py-2 rounded-lg">{error}</p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 rounded-lg bg-primary text-on-primary text-sm font-medium hover:opacity-95 disabled:opacity-60"
              >
                {submitting ? 'Publishing…' : 'Publish poll'}
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
