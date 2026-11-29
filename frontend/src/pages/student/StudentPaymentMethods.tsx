// DATA: Unassigned (finance) — see docs/TEAM_INTEGRATION_GUIDE.md §12
// Hardcoded arrays moved to tests/fixtures/frontend (dev/test only).
import { useState } from 'react';
import {
  CreditCard,
  Banknote,
  Smartphone,
  Clock,
  CheckCircle,
  ShieldCheck,
  Receipt,
  X } from 'lucide-react';

import { FinanceViews } from '../../modules/unassigned/views';
import type * as VM_unassigned from '../../modules/unassigned/viewModels';
import { useResource, combineResources } from '../../lib/useResource';
import { PageResource } from '../../components/ui/ResourceState';

const paymentMethods = [
  {
    title: 'Visa / Mastercard',
    description: 'Pay tuition and university fees using your debit or credit card.',
    icon: CreditCard,
    status: 'Available',
    fee: '1.5% service fee',
    time: 'Instant confirmation',
    steps: ['Enter card details', 'Confirm OTP', 'Download receipt'],
  },
  {
    title: 'InstaPay',
    description: 'Use InstaPay for fast local transfers from your bank account.',
    icon: Smartphone,
    status: 'Recommended',
    fee: 'No extra fee',
    time: 'Within 5 minutes',
    steps: ['Open InstaPay app', 'Send to university account', 'Upload transaction reference'],
  },
  {
    title: 'Bank Transfer',
    description: 'Transfer payments directly from your bank account to the university account.',
    icon: Banknote,
    status: 'Available',
    fee: 'Depends on bank',
    time: '1–2 business days',
    steps: ['Copy bank details', 'Make transfer', 'Upload proof of payment'],
  },
];

// `initialRecentPayments` — now loaded from Unassigned (finance) — GET /api/v1/finance/me/payments?limit=5


type PaymentMethod = typeof paymentMethods[number];

// SECURITY: this modal previously collected card number / CVV in a plain form
// and then showed "Payment submitted successfully" without contacting any
// server. Card data must never touch EduPules; payments must go through a
// PCI-DSS compliant provider's hosted checkout. Until the finance module is
// assigned and integrated, this modal only shows the method's instructions.
function PaymentModal({
  method,
  onClose,
}: {
  method: PaymentMethod;
  onClose: () => void;
  onPaymentSuccess?: (methodTitle: string) => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="relative w-full max-w-lg bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 shadow-2xl overflow-hidden">
        <div className="flex items-start justify-between p-5 border-b border-neutral-100 dark:border-neutral-800">
          <div>
            <h2 className="text-xl font-bold text-neutral-900 dark:text-white">{method.title}</h2>
            <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-1">How to pay with this method</p>
          </div>
          <button onClick={onClose} aria-label="Close" className="p-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors">
            <X className="w-5 h-5 text-neutral-500" />
          </button>
        </div>
        <div className="p-5 space-y-4">
          <ol className="list-decimal pl-5 space-y-1 text-sm text-neutral-700 dark:text-neutral-300">
            {method.steps.map(st => <li key={st}>{st}</li>)}
          </ol>
          <div role="status" className="text-xs rounded-lg px-3 py-2 border border-sky-200 text-sky-700 bg-sky-50 dark:bg-sky-900/10 dark:border-sky-900/50 dark:text-sky-400">
            Online payment is not connected yet. It will open the payment provider's secure checkout once the
            finance module is assigned and integrated. EduPules never asks for your card number or CVV.
          </div>
          <button onClick={onClose} className="w-full px-4 py-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-sm font-medium">Close</button>
        </div>
      </div>
    </div>
  );
}

