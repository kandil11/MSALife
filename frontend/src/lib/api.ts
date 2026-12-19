import {
  CampusEventItem,
  FoundItem,
  ItemCategory,
  LostReport,
  CampusModuleMeta,
  ClubItem,
  PollItem,
  PollResultsItem,
  SuggestionItem,
} from './types';

export const API_GATEWAY_URL =
  typeof window === 'undefined'
    ? process.env.API_GATEWAY_URL || process.env.NEXT_PUBLIC_API_GATEWAY_URL || 'http://localhost:3000'
    : process.env.NEXT_PUBLIC_API_GATEWAY_URL || 'http://localhost:3000';

export const CAMPUS_MODULES: CampusModuleMeta[] = [
  {
    studentNumber: 1,
    domain: 'Food Court',
    services: ['Outlets', 'Menus', 'Pickup Orders'],
    ports: '3101–3103',
    realtimeFeature: 'Live order status (Preparing → Ready)',
    status: 'prompt-ready',
    promptFile: 'prompts/student-1-food-court.md',
  },
  {
    studentNumber: 2,
    domain: 'Clubs & Events',
    services: ['Clubs', 'Events', 'RSVPs'],
    ports: '3201–3203',
    realtimeFeature: 'Live RSVP & seat count (SSE)',
    status: 'live',
    href: '/events',
  },
  {
    studentNumber: 3,
    domain: 'Marketplace',
    services: ['Listings', 'Offers', 'Seller Reviews'],
    ports: '3301–3303',
    realtimeFeature: 'Live new-offer updates',
    status: 'prompt-ready',
    promptFile: 'prompts/student-3-marketplace.md',
  },
  {
    studentNumber: 4,
    domain: 'Lost & Found',
    services: ['Lost Reports', 'Found Items', 'Item Claims'],
    ports: '3401–3403',
    realtimeFeature: 'Live item-claim alerts (HTTP Short Polling)',
    status: 'live',
    href: '/lost-and-found',
  },
  {
    studentNumber: 5,
    domain: 'Campus Sports & Rec',
    services: ['Tournaments', 'Teams', 'Match Scores'],
    ports: '3501–3503',
    realtimeFeature: 'Live intramural match scores',
    status: 'prompt-ready',
    promptFile: 'prompts/student-5-sports-and-rec.md',
  },
  {
    studentNumber: 6,
    domain: 'Campus Polls & Feedback',
    services: ['Polls', 'Votes', 'Suggestions'],
    ports: '3601–3603',
    realtimeFeature: 'Live poll results counter (HTTP Long Polling)',
    status: 'live',
    href: '/polls',
  },
  {
    studentNumber: 7,
    domain: 'Campus Community',
    services: ['Chat Channels', 'Messages', 'Announcements'],
    ports: '3701–3703',
    realtimeFeature: 'Live campus chat',
    status: 'prompt-ready',
    promptFile: 'prompts/student-7-campus-community.md',
  },
];

