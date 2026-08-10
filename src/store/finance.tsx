import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';

import { monthKey, uid } from '@/src/lib/format';
import { cancelReminders, pushLocalNotification } from '@/src/lib/notifications';
import { useAuth } from '@/src/store/auth';
import { defaultCategories } from '@/src/store/defaults';
import type {
  AppNotification,
  Category,
  Invoice,
  InvoiceStatus,
  LedgerEntry,
  Party,
  Transaction,
  Wallet,
} from '@/src/types';

type FinanceData = {
  wallets: Wallet[];
  categories: Category[];
  transactions: Transaction[];
  invoices: Invoice[];
  parties: Party[];
  ledgerEntries: LedgerEntry[];
  notifications: AppNotification[];
  notificationsEnabled: boolean;
  /** Timestamp of the last overdue sweep, so reopening doesn't re-notify. */
  lastSweepAt?: string;
};

const EMPTY: FinanceData = {
  wallets: [],
  categories: [],
  transactions: [],
  invoices: [],
  parties: [],
  ledgerEntries: [],
  notifications: [],
  notificationsEnabled: true,
};

type FinanceValue = FinanceData & {
  hydrated: boolean;
  addWallet: (input: Omit<Wallet, 'id'>) => Wallet;
  updateWallet: (id: string, patch: Partial<Wallet>) => void;
  removeWallet: (id: string) => void;
  addCategory: (input: Omit<Category, 'id'>) => Category;
  updateCategory: (id: string, patch: Partial<Category>) => void;
  removeCategory: (id: string) => void;
  addTransaction: (input: Omit<Transaction, 'id' | 'createdAt'>) => Transaction;
  updateTransaction: (id: string, patch: Partial<Transaction>) => void;
  removeTransaction: (id: string) => void;
  addInvoice: (
    input: Omit<Invoice, 'id' | 'createdAt' | 'number'> & { number?: string },
  ) => Invoice;
  updateInvoice: (id: string, patch: Partial<Invoice>) => void;
  setInvoiceStatus: (id: string, status: InvoiceStatus) => void;
  removeInvoice: (id: string) => void;
  addParty: (input: Omit<Party, 'id' | 'createdAt'>) => Party;
  updateParty: (id: string, patch: Partial<Party>) => void;
  removeParty: (id: string) => void;
  addLedgerEntry: (input: Omit<LedgerEntry, 'id' | 'createdAt' | 'settled'>) => LedgerEntry;
  updateLedgerEntry: (id: string, patch: Partial<LedgerEntry>) => void;
  removeLedgerEntry: (id: string) => void;
  settleEntry: (id: string) => void;
  markSwept: () => void;
  notify: (input: Omit<AppNotification, 'id' | 'date' | 'read'>) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  clearNotifications: () => void;
  setNotificationsEnabled: (enabled: boolean) => void;
  seedDefaults: () => void;
  resetAll: () => void;
};

const FinanceContext = createContext<FinanceValue | null>(null);

const keyFor = (userId: string) => `ledgerly.data.${userId}`;

