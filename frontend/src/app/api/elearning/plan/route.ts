import { NextRequest, NextResponse } from 'next/server';
import { API_GATEWAY_URL } from '@/lib/api';

export const maxDuration = 30;

interface TaskInput {
  id?: string;
  title: string;
  course?: string;
  description?: string;
  dueAt: string;
}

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

const MSA_CAMPUS_SPACES = [
  { name: 'Main Library Quiet Zone', location: 'MSA Main Library', hours: 'Sun–Thu 9:00 AM – 10:00 PM' },
  { name: 'Innovation & Entrepreneurship Lounge', location: 'Building G · 2nd Floor', hours: 'Sun–Thu 10:00 AM – 6:00 PM' },
  { name: 'Robotics & CS Labs', location: 'Building D · Room 204', hours: 'Sun–Thu 9:00 AM – 5:00 PM' },
  { name: 'Student Union & Activities Office', location: 'Building G · Ground Floor', hours: 'Sun–Thu 9:00 AM – 4:00 PM' },
];

async function fetchWebsiteResource<T>(path: string): Promise<T[]> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    const res = await fetch(`${API_GATEWAY_URL}${path}`, {
      cache: 'no-store',
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return [];
    const json = await res.json();
    return Array.isArray(json?.data) ? json.data : [];
  } catch {
    return [];
  }
}

function buildSystemPrompt(resources: {
  events: any[];
  clubs: any[];
  outlets: any[];
}): string {
  const eventsList = resources.events.slice(0, 12).map((e) => ({
    title: e.title,
    club: e.clubName,
    location: e.location,
    startTime: e.startTime,
    seatsLeft: Math.max(0, (e.capacity || 0) - (e.rsvpCount || 0)),
  }));
  const clubsList = resources.clubs.slice(0, 12).map((c) => ({
    name: c.name,
    category: c.category,
    location: c.meetingLocation,
    schedule: c.meetingSchedule,
  }));
  const outletsList = resources.outlets.slice(0, 10).map((o) => ({
    name: o.name,
    building: o.building || o.zone,
    openHours: o.openHours,
    cuisine: o.cuisineType,
    isOpen: o.isOpen,
  }));

  return `You are the official MSA Life Campus Study & Schedule Organizer for students at October University for Modern Sciences & Arts (MSA University).

STRICT GROUNDING RULES (MANDATORY):
1. Use ONLY the resources provided in this prompt and the student's uploaded class schedule & E-Learning deadlines.
2. NEVER invent external websites, off-campus venues, unverified events, or fake campus buildings.
3. Schedule study sessions strictly in FREE GAPS around the student's uploaded class schedule (never overlap with lectures or labs).
4. Prioritize tasks with the earliest deadlines first, breaking large projects/assignments into realistic 45–90 minute focused study blocks.
5. For every study block, assign an actual MSA Campus Study Space from the provided list; for food/coffee breaks between classes, suggest ONLY outlets from the provided MSA Food Court list; optionally include relevant MSA Campus Events only when they fit free gaps.
6. Return ONLY valid JSON (no markdown fences, no extra prose) matching this exact schema:
{
  "summary": "2-sentence overview of the student's week and top priority deadlines.",
  "dailyPlan": [
    {
      "day": "Sunday (or specific date/day from schedule)",
      "blocks": [
        {
          "time": "11:30 AM – 1:00 PM",
          "title": "Actionable task or break title",
          "type": "study | deadline | break | campus-event",
          "location": "Exact MSA Campus Space / Outlet / Event Location from provided data",
          "notes": "Short practical tip tied to the deadline or schedule gap"
        }
      ]
    }
  ],
  "tips": ["Up to 3 concise, MSA-specific time-management tips based strictly on their schedule and deadlines."]
}

OFFICIAL MSA LIFE WEBSITE RESOURCES (USE ONLY THESE):
- MSA Campus Study Spaces: ${JSON.stringify(MSA_CAMPUS_SPACES)}
- Live MSA Campus Events (/events): ${JSON.stringify(eventsList)}
- Live MSA Student Clubs (/clubs): ${JSON.stringify(clubsList)}
- Live MSA Food Court Outlets (/food-court): ${JSON.stringify(outletsList)}`;
}

function extractJson(raw: string): StudyPlanResult | null {
  const cleaned = raw.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '');
  try {
    return JSON.parse(cleaned) as StudyPlanResult;
  } catch {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start !== -1 && end > start) {
      try {
        return JSON.parse(cleaned.slice(start, end + 1)) as StudyPlanResult;
      } catch {
        return null;
      }
    }
    return null;
  }
}

