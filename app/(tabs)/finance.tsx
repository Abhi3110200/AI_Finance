import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, SectionList, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Header } from '@/src/components/Screen';
import { Card, Chip, EmptyState, Field, IconBubble, Txt } from '@/src/components/ui';
import { formatDayGroup, formatMoney, formatSigned, monthKey } from '@/src/lib/format';
import { useAuth } from '@/src/store/auth';
import { monthTotals, useFinance } from '@/src/store/finance';
import { useTheme } from '@/src/theme/ThemeProvider';
import type { Transaction } from '@/src/types';

type Filter = 'all' | 'income' | 'expense';

export default function Transactions() {
  const { colors, spacing } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user } = useAuth();
  const { transactions, categories, wallets, removeTransaction } = useFinance();

  const currency = user?.currency ?? 'USD';
  const [filter, setFilter] = useState<Filter>('all');
  const [walletId, setWalletId] = useState<string | null>(null);
  const [query, setQuery] = useState('');

  const totals = useMemo(() => monthTotals(transactions, monthKey(new Date())), [transactions]);

  const sections = useMemo(() => {
    const needle = query.trim().toLowerCase();

    const filtered = transactions.filter((t) => {
      if (filter !== 'all' && t.kind !== filter) return false;
      if (walletId && t.walletId !== walletId) return false;
      if (!needle) return true;

      const category = categories.find((c) => c.id === t.categoryId)?.name ?? '';
      return (
        category.toLowerCase().includes(needle) ||
        (t.note ?? '').toLowerCase().includes(needle) ||
        String(t.amount).includes(needle)
      );
    });

    const groups = new Map<string, Transaction[]>();
    for (const t of [...filtered].sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
    )) {
      const key = t.date.slice(0, 10);
      groups.set(key, [...(groups.get(key) ?? []), t]);
    }

    return [...groups.entries()].map(([day, data]) => ({
      title: formatDayGroup(day),
      total: data.reduce((s, t) => s + (t.kind === 'income' ? t.amount : -t.amount), 0),
      data,
    }));
  }, [transactions, categories, filter, walletId, query]);

  const confirmDelete = (tx: Transaction) => {
    Alert.alert('Delete transaction?', 'This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => removeTransaction(tx.id),
      },
    ]);
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={{ paddingHorizontal: spacing.lg }}>
        <Header
          title="Activity"
          subtitle={`${formatMoney(totals.income, currency, { compact: true })} in · ${formatMoney(
            totals.expense,
            currency,
            { compact: true },
          )} out this month`}
          action="add"
          actionLabel="Add transaction"
          onAction={() => router.push('/transaction/new')}
        />

        <Field
          icon="search-outline"
          placeholder="Search category, note or amount"
          value={query}
          onChangeText={setQuery}
        />

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8, paddingVertical: spacing.md }}>
          {(['all', 'income', 'expense'] as Filter[]).map((f) => (
            <Chip
              key={f}
              label={f === 'all' ? 'All' : f === 'income' ? 'Income' : 'Expenses'}
              selected={filter === f}
              color={f === 'income' ? colors.income : f === 'expense' ? colors.expense : undefined}
              onPress={() => setFilter(f)}
            />
          ))}
          <View
            style={{
              width: 1,
              backgroundColor: colors.border,
              marginHorizontal: 4,
            }}
          />
          {wallets.map((w) => (
            <Chip
              key={w.id}
              label={w.name}
              color={w.color}
              selected={walletId === w.id}
              onPress={() => setWalletId(walletId === w.id ? null : w.id)}
            />
          ))}
        </ScrollView>
      </View>

      <SectionList
        sections={sections}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{
          paddingHorizontal: spacing.lg,
          paddingBottom: insets.bottom + 40,
          gap: 2,
        }}
        showsVerticalScrollIndicator={false}
        stickySectionHeadersEnabled={false}
        ListEmptyComponent={
          <Card>
            <EmptyState
              icon="search-outline"
              title={transactions.length ? 'No matches' : 'No transactions yet'}
              subtitle={
                transactions.length
                  ? 'Try a different filter or search term.'
                  : 'Record income and expenses to build your history.'
              }
              actionLabel="Add transaction"
              onAction={() => router.push('/transaction/new')}
            />
          </Card>
        }
        renderSectionHeader={({ section }) => (
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              paddingTop: spacing.lg,
              paddingBottom: spacing.sm,
            }}>
            <Txt variant="label" tone="muted">
              {section.title}
            </Txt>
            <Txt
              variant="label"
              numeric
              style={{
                color: section.total >= 0 ? colors.income : colors.expense,
              }}>
              {section.total >= 0 ? '+' : '−'}
              {formatMoney(Math.abs(section.total), currency)}
            </Txt>
          </View>
        )}
        renderItem={({ item }) => {
          const category = categories.find((c) => c.id === item.categoryId);
          const wallet = wallets.find((w) => w.id === item.walletId);
          const accent = item.kind === 'income' ? colors.income : colors.expense;

          return (
            <Pressable onLongPress={() => confirmDelete(item)} delayLongPress={350}>
              <Card
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: spacing.md,
                  marginBottom: spacing.sm,
                }}>
                <IconBubble
                  icon={(category?.icon ?? 'ellipse-outline') as never}
                  color={category?.color ?? accent}
                />
                <View style={{ flex: 1 }}>
                  <Txt variant="body" numberOfLines={1}>
                    {category?.name ?? 'Uncategorized'}
                  </Txt>
                  <Txt variant="caption" tone="faint" numberOfLines={1}>
                    {item.note?.trim() ? item.note : (wallet?.name ?? 'Wallet')}
                  </Txt>
                </View>
                <Txt variant="body" numeric style={{ color: accent, fontWeight: '700' }}>
                  {formatSigned(item.amount, item.kind, currency)}
                </Txt>
              </Card>
            </Pressable>
          );
        }}
      />
    </View>
  );
}
