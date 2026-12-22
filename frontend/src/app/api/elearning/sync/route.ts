import { NextRequest, NextResponse } from 'next/server';

export interface ElearningTask {
  id: string;
  title: string;
  course: string;
  description: string;
  dueAt: string;
}

function unfoldIcs(raw: string): string[] {
  return raw
    .replace(/\r\n[ \t]/g, '')
    .replace(/\n[ \t]/g, '')
    .split(/\r?\n/);
}

function unescapeIcsText(val: string): string {
  return val
    .replace(/\\n/gi, '\n')
    .replace(/\\,/g, ',')
    .replace(/\\;/g, ';')
    .replace(/\\\\/g, '\\')
    .trim();
}

function parseIcsDate(raw: string): Date | null {
  const clean = raw.trim();
  // Format: YYYYMMDDTHHMMSSZ or YYYYMMDDTHHMMSS
  const dtMatch = clean.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})(Z)?$/);
  if (dtMatch) {
    const [, y, mo, d, h, mi, s, z] = dtMatch;
    const iso = `${y}-${mo}-${d}T${h}:${mi}:${s}${z ? 'Z' : ''}`;
    const parsed = new Date(iso);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }
  // All-day format: YYYYMMDD
  const dMatch = clean.match(/^(\d{4})(\d{2})(\d{2})$/);
  if (dMatch) {
    const [, y, mo, d] = dMatch;
    const parsed = new Date(`${y}-${mo}-${d}T23:59:00`);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }
  return null;
}

function parseIcsEvents(icsContent: string): ElearningTask[] {
  const lines = unfoldIcs(icsContent);
  const tasks: ElearningTask[] = [];

  let inEvent = false;
  let uid = '';
  let summary = '';
  let description = '';
  let category = '';
  let dtStart = '';
  let dtEnd = '';

  for (const line of lines) {
    if (line === 'BEGIN:VEVENT') {
      inEvent = true;
      uid = '';
      summary = '';
      description = '';
      category = '';
      dtStart = '';
      dtEnd = '';
      continue;
    }

    if (line === 'END:VEVENT') {
      inEvent = false;
      const dueDate = parseIcsDate(dtEnd || dtStart);
      if (summary && dueDate) {
        tasks.push({
          id: uid || `${summary}-${dueDate.toISOString()}`,
          title: unescapeIcsText(summary),
          course: unescapeIcsText(category) || 'MSA E-Learning',
          description: unescapeIcsText(description).slice(0, 300),
          dueAt: dueDate.toISOString(),
        });
      }
      continue;
    }

    if (!inEvent) continue;
    const colonIdx = line.indexOf(':');
    if (colonIdx === -1) continue;

    const rawKey = line.slice(0, colonIdx).toUpperCase();
    const key = rawKey.split(';')[0];
    const value = line.slice(colonIdx + 1);

    if (key === 'UID') uid = value.trim();
    else if (key === 'SUMMARY') summary = value;
    else if (key === 'DESCRIPTION') description = value;
    else if (key === 'CATEGORIES') category = value;
    else if (key === 'DTSTART') dtStart = value;
    else if (key === 'DTEND') dtEnd = value;
  }

  return tasks.sort((a, b) => new Date(a.dueAt).getTime() - new Date(b.dueAt).getTime());
}

function isAllowedMsaCalendarUrl(input: string): boolean {
  try {
    const parsed = new URL(input);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    return host === 'msa.edu.eg' || host.endsWith('.msa.edu.eg');
  } catch {
    return false;
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const url = typeof body?.url === 'string' ? body.url.trim() : '';
    const icsText = typeof body?.icsText === 'string' ? body.icsText : '';

    let rawIcs = icsText;

    if (url) {
      if (!isAllowedMsaCalendarUrl(url)) {
        return NextResponse.json(
          {
            success: false,
            message:
              'Please paste an official HTTPS MSA E-Learning calendar URL (e-learning.msa.edu.eg).',
          },
          { status: 400 },
        );
      }

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 8000);
      try {
        const res = await fetch(url, {
          headers: { Accept: 'text/calendar, text/plain, */*' },
          cache: 'no-store',
          signal: controller.signal,
        });
        clearTimeout(timeout);
        if (!res.ok) {
          return NextResponse.json(
            {
              success: false,
              message: `MSA E-Learning returned HTTP ${res.status}. Check that your calendar URL is still valid.`,
            },
            { status: 502 },
          );
        }
        rawIcs = await res.text();
      } catch {
        clearTimeout(timeout);
        return NextResponse.json(
          {
            success: false,
            message:
              'Could not reach e-learning.msa.edu.eg right now. You can also upload the exported .ics file directly.',
          },
          { status: 504 },
        );
      }
    }

    if (!rawIcs || !rawIcs.includes('BEGIN:VCALENDAR')) {
      return NextResponse.json(
        {
          success: false,
          message: 'No valid Moodle calendar (.ics) data found. Please verify your link or file.',
        },
        { status: 400 },
      );
    }

    const tasks = parseIcsEvents(rawIcs);
    return NextResponse.json({
      success: true,
      syncedAt: new Date().toISOString(),
      count: tasks.length,
      tasks,
    });
  } catch {
    return NextResponse.json(
      { success: false, message: 'Invalid request payload.' },
      { status: 400 },
    );
  }
}