function StudentPaymentMethodsView({ initialRecentPayments }: { initialRecentPayments: VM_unassigned.RecentPaymentItem[] }) {
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod | null>(null);
  const payments = initialRecentPayments;

  const handlePaymentSuccess = () => { /* no fake local payment records */ };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-neutral-900 dark:text-white">Payment Methods</h1>
        <p className="text-sm text-neutral-500 dark:text-neutral-400">
          Manage your available payment options and track recent payments
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {paymentMethods.map((method) => {
          const Icon = method.icon;

          return (
            <div
              key={method.title}
              className="bg-white dark:bg-neutral-900 rounded-xl border border-neutral-200 dark:border-neutral-800 p-5 hover:shadow-md transition-shadow"
            >
              <div className="flex items-start justify-between">
                <div className="w-11 h-11 rounded-xl bg-red-50 dark:bg-red-900/20 flex items-center justify-center">
                  <Icon className="w-6 h-6 text-red-600" />
                </div>

                <span className="text-xs font-semibold px-2 py-1 rounded-full bg-green-50 text-green-700 dark:bg-green-900/20 dark:text-green-400">
                  {method.status}
                </span>
              </div>

              <h3 className="font-semibold text-neutral-900 dark:text-white mt-4">{method.title}</h3>
              <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-1">{method.description}</p>

              <div className="mt-4 space-y-2">
                <div className="flex items-center gap-2 text-xs text-neutral-500 dark:text-neutral-400">
                  <ShieldCheck className="w-4 h-4 text-red-600" />
                  {method.fee}
                </div>

                <div className="flex items-center gap-2 text-xs text-neutral-500 dark:text-neutral-400">
                  <Clock className="w-4 h-4 text-red-600" />
                  {method.time}
                </div>
              </div>

              <div className="mt-4 pt-4 border-t border-neutral-100 dark:border-neutral-800">
                <p className="text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-2">How to pay:</p>
                <ul className="space-y-1.5">
                  {method.steps.map((step) => (
                    <li key={step} className="flex items-start gap-2 text-xs text-neutral-500 dark:text-neutral-400">
                      <CheckCircle className="w-3.5 h-3.5 text-green-600 mt-0.5 shrink-0" />
                      {step}
                    </li>
                  ))}
                </ul>
              </div>

              <button
                onClick={() => setSelectedMethod(method)}
                className="w-full mt-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-sm font-medium transition-colors"
              >
                Select Method
              </button>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-white dark:bg-neutral-900 rounded-xl border border-neutral-200 dark:border-neutral-800 p-5">
          <div className="flex items-center gap-2 mb-4">
            <Receipt className="w-5 h-5 text-red-600" />
            <h2 className="font-semibold text-neutral-900 dark:text-white">Recent Payments</h2>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-neutral-100 dark:border-neutral-800">
                  {['Payment ID', 'Item', 'Method', 'Amount', 'Status'].map((h) => (
                    <th key={h} className="text-left py-3 text-xs font-semibold text-neutral-500 uppercase">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {payments.map((payment) => (
                  <tr key={payment.id} className="border-b border-neutral-50 dark:border-neutral-800/50">
                    <td className="py-3 text-sm font-medium text-neutral-900 dark:text-white">{payment.id}</td>
                    <td className="py-3 text-sm text-neutral-600 dark:text-neutral-300">{payment.item}</td>
                    <td className="py-3 text-sm text-neutral-600 dark:text-neutral-300">{payment.method}</td>
                    <td className="py-3 text-sm font-semibold text-neutral-900 dark:text-white">{payment.amount}</td>
                    <td className="py-3">
                      <span className={`text-xs font-semibold px-2 py-1 rounded-full ${
                        payment.status === 'Paid'
                          ? 'bg-green-50 text-green-700 dark:bg-green-900/20 dark:text-green-400'
                          : 'bg-orange-50 text-orange-700 dark:bg-orange-900/20 dark:text-orange-400'
                      }`}>
                        {payment.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-red-50 dark:bg-red-900/20 rounded-xl border border-red-100 dark:border-red-900/40 p-5">
          <h2 className="font-semibold text-neutral-900 dark:text-white">Bank Account Details</h2>
          <div className="mt-4 space-y-3 text-sm">
            <div>
              <p className="text-neutral-500">Account Name</p>
              <p className="font-semibold text-neutral-900 dark:text-white">EduPulse University</p>
            </div>
            <div>
              <p className="text-neutral-500">Account Number</p>
              <p className="font-semibold text-neutral-900 dark:text-white">1234567890</p>
            </div>
            <div>
              <p className="text-neutral-500">Bank</p>
              <p className="font-semibold text-neutral-900 dark:text-white">National Bank of Egypt</p>
            </div>
          </div>

          <button className="w-full mt-5 py-2 rounded-lg bg-white dark:bg-neutral-900 border border-red-200 dark:border-red-800 text-red-600 text-sm font-medium hover:bg-red-100 dark:hover:bg-red-900/30 transition-colors">
            Copy Bank Details
          </button>
        </div>
      </div>

      {selectedMethod && (
        <PaymentModal
          method={selectedMethod}
          onClose={() => setSelectedMethod(null)}
          onPaymentSuccess={handlePaymentSuccess}
        />
      )}
    </div>
  );
}


export function StudentPaymentMethods() {
  const initialRecentPayments = useResource(() => FinanceViews.recentPayments(), []);
  const page = combineResources({ initialRecentPayments });
  return (
    <PageResource resource={page} title="Payment Methods" subtitle="How to pay university fees"
      emptyTitle="No payment options configured" renderEmpty>
      {d => <StudentPaymentMethodsView {...(d as { initialRecentPayments: VM_unassigned.RecentPaymentItem[] })} />}
    </PageResource>
  );
}
