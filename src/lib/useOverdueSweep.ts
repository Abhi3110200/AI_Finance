import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';

import { formatMoney } from '@/src/lib/format';
import { useAuth } from '@/src/store/auth';
import { overdueEntries, useFinance } from '@/src/store/finance';

/**
 * Posts one in-app notification per newly-overdue ledger entry when the screen
 * gains focus.
 *
 * De-duplication is by `lastSweepAt`: an entry only counts as *newly* overdue if
 * its due date passed since the previous sweep, so reopening the app doesn't
 * re-announce the same debts. Entries that were already overdue before the
 * first-ever sweep are announced once, then never again.
 */
export function useOverdueSweep() {
  const { user } = useAuth();
  const { ledgerEntries, parties, lastSweepAt, notify, markSwept, hydrated } = useFinance();
  const currency = user?.currency ?? 'USD';

  useFocusEffect(
    useCallback(() => {
      if (!hydrated) return;

      const now = new Date();
      const since = lastSweepAt ? new Date(lastSweepAt).getTime() : 0;
      const fresh = overdueEntries(ledgerEntries, now).filter(
        (entry) => new Date(entry.dueDate!).getTime() > since,
      );

      if (!fresh.length) return;

      for (const entry of fresh) {
        const party = parties.find((p) => p.id === entry.partyId);
        const owed = entry.direction === 'gave';
        notify({
          kind: 'khata',
          title: owed ? 'Payment overdue' : 'You owe a payment',
          body: owed
            ? `${party?.name ?? 'Someone'} still owes you ${formatMoney(entry.amount, currency)}.`
            : `You still owe ${party?.name ?? 'someone'} ${formatMoney(entry.amount, currency)}.`,
        });
      }

      markSwept();
      // `notify` and `markSwept` are stable store callbacks; re-running on every
      // ledger edit would double-announce, so the sweep keys off focus + data.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [hydrated, ledgerEntries, parties, lastSweepAt, currency]),
  );
}
