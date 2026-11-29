/**
 * TEAM 3 — Platform, Security & Communication · frontend service layer
 * Contract: team-handoffs/team-3-platform/OUTPUT/auth-api-contract.yaml
 *
 * IMPLEMENTED = backend route exists today (sometimes under a legacy path).
 * CONTRACT    = target route; UI shows "not connected yet" until Team 3 ships it.
 */
import { apiFetch } from '../../lib/api';

export interface AppNotification {
  id: number | string; title: string; message: string; priority: 'low' | 'medium' | 'high';
  read: boolean; type: string; created_at: string | null;
}
export interface NotificationPage { total: number; unread: number; page: number; notifications: AppNotification[] }
export interface Announcement {
  id: number | string; title: string; body?: string; section?: string | null; course_code?: string | null;
  audience?: string; author_name?: string | null; priority: 'low' | 'medium' | 'high';
  date: string; pinned?: boolean; category?: string | null;
}
export interface CalendarEvent { id: number | string; title: string; date: string; kind: 'exam' | 'deadline' | 'event' | 'holiday' }
export interface MessageThread { id: number | string; participant_name: string; participant_role: string; subject: string; last_message: string; last_at: string; unread: number }
export interface Message { id: number | string; sender_name: string; body: string; sent_at: string; mine: boolean }
export interface ForumPost { id: number | string; author_name: string; title: string; body: string; replies: number; created_at: string; resolved: boolean; course_code?: string | null }
export interface StaffUser { id: number | string; name: string; email: string; roles: string[]; department?: string | null; status: 'active' | 'disabled' | 'invited'; last_login: string | null }
export interface SettingsDocument { [section: string]: Record<string, unknown> }

const post = <R>(path: string, body: unknown) => apiFetch<R>(path, { method: 'POST', body: JSON.stringify(body) });
const put  = <R>(path: string, body: unknown) => apiFetch<R>(path, { method: 'PUT',  body: JSON.stringify(body) });

export const PlatformAPI = {
  notifications: {
    /** IMPLEMENTED (legacy path GET /analytics/notifications) */
    list: (page_size = 10) => apiFetch<NotificationPage>(`/analytics/notifications?page_size=${page_size}`),
    markRead: (id: number | string) => post<unknown>(`/analytics/notifications/${id}/read`, {}),
    markAllRead: () => post<unknown>('/analytics/notifications/mark-all-read', {}),
    /** CONTRACT POST /notifications — send to a user or a role-scoped audience */
    send: (body: { recipient: { user_id?: number | string; role?: string; context?: Record<string, unknown> }; title: string; message: string; priority?: 'low' | 'medium' | 'high'; category: string }) =>
      post<{ id: string }>('/notifications', body),
  },
  announcements: {
    /** IMPLEMENTED (legacy path GET /analytics/ta-announcements) — TA / professor authored */
    forTeachingStaff: () =>
      apiFetch<{ announcements: Announcement[] }>('/analytics/ta-announcements').then(r => r.announcements),
    /** IMPLEMENTED (legacy path POST /analytics/ta-announcements) */
    createForSection: (body: { title: string; content: string; section: string }) =>
      post<unknown>('/analytics/ta-announcements', body),
    /** CONTRACT GET /announcements?audience=me */
    forMe: () => apiFetch<Announcement[]>('/announcements?audience=me'),
    /** CONTRACT POST /announcements/mark-all-read */
    markAllRead: () => post<unknown>('/announcements/mark-all-read', {}),
    /** CONTRACT GET /calendar/events */
    calendar: () => apiFetch<CalendarEvent[]>('/calendar/events'),
  },
  messages: {
    /** CONTRACT GET /messages/threads */
    threads: () => apiFetch<MessageThread[]>('/messages/threads'),
    /** CONTRACT GET /messages/threads/{id} */
    thread: (id: number | string) => apiFetch<Message[]>(`/messages/threads/${id}`),
    /** CONTRACT POST /messages/threads/{id} */
    send: (id: number | string, body: string) => post<Message>(`/messages/threads/${id}`, { body }),
  },
  forum: {
    /** CONTRACT GET /messages/forum?scope=my-courses */
    posts: () => apiFetch<ForumPost[]>('/messages/forum?scope=my-courses'),
  },
  users: {
    /** CONTRACT GET /users?kind=staff */
    staff: () => apiFetch<StaffUser[]>('/users?kind=staff'),
  },
  settings: {
    /** CONTRACT GET /settings/{scope}  scope = institution | me */
    get: (scope: 'institution' | 'me') => apiFetch<SettingsDocument>(`/settings/${scope}`),
    /** CONTRACT PUT /settings/{scope} */
    save: (scope: 'institution' | 'me', doc: SettingsDocument) => put<SettingsDocument>(`/settings/${scope}`, doc),
  },
};
