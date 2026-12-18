import { CampusEventItem, CampusModuleMeta, ClubItem } from './types';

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
    realtimeFeature: 'Live item-claim alerts',
    status: 'prompt-ready',
    promptFile: 'prompts/student-4-lost-and-found.md',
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
    realtimeFeature: 'Live poll results counter',
    status: 'prompt-ready',
    promptFile: 'prompts/student-6-polls-and-feedback.md',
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
