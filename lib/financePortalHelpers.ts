import type {
  BudgetSummary,
  EventBudgetItem,
} from '@/lib/clientPortalTypes';

export function formatInrCurrency(amount: number | null | undefined): string {
  const num = Number(amount ?? 0);
  if (!Number.isFinite(num)) return '₹0';
  return `₹${Math.round(num).toLocaleString('en-IN')}`;
}

export function computeBudgetSummary(
  totalBudget: number,
  items: EventBudgetItem[]
): BudgetSummary {
  let totalAllocated = 0;
  let totalPaid = 0;
  let totalPending = 0;
  let totalOverdue = 0;

  for (const item of items) {
    const amt = Math.max(0, Number(item.amount || 0));
    totalAllocated += amt;
    if (item.payment_status === 'Paid') {
      totalPaid += amt;
    } else if (item.payment_status === 'Overdue') {
      totalOverdue += amt;
    } else {
      totalPending += amt;
    }
  }

  return {
    total_budget: Math.max(0, Number(totalBudget || 0)),
    total_allocated: totalAllocated,
    total_paid: totalPaid,
    total_pending: totalPending,
    total_overdue: totalOverdue,
  };
}