export function FinanceProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const userId = user?.id ?? null;

  const [data, setData] = useState<FinanceData>(EMPTY);
  const [hydrated, setHydrated] = useState(false);
  /** Guards the save effect so hydration never overwrites stored data. */
  const loadedFor = useRef<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    if (!userId) {
      setData(EMPTY);
      setHydrated(false);
      loadedFor.current = null;
      return;
    }

    setHydrated(false);
    AsyncStorage.getItem(keyFor(userId)).then((raw) => {
      if (cancelled) return;
      let next = EMPTY;
      if (raw) {
        try {
          next = { ...EMPTY, ...(JSON.parse(raw) as Partial<FinanceData>) };
        } catch {
          next = EMPTY;
        }
      }
      setData(next);
      loadedFor.current = userId;
      setHydrated(true);
    });

    return () => {
      cancelled = true;
    };
  }, [userId]);

  useEffect(() => {
    if (!userId || loadedFor.current !== userId) return;
    AsyncStorage.setItem(keyFor(userId), JSON.stringify(data)).catch(() => {});
  }, [data, userId]);

  const patch = useCallback((fn: (prev: FinanceData) => FinanceData) => setData(fn), []);

  const notify = useCallback<FinanceValue['notify']>(
    (input) => {
      const entry: AppNotification = {
        ...input,
        id: uid('ntf'),
        date: new Date().toISOString(),
        read: false,
      };
      patch((prev) => {
        if (prev.notificationsEnabled) {
          pushLocalNotification(entry.title, entry.body).catch(() => {});
        }
        return {
          ...prev,
          notifications: [entry, ...prev.notifications].slice(0, 60),
        };
      });
    },
    [patch],
  );

  const value = useMemo<FinanceValue>(() => {
    return {
      ...data,
      hydrated,

      addWallet: (input) => {
        const wallet: Wallet = { ...input, id: uid('wal') };
        patch((prev) => ({ ...prev, wallets: [...prev.wallets, wallet] }));
        return wallet;
      },
      updateWallet: (id, walletPatch) =>
        patch((prev) => ({
          ...prev,
          wallets: prev.wallets.map((w) => (w.id === id ? { ...w, ...walletPatch } : w)),
        })),
      removeWallet: (id) =>
        patch((prev) => ({
          ...prev,
          wallets: prev.wallets.filter((w) => w.id !== id),
          transactions: prev.transactions.filter((t) => t.walletId !== id),
        })),

      addCategory: (input) => {
        const category: Category = { ...input, id: uid('cat') };
        patch((prev) => ({
          ...prev,
          categories: [...prev.categories, category],
        }));
        return category;
      },
      updateCategory: (id, categoryPatch) =>
        patch((prev) => ({
          ...prev,
          categories: prev.categories.map((c) => (c.id === id ? { ...c, ...categoryPatch } : c)),
        })),
      removeCategory: (id) =>
        patch((prev) => ({
          ...prev,
          categories: prev.categories.filter((c) => c.id !== id),
          transactions: prev.transactions.filter((t) => t.categoryId !== id),
        })),

      addTransaction: (input) => {
        const tx: Transaction = {
          ...input,
          id: uid('txn'),
          createdAt: new Date().toISOString(),
        };
        patch((prev) => ({
          ...prev,
          transactions: [tx, ...prev.transactions],
        }));
        return tx;
      },
      updateTransaction: (id, txPatch) =>
        patch((prev) => ({
          ...prev,
          transactions: prev.transactions.map((t) => (t.id === id ? { ...t, ...txPatch } : t)),
        })),
      removeTransaction: (id) =>
        patch((prev) => ({
          ...prev,
          transactions: prev.transactions.filter((t) => t.id !== id),
        })),

      addInvoice: (input) => {
        const invoice: Invoice = {
          ...input,
          number: input.number ?? nextInvoiceNumber(data.invoices),
          id: uid('inv'),
          createdAt: new Date().toISOString(),
        };
        patch((prev) => ({ ...prev, invoices: [invoice, ...prev.invoices] }));
        return invoice;
      },
      updateInvoice: (id, invoicePatch) =>
        patch((prev) => ({
          ...prev,
          invoices: prev.invoices.map((i) => (i.id === id ? { ...i, ...invoicePatch } : i)),
        })),
      setInvoiceStatus: (id, status) =>
        patch((prev) => ({
          ...prev,
          invoices: prev.invoices.map((i) => (i.id === id ? { ...i, status } : i)),
        })),
      removeInvoice: (id) =>
        patch((prev) => ({
          ...prev,
          invoices: prev.invoices.filter((i) => i.id !== id),
        })),

      addParty: (input) => {
        const party: Party = {
          ...input,
          id: uid('pty'),
          createdAt: new Date().toISOString(),
        };
        patch((prev) => ({ ...prev, parties: [...prev.parties, party] }));
        return party;
      },
      updateParty: (id, partyPatch) =>
        patch((prev) => ({
          ...prev,
          parties: prev.parties.map((p) => (p.id === id ? { ...p, ...partyPatch } : p)),
        })),
      removeParty: (id) =>
        patch((prev) => {
          // Cancel any reminders owned by this party's entries before dropping them.
          for (const entry of prev.ledgerEntries) {
            if (entry.partyId === id) cancelReminders(entry.reminderIds).catch(() => {});
          }
          return {
            ...prev,
            parties: prev.parties.filter((p) => p.id !== id),
            ledgerEntries: prev.ledgerEntries.filter((e) => e.partyId !== id),
          };
        }),

      addLedgerEntry: (input) => {
        const entry: LedgerEntry = {
          ...input,
          id: uid('led'),
          settled: false,
          createdAt: new Date().toISOString(),
        };
        patch((prev) => ({
          ...prev,
          ledgerEntries: [entry, ...prev.ledgerEntries],
        }));
        return entry;
      },
      updateLedgerEntry: (id, entryPatch) =>
        patch((prev) => ({
          ...prev,
          ledgerEntries: prev.ledgerEntries.map((e) => (e.id === id ? { ...e, ...entryPatch } : e)),
        })),
      removeLedgerEntry: (id) =>
        patch((prev) => {
          const entry = prev.ledgerEntries.find((e) => e.id === id);
          if (entry) cancelReminders(entry.reminderIds).catch(() => {});
          return {
            ...prev,
            ledgerEntries: prev.ledgerEntries.filter((e) => e.id !== id),
          };
        }),
      settleEntry: (id) =>
        patch((prev) => ({
          ...prev,
          ledgerEntries: prev.ledgerEntries.map((e) => {
            if (e.id !== id) return e;
            cancelReminders(e.reminderIds).catch(() => {});
            return {
              ...e,
              settled: true,
              settledAt: new Date().toISOString(),
              reminderIds: [],
            };
          }),
        })),

      markSwept: () => patch((prev) => ({ ...prev, lastSweepAt: new Date().toISOString() })),

      notify,
      markNotificationRead: (id) =>
        patch((prev) => ({
          ...prev,
          notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
        })),
      markAllNotificationsRead: () =>
        patch((prev) => ({
          ...prev,
          notifications: prev.notifications.map((n) => ({ ...n, read: true })),
        })),
      clearNotifications: () => patch((prev) => ({ ...prev, notifications: [] })),
      setNotificationsEnabled: (enabled) =>
        patch((prev) => ({ ...prev, notificationsEnabled: enabled })),

      seedDefaults: () =>
        patch((prev) =>
          prev.categories.length ? prev : { ...prev, categories: defaultCategories() },
        ),
      resetAll: () => setData(EMPTY),
    };
  }, [data, hydrated, notify, patch]);

  return <FinanceContext.Provider value={value}>{children}</FinanceContext.Provider>;
}