export async function POST(request: NextRequest) {
  try {
    const apiKey = process.env.OPENROUTER_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        {
          success: false,
          message:
            'OpenRouter is not configured yet. Add OPENROUTER_API_KEY in your Vercel environment variables (and optionally OPENROUTER_MODEL) to activate the AI Schedule Organizer.',
        },
        { status: 503 },
      );
    }

    const body = await request.json();
    const scheduleText =
      typeof body?.scheduleText === 'string' ? body.scheduleText.trim().slice(0, 12_000) : '';
    const scheduleImageDataUrl =
      typeof body?.scheduleImageDataUrl === 'string' ? body.scheduleImageDataUrl.trim() : '';
    const preferences =
      typeof body?.preferences === 'string' ? body.preferences.trim().slice(0, 500) : '';
    const tasks: TaskInput[] = Array.isArray(body?.tasks) ? body.tasks.slice(0, 25) : [];

    if (!scheduleText && !scheduleImageDataUrl) {
      return NextResponse.json(
        {
          success: false,
          message: 'Please upload a schedule screenshot or paste your class timetable first.',
        },
        { status: 400 },
      );
    }

    if (
      scheduleImageDataUrl &&
      (!/^data:image\/(png|jpeg|jpg|webp);base64,/i.test(scheduleImageDataUrl) ||
        scheduleImageDataUrl.length > 5_500_000)
    ) {
      return NextResponse.json(
        {
          success: false,
          message: 'Schedule image must be a PNG, JPG, or WebP under 4 MB.',
        },
        { status: 400 },
      );
    }

    // Fetch ONLY live MSA Life website resources
    const [events, clubs, outlets] = await Promise.all([
      fetchWebsiteResource<any>('/api/events'),
      fetchWebsiteResource<any>('/api/clubs'),
      fetchWebsiteResource<any>('/api/outlets'),
    ]);

    const systemPrompt = buildSystemPrompt({ events, clubs, outlets });
    const model =
      process.env.OPENROUTER_MODEL ||
      (scheduleImageDataUrl ? 'meta-llama/llama-4-scout' : 'meta-llama/llama-3.3-70b-instruct');

    const userText = [
      `Current Date/Time: ${new Date().toISOString()}`,
      `Student's Synced MSA E-Learning Deadlines (${tasks.length}): ${JSON.stringify(tasks)}`,
      scheduleText ? `Student's Class Schedule (Text):\n${scheduleText}` : 'Student uploaded their class schedule as an image.',
      preferences ? `Student Preferences: ${preferences}` : '',
      'Organize a conflict-free weekly study and campus plan using ONLY the provided MSA Life resources and my schedule/deadlines. Return ONLY valid JSON.',
    ]
      .filter(Boolean)
      .join('\n\n');

    const userContent: any = scheduleImageDataUrl
      ? [
          { type: 'text', text: userText },
          { type: 'image_url', image_url: { url: scheduleImageDataUrl } },
        ]
      : userText;

    const orController = new AbortController();
    const orTimer = setTimeout(() => orController.abort(), 25_000);
    let orRes: Response;
    try {
      orRes = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': 'https://msa-life.vercel.app',
          'X-Title': 'MSA Life Campus Planner',
        },
        signal: orController.signal,
        body: JSON.stringify({
          model,
          temperature: 0.25,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userContent },
          ],
        }),
      });
    } catch {
      clearTimeout(orTimer);
      return NextResponse.json(
        {
          success: false,
          message: 'AI planner timed out while generating your schedule. Please try again.',
        },
        { status: 504 },
      );
    }
    clearTimeout(orTimer);

    const orJson = await orRes.json().catch(() => ({}));
    if (!orRes.ok) {
      return NextResponse.json(
        {
          success: false,
          message:
            orJson?.error?.message ||
            `OpenRouter returned HTTP ${orRes.status}. Verify your OPENROUTER_API_KEY and model (${model}).`,
        },
        { status: 502 },
      );
    }

    const rawContent: string = orJson?.choices?.[0]?.message?.content || '';
    const plan = extractJson(rawContent);
    if (!plan || !Array.isArray(plan.dailyPlan)) {
      return NextResponse.json(
        {
          success: false,
          message: 'AI returned an unexpected format. Please try generating the plan again.',
        },
        { status: 502 },
      );
    }

    return NextResponse.json({
      success: true,
      model,
      generatedAt: new Date().toISOString(),
      resourcesUsed: {
        events: events.length,
        clubs: clubs.length,
        outlets: outlets.length,
        tasks: tasks.length,
      },
      plan,
    });
  } catch {
    return NextResponse.json(
      { success: false, message: 'Could not generate study plan right now. Please try again.' },
      { status: 500 },
    );
  }
}
