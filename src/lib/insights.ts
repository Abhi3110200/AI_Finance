import { formatMoney, monthKey } from '@/src/lib/format';
import { partyBalance } from '@/src/store/finance';
import type { LedgerEntry, Party, Transaction } from '@/src/types';

/**
 * Deterministic financial analysis over the khata ledger.
 *
 * Everything here is a pure function with no network access, so the Insights
 * screen always has something real to show. The optional Claude narration in
 * `ai.ts` consumes `buildInsightSummary()` and only rephrases these numbers —
 * it never computes its own.
 */

const DAY = 86_400_000;

export type AgingBuckets = {
  current: number;
  d30: number;
  d60: number;
  d90plus: number;
};

/** Receivable totals bucketed by how long they have been outstanding. */
export function agingBuckets(entries: LedgerEntry[], asOf = new Date()): AgingBuckets {
  const buckets: AgingBuckets = { current: 0, d30: 0, d60: 0, d90plus: 0 };

  for (const entry of entries) {
    if (entry.settled || entry.direction !== 'gave') continue;
    const age = Math.floor((asOf.getTime() - new Date(entry.date).getTime()) / DAY);

    if (age < 30) buckets.current += entry.amount;
    else if (age < 60) buckets.d30 += entry.amount;
    else if (age < 90) buckets.d60 += entry.amount;
    else buckets.d90plus += entry.amount;
  }

  return buckets;
}

/** Unsettled receivables due within the next `days` — the cash-flow forecast. */
export function expectedInflow(entries: LedgerEntry[], days = 7, asOf = new Date()) {
  const horizon = asOf.getTime() + days * DAY;
  return entries
    .filter((e) => {
      if (e.settled || e.direction !== 'gave' || !e.dueDate) return false;
      const due = new Date(e.dueDate).getTime();
      return due >= asOf.getTime() && due <= horizon;
    })
    .reduce((sum, e) => sum + e.amount, 0);
}

export function topDebtors(entries: LedgerEntry[], parties: Party[], count = 3) {
  return parties
    .map((party) => ({ party, balance: partyBalance(party.id, entries) }))
    .filter((row) => row.balance > 0)
    .sort((a, b) => b.balance - a.balance)
    .slice(0, count);
}

/** Receivables settled this calendar month — the "₹5,000 recovered" number. */
export function recoveryThisMonth(entries: LedgerEntry[], asOf = new Date()) {
  const key = monthKey(asOf);
  return entries
    .filter((e) => e.settled && e.direction === 'gave' && e.settledAt && monthKey(e.settledAt) === key)
    .reduce((sum, e) => sum + e.amount, 0);
}

export type InsightSummary = {
  currency: string;
  totalReceivable: number;
  totalPayable: number;
  peopleOwing: number;
  overdueCount: number;
  overdueAmount: number;
  aging: AgingBuckets;
  expectedThisWeek: number;
  recoveredThisMonth: number;
  topDebtors: { name: string; amount: number }[];
  monthlyExpense: number;
  monthlyIncome: number;
};

export function buildInsightSummary(params: {
  entries: LedgerEntry[];
  parties: Party[];
  transactions: Transaction[];
  currency: string;
  asOf?: Date;
}): InsightSummary {
  const { entries, parties, transactions, currency } = params;
  const asOf = params.asOf ?? new Date();
  const key = monthKey(asOf);

  const balances = parties.map((p) => partyBalance(p.id, entries));
  const overdue = entries.filter(
    (e) => !e.settled && e.direction === 'gave' && e.dueDate && new Date(e.dueDate) < asOf,
  );

  const monthly = transactions.reduce(
    (acc, t) => {
      if (monthKey(t.date) !== key) return acc;
      if (t.kind === 'income') acc.income += t.amount;
      else acc.expense += t.amount;
      return acc;
    },
    { income: 0, expense: 0 },
  );

  return {
    currency,
    totalReceivable: balances.filter((b) => b > 0).reduce((s, b) => s + b, 0),
    totalPayable: balances.filter((b) => b < 0).reduce((s, b) => s - b, 0),
    peopleOwing: balances.filter((b) => b > 0).length,
    overdueCount: overdue.length,
    overdueAmount: overdue.reduce((s, e) => s + e.amount, 0),
    aging: agingBuckets(entries, asOf),
    expectedThisWeek: expectedInflow(entries, 7, asOf),
    recoveredThisMonth: recoveryThisMonth(entries, asOf),
    topDebtors: topDebtors(entries, parties).map((row) => ({
      name: row.party.name,
      amount: row.balance,
    })),
    monthlyIncome: monthly.income,
    monthlyExpense: monthly.expense,
  };
}

/**
 * The offline narration. Same facts the Claude endpoint is given, phrased
 * locally — this is what renders when no backend is configured, and the
 * fallback whenever the request fails.
 */
export function describeInsights(s: InsightSummary): string[] {
  const money = (n: number) => formatMoney(n, s.currency);
  const lines: string[] = [];

  if (s.totalReceivable > 0) {
    lines.push(
      `You have ${money(s.totalReceivable)} pending from ${s.peopleOwing} ${
        s.peopleOwing === 1 ? 'person' : 'people'
      }.`,
    );
  }

  const stale = s.aging.d30 + s.aging.d60 + s.aging.d90plus;
  if (stale > 0) {
    lines.push(`${money(stale)} has been pending for more than 30 days.`);
  }

  if (s.overdueCount > 0) {
    lines.push(
      `${s.overdueCount} ${s.overdueCount === 1 ? 'payment is' : 'payments are'} past their due date, worth ${money(s.overdueAmount)}.`,
    );
  }

  if (s.expectedThisWeek > 0) {
    lines.push(
      `Based on due dates, you can expect about ${money(s.expectedThisWeek)} to come in this week.`,
    );
  }

  if (s.recoveredThisMonth > 0) {
    lines.push(`You've recovered ${money(s.recoveredThisMonth)} this month.`);
  }

  if (s.topDebtors.length > 0) {
    const top = s.topDebtors[0];
    lines.push(`${top.name} has the largest outstanding balance at ${money(top.amount)}.`);
  }

  if (s.totalPayable > 0) {
    lines.push(`You owe ${money(s.totalPayable)} in total.`);
  }

  if (!lines.length) {
    lines.push('No khata activity yet — add a person and record what you gave or received.');
  }

  return lines;
}
