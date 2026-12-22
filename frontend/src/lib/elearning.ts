export interface ElearningTask {
  id: string;
  title: string;
  course: string;
  description: string;
  dueAt: string;
}

export interface ElearningState {
  calendarUrl: string;
  tasks: ElearningTask[];
  completedIds: string[];
  notifiedIds: string[];
  remindersEnabled: boolean;
  lastSyncedAt: string | null;
  mode: 'live' | 'file' | 'sample' | null;
}

const STORAGE_PREFIX = 'msa-life-elearning:';

export function getStorageKey(userKey?: string | null): string {
  return `${STORAGE_PREFIX}${userKey || 'guest'}`;
}

export function isAttendanceTask(task: Pick<ElearningTask, 'title'>): boolean {
  const title = (task.title || '').trim();
  return (
    /\b(lecture[s]?|lec\.?|lab[s]?|tutorial[s]?|section[s]?)\s*[-–—:()]*\s*attendance\b/i.test(title) ||
    /\battendance\s*[-–—:()]*\s*(lecture[s]?|lec\.?|lab[s]?|tutorial[s]?|section[s]?)\b/i.test(title) ||
    /^attendance(\s*[-–—:(].*)?$/i.test(title)
  );
}

export function filterElearningTasks(tasks: ElearningTask[]): ElearningTask[] {
  return tasks.filter((task) => !isAttendanceTask(task));
}

export function loadElearningState(userKey?: string | null): ElearningState {
  const empty: ElearningState = {
    calendarUrl: '',
    tasks: [],
    completedIds: [],
    notifiedIds: [],
    remindersEnabled: false,
    lastSyncedAt: null,
    mode: null,
  };
  if (typeof window === 'undefined') return empty;
  try {
    const raw = window.localStorage.getItem(getStorageKey(userKey));
    if (!raw) return empty;
    const parsed = { ...empty, ...JSON.parse(raw) } as ElearningState;
    return {
      ...parsed,
      tasks: filterElearningTasks(Array.isArray(parsed.tasks) ? parsed.tasks : []),
    };
  } catch {
    return empty;
  }
}

export function saveElearningState(state: ElearningState, userKey?: string | null): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(getStorageKey(userKey), JSON.stringify(state));
}

export function createSampleMsaDeadlines(): ElearningTask[] {
  const now = Date.now();
  const hour = 3600 * 1000;
  const day = 24 * hour;
  return [
    {
      id: 'sample-cs425-defense',
      title: 'CS425 Service-Oriented System — Final Live Defense & Submission',
      course: 'CS425 · Service-Oriented Computing',
      description: 'Submit final documentation PDF, GitHub link, and live Vercel deployment URLs.',
      dueAt: new Date(now + 6 * hour).toISOString(),
    },
    {
      id: 'sample-cs412-quiz',
      title: 'Quiz 4 — Distributed Transactions & Eventual Consistency',
      course: 'CS412 · Distributed Systems',
      description: 'Online Moodle quiz (20 minutes, single attempt).',
      dueAt: new Date(now + 1.5 * day).toISOString(),
    },
    {
      id: 'sample-se401-lab',
      title: 'Lab 9 — Automated CI/CD Pipeline & Integration Tests',
      course: 'SE401 · Software Engineering',
      description: 'Upload test coverage report and GitHub Actions workflow screenshot.',
      dueAt: new Date(now + 3 * day).toISOString(),
    },
    {
      id: 'sample-ai404-project',
      title: 'Final Project Report — Applied Machine Learning',
      course: 'AI404 · Machine Learning',
      description: 'Submit Jupyter notebook, evaluation metrics, and 10-slide presentation.',
      dueAt: new Date(now + 6 * day).toISOString(),
    },
  ];
}

export function formatRelativeDue(dueAt: string): {
  label: string;
  urgency: 'overdue' | 'today' | 'soon' | 'upcoming';
} {
  const diffMs = new Date(dueAt).getTime() - Date.now();
  const diffHours = diffMs / (1000 * 60 * 60);

  if (diffMs < 0) {
    const agoH = Math.max(1, Math.round(Math.abs(diffHours)));
    return { label: agoH < 24 ? `Overdue by ${agoH}h` : `Overdue by ${Math.round(agoH / 24)}d`, urgency: 'overdue' };
  }
  if (diffHours < 24) {
    const hrs = Math.max(1, Math.round(diffHours));
    return { label: `Due in ${hrs}h`, urgency: 'today' };
  }
  if (diffHours < 72) {
    const days = Math.round(diffHours / 24);
    return { label: days === 1 ? 'Due tomorrow' : `Due in ${days} days`, urgency: 'soon' };
  }
  const days = Math.round(diffHours / 24);
  return { label: `Due in ${days} days`, urgency: 'upcoming' };
}

export function triggerDueReminders(state: ElearningState, userKey?: string | null): string[] {
  if (typeof window === 'undefined' || !state.remindersEnabled) return state.notifiedIds;
  if (!('Notification' in window) || Notification.permission !== 'granted') return state.notifiedIds;

  const now = Date.now();
  const next24h = now + 24 * 60 * 60 * 1000;
  const notified = new Set(state.notifiedIds);

  for (const task of state.tasks) {
    if (state.completedIds.includes(task.id) || notified.has(task.id)) continue;
    const dueMs = new Date(task.dueAt).getTime();
    if (dueMs > now && dueMs <= next24h) {
      const { label } = formatRelativeDue(task.dueAt);
      new Notification(`MSA E-Learning Reminder · ${label}`, {
        body: `${task.title} (${task.course})`,
      });
      notified.add(task.id);
    }
  }

  const updated = Array.from(notified);
  if (updated.length !== state.notifiedIds.length) {
    saveElearningState({ ...state, notifiedIds: updated }, userKey);
  }
  return updated;
}
