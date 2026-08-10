import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';

import { Avatar, ListRow } from '@/src/components/display';
import { Header, Screen } from '@/src/components/Screen';
import {
  Badge,
  Button,
  Card,
  Chip,
  EmptyState,
  Field,
  IconBubble,
  Txt,
  withAlpha,
} from '@/src/components/ui';
import { formatMoney, formatRelative } from '@/src/lib/format';
import { useOverdueSweep } from '@/src/lib/useOverdueSweep';
import { useAuth } from '@/src/store/auth';
import { khataTotals, overdueEntries, partyBalance, useFinance } from '@/src/store/finance';
import { useTheme } from '@/src/theme/ThemeProvider';

type Filter = 'all' | 'receivable' | 'payable' | 'settled';

export default function Khata() {
  const { colors, spacing } = useTheme();
  const router = useRouter();
  const { user } = useAuth();
  const { parties, ledgerEntries } = useFinance();
  const currency = user?.currency ?? 'USD';

  useOverdueSweep();

  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');

  const totals = useMemo(() => khataTotals(parties, ledgerEntries), [parties, ledgerEntries]);
  const overdue = useMemo(() => overdueEntries(ledgerEntries), [ledgerEntries]);

  const rows = useMemo(() => {
    const needle = query.trim().toLowerCase();

    return parties
      .map((party) => ({
        party,
        balance: partyBalance(party.id, ledgerEntries),
        overdueCount: overdue.filter((e) => e.partyId === party.id).length,
        lastActivity: ledgerEntries
          .filter((e) => e.partyId === party.id)
          .map((e) => e.date)
          .sort()
          .at(-1),
      }))
      .filter((row) => {
        if (needle && !row.party.name.toLowerCase().includes(needle)) return false;
        if (filter === 'receivable') return row.balance > 0;
        if (filter === 'payable') return row.balance < 0;
        if (filter === 'settled') return row.balance === 0;
        return true;
      })
      .sort((a, b) => {
        if (a.overdueCount !== b.overdueCount) return b.overdueCount - a.overdueCount;
        return Math.abs(b.balance) - Math.abs(a.balance);
      });
  }, [parties, ledgerEntries, overdue, filter, query]);

  const owingCount = parties.filter((p) => partyBalance(p.id, ledgerEntries) !== 0).length;

  return (
    <Screen
      header={
        <Header
          title="Khata"
          subtitle={`${owingCount} open · ${overdue.length} overdue`}
          action="add"
          actionLabel="Add person"
          onAction={() => router.push('/party/new')}
        />
      }>
      {/* Summary */}
      <Card style={{ gap: spacing.md, marginBottom: spacing.lg }}>
        <View style={{ flexDirection: 'row' }}>
          <View style={{ flex: 1, gap: 2 }}>
            <Txt variant="caption" tone="muted">
              You will receive
            </Txt>
            <Txt variant="title" numeric style={{ color: colors.income }}>
              {formatMoney(totals.willGet, currency)}
            </Txt>
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Txt variant="caption" tone="muted">
              You will pay
            </Txt>
            <Txt variant="title" numeric style={{ color: colors.expense }}>
              {formatMoney(totals.willGive, currency)}
            </Txt>
          </View>
        </View>

        <View style={{ height: 1, backgroundColor: colors.border }} />

        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Txt variant="body" tone="muted" style={{ flex: 1 }}>
            Net balance
          </Txt>
          <Txt
            variant="heading"
            numeric
            style={{ color: totals.net >= 0 ? colors.income : colors.expense }}>
            {formatMoney(totals.net, currency)}
          </Txt>
        </View>

        <Button
          title="Quick add entry"
          icon="flash-outline"
          size="md"
          onPress={() => router.push('/ledger/new')}
        />
      </Card>

      {/* Overdue */}
      {overdue.length > 0 ? (
        <Card
          style={{
            gap: spacing.md,
            marginBottom: spacing.lg,
            borderColor: colors.warning,
            borderWidth: 1.5,
            backgroundColor: withAlpha(colors.warning, 0.06),
          }}>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: spacing.md,
            }}>
            <IconBubble icon="alarm-outline" color={colors.warning} size={38} />
            <View style={{ flex: 1 }}>
              <Txt variant="body">
                {overdue.length} overdue payment
                {overdue.length === 1 ? '' : 's'}
              </Txt>
              <Txt variant="caption" tone="muted" numeric>
                {formatMoney(
                  overdue.reduce((s, e) => s + (e.direction === 'gave' ? e.amount : 0), 0),
                  currency,
                  { compact: true },
                )}{' '}
                still to collect
              </Txt>
            </View>
          </View>
        </Card>
      ) : null}

      <Field
        icon="search-outline"
        placeholder="Search people"
        value={query}
        onChangeText={setQuery}
      />

      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: 8,
          marginVertical: spacing.lg,
        }}>
        {(['all', 'receivable', 'payable', 'settled'] as Filter[]).map((f) => (
          <Chip
            key={f}
            label={
              f === 'all'
                ? 'All'
                : f === 'receivable'
                  ? 'They owe'
                  : f === 'payable'
                    ? 'You owe'
                    : 'Settled'
            }
            selected={filter === f}
            color={
              f === 'receivable' ? colors.income : f === 'payable' ? colors.expense : undefined
            }
            onPress={() => setFilter(f)}
          />
        ))}
      </View>

      {rows.length === 0 ? (
        <Card>
          <EmptyState
            icon="people-outline"
            title={parties.length ? 'No matches' : 'No khata yet'}
            subtitle={
              parties.length
                ? 'Try a different filter or search term.'
                : 'Add the people you lend to or borrow from, and track every rupee both ways.'
            }
            actionLabel="Add person"
            onAction={() => router.push('/party/new')}
          />
        </Card>
      ) : (
        <View style={{ gap: spacing.md }}>
          {rows.map(({ party, balance, overdueCount, lastActivity }) => {
            const accent =
              balance > 0 ? colors.income : balance < 0 ? colors.expense : colors.textMuted;

            return (
              <ListRow
                key={party.id}
                onPress={() =>
                  router.push({
                    pathname: '/party/[id]',
                    params: { id: party.id },
                  })
                }
                leading={<Avatar name={party.name} color={party.color} />}
                title={party.name}
                subtitle={lastActivity ? formatRelative(lastActivity) : 'No entries yet'}
                value={formatMoney(Math.abs(balance), currency)}
                valueColor={accent}
                valueCaption={
                  overdueCount > 0 ? (
                    <Badge label={`${overdueCount} overdue`} color={colors.warning} />
                  ) : (
                    <Txt variant="caption" tone="faint">
                      {balance > 0 ? 'owes you' : balance < 0 ? 'you owe' : 'settled'}
                    </Txt>
                  )
                }
              />
            );
          })}
        </View>
      )}
    </Screen>
  );
}
