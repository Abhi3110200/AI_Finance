import { uid } from '@/src/lib/format';
import { swatches } from '@/src/theme/tokens';
import type { Category, Wallet, WalletKind } from '@/src/types';

export const WALLET_KINDS: {
  kind: WalletKind;
  label: string;
  icon: 'cash-outline' | 'business-outline' | 'card-outline' | 'phone-portrait-outline';
  color: string;
  hint: string;
}[] = [
  { kind: 'cash', label: 'Cash', icon: 'cash-outline', color: '#00C48C', hint: 'Notes and coins on hand' },
  { kind: 'bank', label: 'Bank', icon: 'business-outline', color: '#4E9BFF', hint: 'Checking or savings account' },
  { kind: 'credit', label: 'Credit', icon: 'card-outline', color: '#FF5C7A', hint: 'Credit card or line of credit' },
  { kind: 'mobile', label: 'Mobile money', icon: 'phone-portrait-outline', color: '#FFAF38', hint: 'M-Pesa, MoMo, wallets' },
];

export function walletMeta(kind: WalletKind) {
  return WALLET_KINDS.find((w) => w.kind === kind) ?? WALLET_KINDS[0];
}

/**
 * Categories every new account starts with; fully editable afterwards.
 *
 * Colors are drawn from the validated categorical palette in fixed order —
 * income and expense each walk the order independently so the two sets that
 * appear together in a chart stay maximally separated.
 */
export function defaultCategories(): Category[] {
  const income: Omit<Category, 'id' | 'color'>[] = [
    { name: 'Salary', kind: 'income', icon: 'briefcase-outline' },
    { name: 'Freelance', kind: 'income', icon: 'laptop-outline' },
    { name: 'Investments', kind: 'income', icon: 'trending-up-outline' },
    { name: 'Gifts', kind: 'income', icon: 'gift-outline' },
  ];

  const expense: (Omit<Category, 'id' | 'color'> & { budget: number })[] = [
    { name: 'Groceries', kind: 'expense', icon: 'cart-outline', budget: 500 },
    { name: 'Rent', kind: 'expense', icon: 'home-outline', budget: 1200 },
    { name: 'Transport', kind: 'expense', icon: 'car-outline', budget: 200 },
    { name: 'Dining', kind: 'expense', icon: 'restaurant-outline', budget: 250 },
    { name: 'Utilities', kind: 'expense', icon: 'flash-outline', budget: 180 },
    { name: 'Health', kind: 'expense', icon: 'fitness-outline', budget: 120 },
    { name: 'Shopping', kind: 'expense', icon: 'bag-handle-outline', budget: 300 },
    { name: 'Subscriptions', kind: 'expense', icon: 'repeat-outline', budget: 60 },
  ];

  const paint = <T extends Omit<Category, 'id' | 'color'>>(list: T[]) =>
    list.map((c, i) => ({
      ...c,
      id: uid('cat'),
      color: swatches[i % swatches.length],
    }));

  return [...paint(income), ...paint(expense)];
}

export function makeWallet(kind: WalletKind, name: string, openingBalance: number): Wallet {
  return {
    id: uid('wal'),
    kind,
    name,
    openingBalance,
    color: walletMeta(kind).color,
  };
}

/** Icons offered when creating a category. */
export const CATEGORY_ICONS = [
  'cart-outline',
  'home-outline',
  'car-outline',
  'restaurant-outline',
  'flash-outline',
  'fitness-outline',
  'bag-handle-outline',
  'repeat-outline',
  'briefcase-outline',
  'laptop-outline',
  'trending-up-outline',
  'gift-outline',
  'airplane-outline',
  'school-outline',
  'paw-outline',
  'game-controller-outline',
  'shirt-outline',
  'medkit-outline',
] as const;