export const SAMPLE_CLUBS: ClubItem[] = [
  {
    _id: '675000000000000000000101',
    name: 'MSA Robotics & AI Society',
    slug: 'msa-robotics-ai-society',
    description:
      'Hands-on workshops in autonomous robotics, applied machine learning, and competitive hackathons across Faculty of Computer Science and Engineering.',
    category: 'Technology',
    presidentName: 'Salma Hassan',
    contactEmail: 'robotics@msa.edu.eg',
    meetingLocation: 'Building D · Lab 204',
    meetingSchedule: 'Tuesdays · 14:30',
    memberCount: 148,
    isActive: true,
  },
  {
    _id: '675000000000000000000102',
    name: 'MSA Entrepreneurship & Startups',
    slug: 'msa-entrepreneurship-startups',
    description:
      'Connecting student founders with mentors, pitch nights, and product design sprints to launch campus-born ventures.',
    category: 'Entrepreneurship',
    presidentName: 'Omar El-Sayed',
    contactEmail: 'founders@msa.edu.eg',
    meetingLocation: 'Building G · Innovation Lounge',
    meetingSchedule: 'Wednesdays · 13:00',
    memberCount: 112,
    isActive: true,
  },
  {
    _id: '675000000000000000000103',
    name: 'MSA Photography & Film Collective',
    slug: 'msa-photography-film-collective',
    description:
      'Documenting campus life, short film production, darkroom critique sessions, and annual MSA visual arts exhibitions.',
    category: 'Arts & Culture',
    presidentName: 'Nourhan Tarek',
    contactEmail: 'film@msa.edu.eg',
    meetingLocation: 'Building B · Studio 108',
    meetingSchedule: 'Mondays · 15:00',
    memberCount: 89,
    isActive: true,
  },
  {
    _id: '675000000000000000000104',
    name: 'IEEE MSA Student Branch',
    slug: 'ieee-msa-student-branch',
    description:
      'Technical seminars, embedded systems bootcamps, and career readiness sessions hosted by IEEE student volunteers.',
    category: 'Academic',
    presidentName: 'Youssef Adel',
    contactEmail: 'ieee@msa.edu.eg',
    meetingLocation: 'Building E · Hall 302',
    meetingSchedule: 'Thursdays · 13:30',
    memberCount: 194,
    isActive: true,
  },
];

export const SAMPLE_EVENTS: CampusEventItem[] = [
  {
    _id: '675000000000000000000201',
    title: 'Distributed Systems & Microservices Demo Day',
    description:
      'Live showcase of student-built service-oriented architectures featuring API gateways, real-time SSE streams, and cloud deployments.',
    clubId: '675000000000000000000101',
    clubName: 'MSA Robotics & AI Society',
    location: 'Main Auditorium · Building A',
    startTime: '2026-12-22T12:00:00.000Z',
    endTime: '2026-12-22T15:00:00.000Z',
    capacity: 120,
    rsvpCount: 94,
    category: 'Technology',
    status: 'upcoming',
    announcementSync: {
      status: 'synced',
      announcementId: 'ann-2026-1222',
      syncedAt: '2026-12-18T10:00:00.000Z',
    },
  },
  {
    _id: '675000000000000000000202',
    title: 'Campus Founder Pitch Night',
    description:
      'Six MSA student startups pitch live to alumni angels and product mentors. Open Q&A and networking reception included.',
    clubId: '675000000000000000000102',
    clubName: 'MSA Entrepreneurship & Startups',
    location: 'Innovation Lounge · Building G',
    startTime: '2026-12-24T15:30:00.000Z',
    endTime: '2026-12-24T18:00:00.000Z',
    capacity: 60,
    rsvpCount: 52,
    category: 'Entrepreneurship',
    status: 'upcoming',
    announcementSync: {
      status: 'synced',
      announcementId: 'ann-2026-1224',
      syncedAt: '2026-12-18T11:30:00.000Z',
    },
  },
  {
    _id: '675000000000000000000203',
    title: 'Golden Hour Campus Photo Walk',
    description:
      'Guided architectural and portrait photography walk across MSA campus courtyards. Open to phone and DSLR shooters.',
    clubId: '675000000000000000000103',
    clubName: 'MSA Photography & Film Collective',
    location: 'Central Courtyard Fountain',
    startTime: '2026-12-26T14:00:00.000Z',
    endTime: '2026-12-26T16:30:00.000Z',
    capacity: 35,
    rsvpCount: 27,
    category: 'Arts & Culture',
    status: 'upcoming',
    announcementSync: {
      status: 'fallback',
      reason: 'Announcements service offline during creation',
      syncedAt: '2026-12-18T12:15:00.000Z',
    },
  },
];

