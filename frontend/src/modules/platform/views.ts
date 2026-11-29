/**
 * Team 3 · Platform — page-level read endpoints (CONTRACT unless noted).
 * Contract: team-handoffs/team-3-platform/OUTPUT/auth-api-contract.yaml
 * Each call hits the real API; nothing here returns fabricated data.
 */
import { apiFetch } from '../../lib/api';
import type * as VM from './viewModels';

const PALETTE = ['border-red-500', 'border-blue-500', 'border-emerald-500', 'border-orange-500', 'border-purple-500', 'border-amber-500'];
const CHIP = ['bg-red-100 border-red-400 text-red-800 dark:bg-red-900/30 dark:text-red-300', 'bg-blue-100 border-blue-400 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300', 'bg-emerald-100 border-emerald-400 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300', 'bg-orange-100 border-orange-400 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300', 'bg-purple-100 border-purple-400 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300'];
/** Assign display colours client-side (colours are not part of any API contract). */
export function withColors<T extends { color?: string }>(items: T[], kind: 'border' | 'chip' = 'border', key?: (t: T) => string): T[] {
  const pal = kind === 'border' ? PALETTE : CHIP; const idx = new Map<string, number>();
  return items.map((t, i) => {
    const k = key ? key(t) : String(i);
    if (!idx.has(k)) idx.set(k, idx.size);
    return { ...t, color: t.color ?? pal[idx.get(k)! % pal.length] };
  });
}

export const PlatformViews = {
  /** CONTRACT GET /announcements?audience=me */
  myAnnouncements: () => apiFetch<VM.AnnouncementView[]>('/announcements?audience=me'),
  /** CONTRACT GET /calendar/events */
  calendar: () => apiFetch<VM.CalendarEventView[]>('/calendar/events').then(x => x.map(e => ({ ...e, color: e.color ?? (({ deadline: 'bg-red-500', quiz: 'bg-orange-500', exam: 'bg-red-600', event: 'bg-blue-500', holiday: 'bg-emerald-500' }) as Record<string, string>)[e.type] ?? 'bg-neutral-400' }))),
  /** CONTRACT GET /messages/threads?include=messages */
  threadsWithMessages: () => apiFetch<VM.InboxConversation[]>('/messages/threads?include=messages'),
};
