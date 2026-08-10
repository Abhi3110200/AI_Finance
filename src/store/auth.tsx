import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import { uid } from '@/src/lib/format';
import type { User } from '@/src/types';

/**
 * On-device account store.
 *
 * There is no backend in this project, so accounts live in AsyncStorage and the
 * "password hash" is a reversible digest — enough to keep credentials out of
 * plain sight in the local database, but NOT real authentication. Swap
 * `digest()` and the account lookups for API calls when a server exists.
 */

const ACCOUNTS_KEY = 'ledgerly.accounts';
const SESSION_KEY = 'ledgerly.session';

type Account = { user: User; passwordHash: string };

type AuthValue = {
  user: User | null;
  hydrated: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (name: string, email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  updateUser: (patch: Partial<User>) => Promise<void>;
};

const AuthContext = createContext<AuthValue | null>(null);

function digest(input: string) {
  let h = 5381;
  for (let i = 0; i < input.length; i++) h = ((h << 5) + h + input.charCodeAt(i)) | 0;
  return `v1$${(h >>> 0).toString(16)}$${input.length}`;
}

async function readAccounts(): Promise<Account[]> {
  const raw = await AsyncStorage.getItem(ACCOUNTS_KEY);
  if (!raw) return [];
  try {
    return JSON.parse(raw) as Account[];
  } catch {
    return [];
  }
}

async function writeAccounts(accounts: Account[]) {
  await AsyncStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    (async () => {
      const [sessionId, accounts] = await Promise.all([
        AsyncStorage.getItem(SESSION_KEY),
        readAccounts(),
      ]);
      const match = accounts.find((a) => a.user.id === sessionId);
      setUser(match?.user ?? null);
      setHydrated(true);
    })();
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    const accounts = await readAccounts();
    const normalized = email.trim().toLowerCase();
    const account = accounts.find((a) => a.user.email === normalized);
    if (!account) throw new Error('No account found for that email.');
    if (account.passwordHash !== digest(password)) throw new Error('Incorrect password.');

    await AsyncStorage.setItem(SESSION_KEY, account.user.id);
    setUser(account.user);
  }, []);

  const signUp = useCallback(async (name: string, email: string, password: string) => {
    const accounts = await readAccounts();
    const normalized = email.trim().toLowerCase();
    if (accounts.some((a) => a.user.email === normalized)) {
      throw new Error('An account with that email already exists.');
    }

    const newUser: User = {
      id: uid('usr'),
      name: name.trim(),
      email: normalized,
      currency: 'USD',
      onboarded: false,
      createdAt: new Date().toISOString(),
    };

    await writeAccounts([...accounts, { user: newUser, passwordHash: digest(password) }]);
    await AsyncStorage.setItem(SESSION_KEY, newUser.id);
    setUser(newUser);
  }, []);

  const signOut = useCallback(async () => {
    await AsyncStorage.removeItem(SESSION_KEY);
    setUser(null);
  }, []);

  const updateUser = useCallback(
    async (patch: Partial<User>) => {
      if (!user) return;
      const next = { ...user, ...patch };
      const accounts = await readAccounts();
      await writeAccounts(accounts.map((a) => (a.user.id === next.id ? { ...a, user: next } : a)));
      setUser(next);
    },
    [user],
  );

  const value = useMemo(
    () => ({ user, hydrated, signIn, signUp, signOut, updateUser }),
    [user, hydrated, signIn, signUp, signOut, updateUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