export async function fetchClubs(options?: RequestInit & { next?: { revalidate?: number } }): Promise<{
  clubs: ClubItem[];
  source: 'live' | 'fallback';
}> {
  try {
    const res = await fetch(`${API_GATEWAY_URL}/api/clubs`, options);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    const clubs = Array.isArray(json?.data) ? json.data : [];
    return { clubs: clubs.length > 0 ? clubs : SAMPLE_CLUBS, source: clubs.length > 0 ? 'live' : 'fallback' };
  } catch {
    return { clubs: SAMPLE_CLUBS, source: 'fallback' };
  }
}

export async function fetchEvents(options?: RequestInit): Promise<{
  events: CampusEventItem[];
  source: 'live' | 'fallback';
}> {
  try {
    const res = await fetch(`${API_GATEWAY_URL}/api/events`, options);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    const events = Array.isArray(json?.data) ? json.data : [];
    return { events: events.length > 0 ? events : SAMPLE_EVENTS, source: events.length > 0 ? 'live' : 'fallback' };
  } catch {
    return { events: SAMPLE_EVENTS, source: 'fallback' };
  }
}

// ---------------------------------------------------------------------------
// Campus Polls & Feedback
// ---------------------------------------------------------------------------

export const POLL_CATEGORIES = [
  'Student Union',
  'Academics',
  'Campus Facilities',
  'Events',
  'Food & Dining',
  'Clubs & Activities',
  'General',
] as const;

export const SUGGESTION_DEPARTMENTS = [
  'Academics',
  'Campus Facilities',
  'Food Court',
  'Transportation',
  'IT & Wi-Fi',
  'Library',
  'Student Life',
  'Other',
] as const;

export const SAMPLE_POLLS: PollItem[] = [
  {
    _id: '675000000000000000000601',
    question: 'Which extra study space should open during finals week?',
    description:
      'The Student Union can keep one additional space open until midnight from 4 – 15 January. Help us pick the one you would use most.',
    category: 'Student Union',
    options: [
      { optionId: 'sample-601-a', label: 'Library 2nd floor quiet zone' },
      { optionId: 'sample-601-b', label: 'Building G Innovation Lounge' },
      { optionId: 'sample-601-c', label: 'Building D computer labs' },
      { optionId: 'sample-601-d', label: 'Main cafeteria (group study)' },
    ],
    closesAt: '2026-12-31T21:00:00.000Z',
    status: 'open',
    createdByName: 'MSA Student Union',
    linkedEvent: null,
  },
  {
    _id: '675000000000000000000602',
    question: 'How was the Distributed Systems Demo Day?',
    description: 'Tell the organisers what you thought so the next showcase is even better.',
    category: 'Events',
    options: [
      { optionId: 'sample-602-a', label: 'Loved it' },
      { optionId: 'sample-602-b', label: 'It was good' },
      { optionId: 'sample-602-c', label: 'It was okay' },
      { optionId: 'sample-602-d', label: 'Needs improvement' },
    ],
    closesAt: '2026-12-29T21:00:00.000Z',
    status: 'open',
    createdByName: 'MSA Robotics & AI Society',
    linkedEvent: {
      eventId: '675000000000000000000201',
      status: 'linked',
      title: 'Distributed Systems & Microservices Demo Day',
      clubName: 'MSA Robotics & AI Society',
      startTime: '2026-12-22T12:00:00.000Z',
    },
  },
  {
    _id: '675000000000000000000603',
    question: 'What should the food court add to the menu next semester?',
    description: '',
    category: 'Food & Dining',
    options: [
      { optionId: 'sample-603-a', label: 'Healthy salad bar' },
      { optionId: 'sample-603-b', label: 'Koshary station' },
      { optionId: 'sample-603-c', label: 'Smoothies & fresh juice' },
    ],
    closesAt: '2026-12-10T21:00:00.000Z',
    status: 'closed',
    createdByName: 'MSA Student Union',
    linkedEvent: null,
  },
];

const SAMPLE_VOTES: Record<string, number[]> = {
  '675000000000000000000601': [142, 98, 61, 37],
  '675000000000000000000602': [54, 31, 9, 4],
  '675000000000000000000603': [188, 231, 145],
};

