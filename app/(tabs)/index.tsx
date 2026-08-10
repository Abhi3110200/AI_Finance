import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ChartSizer, MonthlyBars, Sparkline } from '@/src/components/charts';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  GradientPanel,
  IconBubble,
  IconButton,
  SectionHeader,
  Txt,
  withAlpha,
} from '@/src/components/ui';
import {
  formatDate,
  formatDayGroup,
  formatMoney,
  formatSigned,
  monthKey,
  monthLabel,
} from '@/src/lib/format';
import { useAuth } from '@/src/store/auth';
import { walletMeta } from '@/src/store/defaults';
import {
  khataTotals,
  monthlySeries,
  monthTotals,
  overdueEntries,
  totalBalance,
  upcomingDue,
  useFinance,
  walletBalance,
} from '@/src/store/finance';
import { useTheme } from '@/src/theme/ThemeProvider';

export default function Dashboard() {
  const { colors, spacing } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user } = useAuth();
  const { wallets, transactions, categories, notifications, parties, ledgerEntries } = useFinance();

  const currency = user?.currency ?? 'USD';
  const thisMonth = monthKey(new Date());

  const khata = useMemo(() => khataTotals(parties, ledgerEntries), [parties, ledgerEntries]);
  const overdueKhata = useMemo(() => overdueEntries(ledgerEntries), [ledgerEntries]);
  const upcoming = useMemo(() => upcomingDue(ledgerEntries, 14), [ledgerEntries]);

  const totals = useMemo(() => monthTotals(transactions, thisMonth), [transactions, thisMonth]);
  const series = useMemo(() => monthlySeries(transactions, 6), [transactions]);
  const balance = useMemo(() => totalBalance(wallets, transactions), [wallets, transactions]);
  const unread = notifications.filter((n) => !n.read).length;

  const recent = useMemo(
    () =>
      [...transactions]
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
        .slice(0, 5),
    [transactions],
  );

  const net = totals.income - totals.expense;
  const savingsRate = totals.income > 0 ? Math.round((net / totals.income) * 100) : 0;

  return (
    <>  
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.md,
          backgroundColor: colors.background,
          paddingHorizontal: spacing.lg,
          paddingTop: insets.top + spacing.md,
          paddingBottom: spacing.lg,
        }}>
        <View
          style={{
            width: 44,
            height: 44,
            borderRadius: 15,
            backgroundColor: colors.brandMuted,
            alignItems: 'center',
            justifyContent: 'center',
          }}>
          <Txt variant="heading" tone="brand">
            {(user?.name ?? 'U').charAt(0).toUpperCase()}
          </Txt>
        </View>
        <View style={{ flex: 1 }}>
          <Txt variant="caption" tone="muted">
            {greeting()}
          </Txt>
          <Txt variant="heading" numberOfLines={1}>
            {user?.name?.split(' ')[0] ?? 'there'}
          </Txt>
        </View>

        <View>
          <IconButton
            icon="notifications-outline"
            accessibilityLabel="Notifications"
            onPress={() => router.push('/notifications')}
          />
          {unread > 0 ? (
            <View
              style={{
                position: 'absolute',
                top: -2,
                right: -2,
                minWidth: 18,
                height: 18,
                paddingHorizontal: 4,
                borderRadius: 9,
                backgroundColor: colors.expense,
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <Txt variant="caption" tone="onBrand" style={{ fontSize: 10 }}>
                {unread > 9 ? '9+' : unread}
              </Txt>
            </View>
          ) : null}
        </View>
      </View>
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ paddingBottom: 62 + insets.bottom }}
      showsVerticalScrollIndicator={false}>
      {/* Greeting */}
    

      {/* Hero balance */}
      <View style={{ paddingHorizontal: spacing.lg }}>
        <GradientPanel style={{ gap: spacing.lg }}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
            <View style={{ flex: 1, gap: 4 }}>
              <Txt variant="label" tone="onBrand" style={{ opacity: 0.75 }}>
                TOTAL BALANCE
              </Txt>
              <Txt variant="display" tone="onBrand" numeric>
                {formatMoney(balance, currency)}
              </Txt>
            </View>
            <View
              style={{
                paddingHorizontal: 10,
                paddingVertical: 6,
                borderRadius: 999,
                backgroundColor: 'rgba(255,255,255,0.2)',
              }}>
              <Txt variant="caption" tone="onBrand" numeric>
                {savingsRate >= 0 ? '+' : ''}
                {savingsRate}% saved
              </Txt>
            </View>
          </View>

          <View style={{ flexDirection: 'row', gap: spacing.md }}>
            <HeroStat
              icon="arrow-down-outline"
              label="Income"
              value={formatMoney(totals.income, currency, { compact: true })}
            />
            <HeroStat
              icon="arrow-up-outline"
              label="Expenses"
              value={formatMoney(totals.expense, currency, { compact: true })}
            />
            <HeroStat
              icon="trending-up-outline"
              label="Net"
              value={formatMoney(net, currency, { compact: true })}
            />
          </View>
        </GradientPanel>
      </View>

      {/* Quick actions */}
      <View
        style={{
          flexDirection: 'row',
          gap: spacing.md,
          paddingHorizontal: spacing.lg,
          marginTop: spacing.lg,
        }}>
        <Button
          title="Income"
          icon="add-circle-outline"
          variant="secondary"
          size="md"
          style={{ flex: 1 }}
          onPress={() => router.push('/transaction/new?kind=income')}
        />
        <Button
          title="Expense"
          icon="remove-circle-outline"
          variant="danger"
          size="md"
          style={{ flex: 1 }}
          onPress={() => router.push('/transaction/new?kind=expense')}
        />
        <Button
          title="Khata"
          icon="flash-outline"
          variant="ghost"
          size="md"
          style={{ flex: 1 }}
          onPress={() => router.push('/ledger/new')}
        />
      </View>

      {/* Khata outstanding */}
      <View style={{ paddingHorizontal: spacing.lg, marginTop: spacing.xl }}>
        <SectionHeader title="Khata" actionLabel="Open" onAction={() => router.push('/khata')} />
        <Pressable onPress={() => router.push('/khata')}>
          <Card style={{ gap: spacing.md }}>
            <View style={{ flexDirection: 'row' }}>
              <View style={{ flex: 1, gap: 2 }}>
                <Txt variant="caption" tone="muted">
                  You will receive
                </Txt>
                <Txt variant="heading" numeric style={{ color: colors.income }}>
                  {formatMoney(khata.willGet, currency, { compact: true })}
                </Txt>
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Txt variant="caption" tone="muted">
                  You will pay
                </Txt>
                <Txt variant="heading" numeric style={{ color: colors.expense }}>
                  {formatMoney(khata.willGive, currency, { compact: true })}
                </Txt>
              </View>
            </View>

            {overdueKhata.length > 0 ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Ionicons name="alarm-outline" size={14} color={colors.warning} />
                <Txt variant="caption" style={{ color: colors.warning }}>
                  {overdueKhata.length} payment
                  {overdueKhata.length === 1 ? '' : 's'} overdue
                </Txt>
              </View>
            ) : (
              <Txt variant="caption" tone="faint">
                {parties.length
                  ? `${parties.length} ${parties.length === 1 ? 'person' : 'people'} tracked`
                  : 'Track who owes you and who you owe'}
              </Txt>
            )}
          </Card>
        </Pressable>
      </View>

      {/* Upcoming payments */}
      {upcoming.length > 0 ? (
        <View style={{ paddingHorizontal: spacing.lg, marginTop: spacing.xl }}>
          <SectionHeader title="Upcoming payments" />
          <Card padded={false} style={{ overflow: 'hidden' }}>
            {upcoming.slice(0, 4).map((entry, i) => {
              const party = parties.find((p) => p.id === entry.partyId);
              const inbound = entry.direction === 'gave';

              return (
                <Pressable
                  key={entry.id}
                  onPress={() =>
                    router.push({
                      pathname: '/party/[id]',
                      params: { id: entry.partyId },
                    })
                  }
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: spacing.md,
                    padding: spacing.lg,
                    borderTopWidth: i === 0 ? 0 : 1,
                    borderTopColor: colors.border,
                  }}>
                  <IconBubble
                    icon={inbound ? 'arrow-down-outline' : 'arrow-up-outline'}
                    color={inbound ? colors.income : colors.expense}
                    size={38}
                  />
                  <View style={{ flex: 1 }}>
                    <Txt variant="body" numberOfLines={1}>
                      {party?.name ?? 'Unknown'}
                    </Txt>
                    <Txt variant="caption" tone="faint">
                      due {formatDate(entry.dueDate!)}
                    </Txt>
                  </View>
                  <Txt
                    variant="body"
                    numeric
                    style={{
                      color: inbound ? colors.income : colors.expense,
                      fontWeight: '700',
                    }}>
                    {formatMoney(entry.amount, currency)}
                  </Txt>
                </Pressable>
              );
            })}
          </Card>
        </View>
      ) : null}

      {/* Wallets */}
      <View style={{ marginTop: spacing.xl }}>
        <View style={{ paddingHorizontal: spacing.lg }}>
          <SectionHeader
            title="Wallets"
            actionLabel="Manage"
            onAction={() => router.push('/wallet')}
          />
        </View>

        {wallets.length === 0 ? (
          <View style={{ paddingHorizontal: spacing.lg }}>
            <Card>
              <EmptyState
                icon="wallet-outline"
                title="No wallets yet"
                subtitle="Add a wallet to start tracking where your money sits."
                actionLabel="Add wallet"
                onAction={() => router.push('/wallet/new')}
              />
            </Card>
          </View>
        ) : (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{
              paddingHorizontal: spacing.lg,
              gap: spacing.md,
            }}>
            {wallets.map((wallet) => {
              const meta = walletMeta(wallet.kind);
              const value = walletBalance(wallet, transactions);
              const trend = series.map((s) => s.income - s.expense);

              return (
                <Pressable key={wallet.id} onPress={() => router.push('/wallet')}>
                  <Card style={{ width: 190, gap: spacing.md }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <IconBubble icon={meta.icon} color={wallet.color} size={38} />
                      <View style={{ marginLeft: 'auto' }}>
                        <Sparkline values={trend} color={wallet.color} />
                      </View>
                    </View>
                    <View>
                      <Txt variant="caption" tone="muted" numberOfLines={1}>
                        {wallet.name}
                      </Txt>
                      <Txt variant="heading" numeric>
                        {formatMoney(value, currency, { compact: true })}
                      </Txt>
                    </View>
                    <Badge label={meta.label} color={wallet.color} />
                  </Card>
                </Pressable>
              );
            })}

            <Pressable onPress={() => router.push('/wallet/new')}>
              <Card
                tone="outline"
                style={{
                  width: 130,
                  borderStyle: 'dashed',
                  borderWidth: 1.5,
                  borderColor: colors.borderStrong,
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                }}>
                <Ionicons name="add" size={22} color={colors.textMuted} />
                <Txt variant="caption" tone="muted">
                  Add wallet
                </Txt>
              </Card>
            </Pressable>
          </ScrollView>
        )}
      </View>

      {/* Monthly summary */}
      <View style={{ paddingHorizontal: spacing.lg, marginTop: spacing.xl }}>
        <SectionHeader
          title="Last 6 months"
          actionLabel="Reports"
          onAction={() => router.push('/insights')}
        />
        <Card>
          <Txt variant="caption" tone="muted" style={{ marginBottom: spacing.sm }}>
            {monthLabel(thisMonth)} · net {formatMoney(net, currency)}
          </Txt>
          <ChartSizer>
            {(width) => <MonthlyBars data={series} currency={currency} width={width} />}
          </ChartSizer>
        </Card>
      </View>

      {/* Recent activity */}
      <View style={{ paddingHorizontal: spacing.lg, marginTop: spacing.xl }}>
        <SectionHeader
          title="Recent activity"
          actionLabel={transactions.length ? 'See all' : undefined}
          onAction={() => router.push('/finance')}
        />

        {recent.length === 0 ? (
          <Card>
            <EmptyState
              icon="receipt-outline"
              title="Nothing recorded yet"
              subtitle="Your transactions will appear here once you add the first one."
              actionLabel="Add transaction"
              onAction={() => router.push('/transaction/new')}
            />
          </Card>
        ) : (
          <Card padded={false} style={{ overflow: 'hidden' }}>
            {recent.map((tx, i) => {
              const category = categories.find((c) => c.id === tx.categoryId);
              const wallet = wallets.find((w) => w.id === tx.walletId);
              const accent = tx.kind === 'income' ? colors.income : colors.expense;

              return (
                <View
                  key={tx.id}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: spacing.md,
                    padding: spacing.lg,
                    borderTopWidth: i === 0 ? 0 : 1,
                    borderTopColor: colors.border,
                  }}>
                  <IconBubble
                    icon={(category?.icon ?? 'ellipse-outline') as never}
                    color={category?.color ?? accent}
                    size={40}
                  />
                  <View style={{ flex: 1 }}>
                    <Txt variant="body" numberOfLines={1}>
                      {category?.name ?? 'Uncategorized'}
                    </Txt>
                    <Txt variant="caption" tone="faint" numberOfLines={1}>
                      {formatDayGroup(tx.date)} · {wallet?.name ?? 'Wallet'}
                    </Txt>
                  </View>
                  <Txt variant="body" numeric style={{ color: accent, fontWeight: '700' }}>
                    {formatSigned(tx.amount, tx.kind, currency)}
                  </Txt>
                </View>
              );
            })}
          </Card>
        )}
      </View>
    </ScrollView>
    </>
  );
}

function HeroStat({
  icon,
  label,
  value,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string;
}) {
  return (
    <View
      style={{
        flex: 1,
        gap: 6,
        padding: 12,
        borderRadius: 16,
        backgroundColor: 'rgba(255,255,255,0.16)',
      }}>
      <Ionicons name={icon} size={15} color={withAlpha('#FFFFFF', 0.9)} />
      <Txt variant="caption" tone="onBrand" style={{ opacity: 0.8 }}>
        {label}
      </Txt>
      <Txt variant="body" tone="onBrand" numeric>
        {value}
      </Txt>
    </View>
  );
}

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}
