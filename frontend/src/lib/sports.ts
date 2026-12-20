import { API_GATEWAY_URL, friendlyError } from './api';

export const SPORTS = ['Football', 'Basketball', 'Volleyball', 'Padel'];
export interface Tournament {
  _id: string; name: string; sport: string; season: string; venue: string; description: string; status: string;
  linkedEvent?: { title: string; location: string; startTime: string };
}
export interface Team {
  _id: string; name: string; tournamentId: string; tournamentName: string; faculty: string; captainId: string; roster: string[];
}
export interface Standing extends Team { wins: number; losses: number; draws: number }
export interface Match {
  _id: string; tournamentId: string; tournamentName: string; homeTeamId: string; awayTeamId: string;
  homeTeamName: string; awayTeamName: string; homeScore: number; awayScore: number;
  period: string; kickoff: string; status: string; revision: number; archived?: boolean;
}
export async function sportsRequest<T>(path: string, options?: RequestInit & { next?: { revalidate: number } }): Promise<T> {
  const response = await fetch(API_GATEWAY_URL + '/api/' + path, { ...options, signal: options?.signal || AbortSignal.timeout(5000) });
  const json = await response.json();
  if (!response.ok || json.success !== true) throw new Error(friendlyError(json, 'Unable to load sports information.'));
  return json.data as T;
}
export function sportsWrite<T>(path: string, method: string, token: string, body?: object) {
  return sportsRequest<T>(path, { method, headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
}