export function sampleResults(poll: PollItem): PollResultsItem {
  const votes = SAMPLE_VOTES[poll._id] || poll.options.map(() => 0);
  const total = votes.reduce((a, b) => a + b, 0);
  return {
    pollId: poll._id,
    question: poll.question,
    status: poll.status,
    closesAt: poll.closesAt,
    totalVotes: total,
    version: 0,
    options: poll.options.map((o, i) => ({
      ...o,
      votes: votes[i] ?? 0,
      percentage: total ? Math.round(((votes[i] ?? 0) / total) * 1000) / 10 : 0,
    })),
  };
}

export const SAMPLE_SUGGESTIONS: SuggestionItem[] = [
  {
    _id: '675000000000000000000701',
    title: 'More shaded seating near Building A',
    body: 'The courtyard between Building A and the library gets very hot after 12 PM. A few shaded benches or umbrellas would make it a great place to study between lectures.',
    department: 'Campus Facilities',
    upvotes: 87,
    status: 'under-review',
    authorName: 'Mariam K.',
    adminResponse: 'Facilities are getting quotes for shade sails — expected decision in January.',
    createdAt: '2026-12-02T10:00:00.000Z',
  },
  {
    _id: '675000000000000000000702',
    title: 'Later bus from campus on lab days',
    body: 'Labs on Tuesday and Wednesday often finish after the last 6 PM bus. A 7:30 PM route to Sheikh Zayed and October would help a lot of us.',
    department: 'Transportation',
    upvotes: 64,
    status: 'submitted',
    authorName: 'Anonymous student',
    isAnonymous: true,
    createdAt: '2026-12-08T13:30:00.000Z',
  },
  {
    _id: '675000000000000000000703',
    title: 'Phone charging lockers in the library',
    body: 'Charging lockers at the library entrance so we can charge phones while studying without hunting for a socket.',
    department: 'Library',
    upvotes: 41,
    status: 'implemented',
    authorName: 'Youssef A.',
    adminResponse: 'Installed on the ground floor — thank you for the idea!',
    createdAt: '2026-11-15T09:00:00.000Z',
  },
];

export async function fetchPolls(
  options?: RequestInit & { next?: { revalidate?: number } },
): Promise<{ polls: PollItem[]; source: 'live' | 'fallback' }> {
  try {
    const res = await fetch(`${API_GATEWAY_URL}/api/polls`, options);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    const polls = Array.isArray(json?.data) ? json.data : [];
    return polls.length > 0 ? { polls, source: 'live' } : { polls: SAMPLE_POLLS, source: 'fallback' };
  } catch {
    return { polls: SAMPLE_POLLS, source: 'fallback' };
  }
}

export async function fetchSuggestions(
  options?: RequestInit,
): Promise<{ suggestions: SuggestionItem[]; source: 'live' | 'fallback' }> {
  try {
    const res = await fetch(`${API_GATEWAY_URL}/api/suggestions`, options);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    const suggestions = Array.isArray(json?.data) ? json.data : [];
    return suggestions.length > 0
      ? { suggestions, source: 'live' }
      : { suggestions: SAMPLE_SUGGESTIONS, source: 'fallback' };
  } catch {
    return { suggestions: SAMPLE_SUGGESTIONS, source: 'fallback' };
  }
}

// ---------------------------------------------------------------------------
// Lost & Found
// ---------------------------------------------------------------------------

export const ITEM_CATEGORIES: ItemCategory[] = [
  'Electronics',
  'Phones',
  'ID & Cards',
  'Wallets & Bags',
  'Keys',
  'Books & Stationery',
  'Clothing',
  'Accessories',
  'Other',
];

export const DROPOFF_DESKS = [
  'Main Security Desk · Gate 1',
  'Library Help Desk',
  'Student Affairs · Building G',
  'Building D Reception',
] as const;