export function useFinance() {
  const ctx = useContext(FinanceContext);
  if (!ctx) throw new Error('useFinance must be used inside <FinanceProvider>');
  return ctx;
}

function nextInvoiceNumber(invoices: Invoice[]) {
  const year = new Date().getFullYear();
  const seq = invoices.filter((i) => i.number.includes(String(year))).length + 1;
  return `INV-${year}-${String(seq).padStart(3, '0')}`;
}

/* -------------------------------------------------------------------------- */
/* Derived selectors                                                           */
/* -------------------------------------------------------------------------- */

export function walletBalance(wallet: Wallet, transactions: Transaction[]) {
  return transactions
    .filter((t) => t.walletId === wallet.id)
    .reduce((sum, t) => sum + (t.kind === 'income' ? t.amount : -t.amount), wallet.openingBalance);
}

export function totalBalance(wallets: Wallet[], transactions: Transaction[]) {
  return wallets.reduce((sum, w) => sum + walletBalance(w, transactions), 0);
}

export function monthTotals(transactions: Transaction[], key: string) {
  return transactions.reduce(
    (acc, t) => {
      if (monthKey(t.date) !== key) return acc;
      if (t.kind === 'income') acc.income += t.amount;
      else acc.expense += t.amount;
      return acc;
    },
    { income: 0, expense: 0 },
  );
}

/** Chronological income/expense totals for the last `count` months, oldest first. */
export function monthlySeries(transactions: Transaction[], count = 6) {
  const now = new Date();
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (count - 1 - i), 1);
    const key = monthKey(d);
    return { key, ...monthTotals(transactions, key) };
  });
}

export function categoryBreakdown(
  transactions: Transaction[],
  categories: Category[],
  kind: 'income' | 'expense',
  key?: string,
) {
  const totals = new Map<string, number>();
  for (const t of transactions) {
    if (t.kind !== kind) continue;
    if (key && monthKey(t.date) !== key) continue;
    totals.set(t.categoryId, (totals.get(t.categoryId) ?? 0) + t.amount);
  }

  return [...totals.entries()]
    .map(([categoryId, amount]) => {
      const category = categories.find((c) => c.id === categoryId);
      return {
        categoryId,
        amount,
        name: category?.name ?? 'Uncategorized',
        color: category?.color ?? '#9AA0BC',
        icon: category?.icon ?? 'ellipse-outline',
        budget: category?.budget,
      };
    })
    .sort((a, b) => b.amount - a.amount);
}

/* -------------------------------------------------------------------------- */
/* Khata selectors                                                             */
/* -------------------------------------------------------------------------- */

/** Positive = they owe you. Negative = you owe them. Settled entries drop out. */
export function partyBalance(partyId: string, entries: LedgerEntry[]) {
  return entries
    .filter((e) => e.partyId === partyId && !e.settled)
    .reduce((sum, e) => sum + (e.direction === 'gave' ? e.amount : -e.amount), 0);
}

export function khataTotals(parties: Party[], entries: LedgerEntry[]) {
  return parties.reduce(
    (acc, party) => {
      const balance = partyBalance(party.id, entries);
      if (balance > 0) acc.willGet += balance;
      else if (balance < 0) acc.willGive += -balance;
      acc.net = acc.willGet - acc.willGive;
      return acc;
    },
    { willGet: 0, willGive: 0, net: 0 },
  );
}

/** Unsettled entries whose due date has passed, most overdue first. */
export function overdueEntries(entries: LedgerEntry[], asOf = new Date()) {
  return entries
    .filter((e) => !e.settled && e.dueDate && new Date(e.dueDate).getTime() < asOf.getTime())
    .sort((a, b) => new Date(a.dueDate!).getTime() - new Date(b.dueDate!).getTime());
}

/** Unsettled receivables due within the next `days`, soonest first. */
export function upcomingDue(entries: LedgerEntry[], days = 7, asOf = new Date()) {
  const horizon = asOf.getTime() + days * 86_400_000;
  return entries
    .filter((e) => {
      if (e.settled || !e.dueDate) return false;
      const due = new Date(e.dueDate).getTime();
      return due >= asOf.getTime() && due <= horizon;
    })
    .sort((a, b) => new Date(a.dueDate!).getTime() - new Date(b.dueDate!).getTime());
}

export function invoiceTotals(invoice: Invoice) {
  const subtotal = invoice.items.reduce((s, i) => s + i.quantity * i.unitPrice, 0);
  const tax = subtotal * (invoice.taxRate / 100);
  return { subtotal, tax, total: subtotal + tax };
}
