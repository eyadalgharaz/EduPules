/**
 * UNASSIGNED — Student finance (fees, installments, scholarships, payments)
 * ─────────────────────────────────────────────────────────────────────────────
 * The existing UI has finance pages, but none of the three team charters owns
 * finance/bursar data. These are placeholder contract paths only; a product
 * owner must assign the domain (see docs/TEAM_INTEGRATION_GUIDE.md §12).
 *
 * SECURITY: card numbers must never be stored or processed by EduPules.
 * Payment methods must be delegated to a PCI-DSS compliant payment provider
 * (hosted fields / tokenisation). The API below only ever returns masked,
 * provider-tokenised references.
 */
import { apiFetch } from '../../lib/api';

export interface FinanceSummary { currency: string; total_due: number | null; paid: number | null; balance: number | null; next_due_date: string | null }
export interface Payment { id: string; date: string; description: string; amount: number; method: string; status: 'completed' | 'pending' | 'failed' }
export interface Installment { id: string; label: string; due_date: string; amount: number; status: 'paid' | 'due' | 'overdue' }
export interface Scholarship { id: string; name: string; coverage: string; status: 'active' | 'pending' | 'expired' }
export interface PaymentMethodRef { id: string; brand: string; last4: string; expiry: string; is_default: boolean; provider: string }

export const FinanceAPI = {
  summary: () => apiFetch<FinanceSummary>('/finance/me/summary'),
  payments: () => apiFetch<Payment[]>('/finance/me/payments'),
  installments: () => apiFetch<Installment[]>('/finance/me/installments'),
  scholarships: () => apiFetch<Scholarship[]>('/finance/me/scholarships'),
  paymentMethods: () => apiFetch<PaymentMethodRef[]>('/finance/me/payment-methods'),
};