export const SAMPLE_FOUND_ITEMS: FoundItem[] = [
  {
    _id: '675000000000000000000401',
    itemName: 'Grey laptop in a black sleeve',
    category: 'Electronics',
    foundLocation: 'Library · 2nd floor quiet zone',
    foundDate: '2026-12-18T13:00:00.000Z',
    dropoffDesk: 'Library Help Desk',
    status: 'unclaimed',
  },
  {
    _id: '675000000000000000000402',
    itemName: 'MSA student ID card',
    category: 'ID & Cards',
    foundLocation: 'Food court · near the coffee kiosk',
    foundDate: '2026-12-19T10:30:00.000Z',
    dropoffDesk: 'Main Security Desk · Gate 1',
    status: 'unclaimed',
  },
  {
    _id: '675000000000000000000403',
    itemName: 'Blue water bottle with stickers',
    category: 'Accessories',
    foundLocation: 'Sports hall · bench area',
    foundDate: '2026-12-17T16:15:00.000Z',
    dropoffDesk: 'Student Affairs · Building G',
    status: 'unclaimed',
  },
  {
    _id: '675000000000000000000404',
    itemName: 'Set of keys on a red lanyard',
    category: 'Keys',
    foundLocation: 'Building D · Lab 204',
    foundDate: '2026-12-15T11:00:00.000Z',
    dropoffDesk: 'Building D Reception',
    status: 'claimed',
  },
];

export const SAMPLE_LOST_REPORTS: LostReport[] = [
  {
    _id: '675000000000000000000451',
    itemName: 'Black wireless earbuds case',
    category: 'Electronics',
    lastSeenLocation: 'Building E · Hall 302',
    lostDate: '2026-12-18T09:00:00.000Z',
    description: 'Small black charging case with a scratch on the lid.',
    reporterId: 'sample',
    reporterName: 'Mariam K.',
    status: 'open',
  },
  {
    _id: '675000000000000000000452',
    itemName: 'Brown leather wallet',
    category: 'Wallets & Bags',
    lastSeenLocation: 'Campus bus · October route',
    lostDate: '2026-12-16T17:30:00.000Z',
    description: 'Has my national ID and a bank card inside.',
    reporterId: 'sample',
    reporterName: 'Youssef A.',
    status: 'open',
  },
  {
    _id: '675000000000000000000453',
    itemName: 'Casio scientific calculator',
    category: 'Books & Stationery',
    lastSeenLocation: 'Exam hall B',
    lostDate: '2026-12-10T12:00:00.000Z',
    reporterId: 'sample',
    reporterName: 'Salma H.',
    status: 'resolved',
  },
];

export async function fetchFoundItems(
  options?: RequestInit & { next?: { revalidate?: number } },
): Promise<{ items: FoundItem[]; source: 'live' | 'fallback' }> {
  try {
    const res = await fetch(`${API_GATEWAY_URL}/api/found-items`, options);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    const items = Array.isArray(json?.data) ? json.data : [];
    return items.length > 0 ? { items, source: 'live' } : { items: SAMPLE_FOUND_ITEMS, source: 'fallback' };
  } catch {
    return { items: SAMPLE_FOUND_ITEMS, source: 'fallback' };
  }
}

export async function fetchLostReports(
  options?: RequestInit,
): Promise<{ reports: LostReport[]; source: 'live' | 'fallback' }> {
  try {
    const res = await fetch(`${API_GATEWAY_URL}/api/lost-reports`, options);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    const reports = Array.isArray(json?.data) ? json.data : [];
    return reports.length > 0
      ? { reports, source: 'live' }
      : { reports: SAMPLE_LOST_REPORTS, source: 'fallback' };
  } catch {
    return { reports: SAMPLE_LOST_REPORTS, source: 'fallback' };
  }
}

/** Turns an API error body into a short, friendly sentence. */
export function friendlyError(json: any, fallback: string): string {
  const msg = Array.isArray(json?.message) ? json.message[0] : json?.message;
  return typeof msg === 'string' && msg.length < 160 ? msg : fallback;
}