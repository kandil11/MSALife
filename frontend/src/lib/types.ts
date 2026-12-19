export type UserRole = 'Student' | 'Vendor/Club Admin' | 'Admin';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  studentId: string;
  role: UserRole;
}

export interface ClubItem {
  _id: string;
  name: string;
  slug: string;
  description: string;
  category:
    | 'Technology'
    | 'Arts & Culture'
    | 'Sports'
    | 'Academic'
    | 'Community Service'
    | 'Entrepreneurship';
  presidentName: string;
  contactEmail: string;
  meetingLocation: string;
  meetingSchedule: string;
  memberCount: number;
  isActive: boolean;
}

export interface CampusEventItem {
  _id: string;
  title: string;
  description: string;
  clubId: string;
  clubName: string;
  location: string;
  startTime: string;
  endTime: string;
  capacity: number;
  rsvpCount: number;
  category: string;
  status: 'upcoming' | 'ongoing' | 'completed' | 'cancelled';
  announcementSync?: {
    status: 'synced' | 'fallback' | 'pending';
    announcementId?: string;
    reason?: string;
    syncedAt?: string;
  };
}

export interface RsvpItem {
  _id: string;
  eventId: string;
  eventTitle: string;
  clubName: string;
  eventCapacity: number;
  userId: string;
  studentName: string;
  studentEmail: string;
  status: 'confirmed' | 'cancelled';
  createdAt?: string;
}

export interface RsvpSseEvent {
  type: 'rsvp_created' | 'rsvp_cancelled' | 'heartbeat';
  eventId?: string;
  eventTitle?: string;
  rsvpCount?: number;
  capacity?: number;
  seatsRemaining?: number;
  studentName?: string;
  timestamp: string;
}

export interface CampusModuleMeta {
  studentNumber: number;
  domain: string;
  services: [string, string, string];
  ports: string;
  realtimeFeature: string;
  status: 'live' | 'prompt-ready';
  promptFile?: string;
  href?: string;
}

// ---------------------------------------------------------------------------
// Campus Polls & Feedback
// ---------------------------------------------------------------------------

export type PollCategory =
  | 'Student Union'
  | 'Academics'
  | 'Campus Facilities'
  | 'Events'
  | 'Food & Dining'
  | 'Clubs & Activities'
  | 'General';

export interface PollOptionItem {
  optionId: string;
  label: string;
}

export interface PollItem {
  _id: string;
  question: string;
  description: string;
  category: PollCategory;
  options: PollOptionItem[];
  closesAt: string;
  status: 'open' | 'closed';
  createdByName: string;
  createdAt?: string;
  linkedEvent?: {
    eventId: string;
    status: 'linked' | 'fallback';
    title?: string;
    clubName?: string;
    startTime?: string;
    location?: string;
  } | null;
}

export interface PollResultsItem {
  pollId: string;
  question: string;
  status: 'open' | 'closed';
  closesAt: string;
  totalVotes: number;
  version: number;
  changed?: boolean;
  options: { optionId: string; label: string; votes: number; percentage: number }[];
}

export type SuggestionDepartment =
  | 'Academics'
  | 'Campus Facilities'
  | 'Food Court'
  | 'Transportation'
  | 'IT & Wi-Fi'
  | 'Library'
  | 'Student Life'
  | 'Other';

export interface SuggestionItem {
  _id: string;
  title: string;
  body: string;
  department: SuggestionDepartment;
  upvotes: number;
  status: 'submitted' | 'under-review' | 'implemented';
  authorUserId?: string;
  authorName: string;
  isAnonymous?: boolean;
  adminResponse?: string;
  createdAt?: string;
}
