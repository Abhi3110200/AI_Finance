export type WalletKind = 'cash' | 'bank' | 'credit' | 'mobile';

export type Wallet = {
  id: string;
  name: string;
  kind: WalletKind;
  /** Starting balance; the live balance folds in every transaction. */
  openingBalance: number;
  color: string;
  /** Last 4 digits / phone tail, purely cosmetic. */
  reference?: string;
  archived?: boolean;
};

export type CategoryKind = 'income' | 'expense';

export type Category = {
  id: string;
  name: string;
  kind: CategoryKind;
  icon: string;
  color: string;
  /** Optional monthly spend target, used by the reports screen. */
  budget?: number;
};

export type Transaction = {
  id: string;
  kind: CategoryKind;
  amount: number;
  walletId: string;
  categoryId: string;
  note?: string;
  /** ISO-8601 timestamp. */
  date: string;
  createdAt: string;
};

export type InvoiceStatus = 'draft' | 'sent' | 'paid' | 'overdue';

export type InvoiceItem = {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
};

export type Invoice = {
  id: string;
  number: string;
  clientName: string;
  clientEmail?: string;
  issueDate: string;
  dueDate: string;
  status: InvoiceStatus;
  items: InvoiceItem[];
  taxRate: number;
  notes?: string;
  createdAt: string;
};

/* -------------------------------------------------------------------------- */
/* Khata (udhaar ledger)                                                       */
/* -------------------------------------------------------------------------- */

/** A person or shop you lend to / borrow from. */
export type Party = {
  id: string;
  name: string;
  phone?: string;
  email?: string;
  note?: string;
  color: string;
  createdAt: string;
};

/** 'gave' = you gave money out (they owe you). 'got' = you received money. */
export type LedgerDirection = 'gave' | 'got';

export type LedgerEntry = {
  id: string;
  partyId: string;
  direction: LedgerDirection;
  amount: number;
  note?: string;
  categoryId?: string;
  /** Receipt photo picked with expo-image-picker (local file URI). */
  receiptUri?: string;
  date: string;
  dueDate?: string;
  settled: boolean;
  settledAt?: string;
  createdAt: string;
  /** Scheduled notification ids, cancelled when the entry is settled or deleted. */
  reminderIds?: string[];
};

export type AppNotification = {
  id: string;
  title: string;
  body: string;
  /** Drives the icon + accent color in the notification list. */
  kind: 'transaction' | 'invoice' | 'budget' | 'khata' | 'system';
  date: string;
  read: boolean;
};

export type User = {
  id: string;
  name: string;
  email: string;
  currency: string;
  /** Set once the onboarding flow has been completed. */
  onboarded: boolean;
  createdAt: string;
};
