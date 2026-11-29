/**
 * Unassigned (finance) — page view models (generated from the shapes the existing pages render).
 * These ARE the response schemas of the matching contract operations in
 * docs/TEAM_INTEGRATION_GUIDE.md §12.
 * Optional UI-only fields (color, avatarBg …) are never sent by the API; the
 * service layer assigns them client-side.
 */

export interface PaymentHistoryItem {
  id: string;
  desc: string;
  amount: number;
  date: string;
  status: string;
  method: string | null;
}

export interface InstallmentItem {
  label: string;
  amount: number;
  due: string;
  paid: boolean;
}

export interface ScholarshipItem {
  name: string;
  amount: number;
  status: string;
  semester: string;
  criteria: string;
  notes: string;
}

export interface RecentPaymentItem {
  id: string;
  item: string;
  method: string;
  amount: string;
  status: string;
}
