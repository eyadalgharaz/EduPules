/**
 * Team 3 · Platform — page view models (generated from the shapes the existing pages render).
 * These ARE the response schemas of the matching contract operations in
 * team-handoffs/team-3-platform/OUTPUT/auth-api-contract.yaml.
 * Optional UI-only fields (color, avatarBg …) are never sent by the API; the
 * service layer assigns them client-side.
 */

export interface AnnouncementView {
  id: number;
  type: string;
  source: string;
  title: string;
  body: string;
  date: string;
  time: string;
  read: boolean;
}

export interface CalendarEventView {
  date: string;
  event: string;
  type: string;
  color?: string;
}

export interface InboxConversationMessages {
  id: number;
  from: string;
  text: string;
  time: string;
  date: string;
}

export interface InboxConversation {
  id: number;
  with: string;
  role: string;
  avatar: string;
  avatarBg?: string;
  unread: number;
  messages: InboxConversationMessages[];
}
