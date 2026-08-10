import { useEffect, useMemo, useState } from 'react';
import { Alert, ScrollView, View } from 'react-native';

import {
  ChartLegend,
  ChartSizer,
  DonutChart,
  MonthlyBars,
  ProgressMeter,
} from '@/src/components/charts';
import { Header, Screen } from '@/src/components/Screen';
import { Button, Card, Chip, EmptyState, IconBubble, Txt } from '@/src/components/ui';
import { getInsights, localInsights, type InsightResult } from '@/src/lib/ai';
import { formatMoney, monthKey, monthLabel } from '@/src/lib/format';
import { buildInsightSummary } from '@/src/lib/insights';
import { sharePdf, statementHtml } from '@/src/lib/pdf';
import { useAuth } from '@/src/store/auth';
import { categoryBreakdown, monthlySeries, monthTotals, useFinance } from '@/src/store/finance';
import { useTheme } from '@/src/theme/ThemeProvider';
import type { CategoryKind } from '@/src/types';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function Insights() {
  const { colors, spacing } = useTheme();
    const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { transactions, categories, wallets, parties, ledgerEntries } = useFinance();
  const currency = user?.currency ?? 'USD';

  const summary = useMemo(
    () =>
      buildInsightSummary({
        entries: ledgerEntries,
        parties,
        transactions,
        currency,
      }),
    [ledgerEntries, parties, transactions, currency],
  );

  const [insights, setInsights] = useState<InsightResult>(() => localInsights(summary));

  // Show the local narration immediately, then upgrade if a backend answers.
  useEffect(() => {
    let cancelled = false;
    setInsights(localInsights(summary));
    getInsights(summary).then((result) => {
      if (!cancelled) setInsights(result);
    });
    return () => {
      cancelled = true;
    };
  }, [summary]);

  const [kind, setKind] = useState<CategoryKind>('expense');
  const [month, setMonth] = useState(monthKey(new Date()));
  const [exporting, setExporting] = useState(false);

  const series = useMemo(() => monthlySeries(transactions, 6), [transactions]);
  const totals = useMemo(() => monthTotals(transactions, month), [transactions, month]);
  const breakdown = useMemo(
    () => categoryBreakdown(transactions, categories, kind, month),
    [transactions, categories, kind, month],
  );

  const monthTransactions = useMemo(
    () =>
      transactions
        .filter((t) => monthKey(t.date) === month)
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()),
    [transactions, month],
  );

  const slices = breakdown.slice(0, 8).map((b) => ({
    key: b.categoryId,
    label: b.name,
    value: b.amount,
    color: b.color,
  }));

  const budgets = useMemo(
    () =>
      categories
        .filter((c) => c.kind === 'expense' && c.budget)
        .map((c) => ({
          category: c,
          spent: breakdown.find((b) => b.categoryId === c.id)?.amount ?? 0,
        }))
        .sort((a, b) => b.spent / (b.category.budget || 1) - a.spent / (a.category.budget || 1))
        .slice(0, 5),
    [categories, breakdown],
  );

  const exportStatement = async () => {
    if (!user) return;
    setExporting(true);
    try {
      await sharePdf(
        statementHtml({
          user,
          transactions: monthTransactions,
          wallets,
          categories,
          periodLabel: monthLabel(month),
          income: totals.income,
          expense: totals.expense,
        }),
        `Statement-${month}.pdf`,
      );
    } catch (e) {
      Alert.alert('Export failed', e instanceof Error ? e.message : 'Could not create the PDF.');
    } finally {
      setExporting(false);
    }
  };

  const net = totals.income - totals.expense;

  return (
    <Screen contentStyle={{paddingBottom: 60 + insets.bottom}} header={<Header title="Insights" subtitle={monthLabel(month)} />}>
      {/* Month picker */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 8, paddingBottom: spacing.lg }}>
        {series.map((s) => (
          <Chip
            key={s.key}
            label={monthLabel(s.key).replace(/ \d{4}$/, '')}
            selected={month === s.key}
            onPress={() => setMonth(s.key)}
          />
        ))}
      </ScrollView>

      {/* Narrated insights — local by default, upgraded when a backend answers. */}
      <Card style={{ gap: spacing.md, marginBottom: spacing.lg }}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.md,
          }}>
          <IconBubble icon="sparkles-outline" color={colors.brand} size={36} />
          <View style={{ flex: 1 }}>
            <Txt variant="heading">Financial insights</Txt>
            <Txt variant="caption" tone="faint">
              {insights.narrated ? 'Personalised for you' : 'Based on your ledger'}
            </Txt>
          </View>
        </View>

        <View style={{ gap: spacing.sm }}>
          {insights.lines.map((line, i) => (
            <View key={i} style={{ flexDirection: 'row', gap: 8 }}>
              <Txt variant="body" tone="brand">
                •
              </Txt>
              <Txt variant="body" tone="muted" style={{ flex: 1 }}>
                {line}
              </Txt>
            </View>
          ))}
        </View>
      </Card>

      {/* Headline numbers — a stat row, not a chart. */}
      <View
        style={{
          flexDirection: 'row',
          gap: spacing.md,
          marginBottom: spacing.lg,
        }}>
        <Stat label="Income" value={formatMoney(totals.income, currency)} color={colors.income} />
        <Stat
          label="Expenses"
          value={formatMoney(totals.expense, currency)}
          color={colors.expense}
        />
      </View>

      <Card style={{ marginBottom: spacing.lg }}>
        <Txt variant="caption" tone="muted">
          Net this month
        </Txt>
        <Txt variant="display" numeric style={{ color: net >= 0 ? colors.income : colors.expense }}>
          {formatMoney(net, currency)}
        </Txt>
        <Txt variant="caption" tone="faint">
          {totals.income > 0
            ? `${Math.round((net / totals.income) * 100)}% of income kept`
            : 'No income recorded this month'}
        </Txt>
      </Card>

      {/* Trend */}
      <Card style={{ marginBottom: spacing.lg }}>
        <Txt variant="heading" style={{ marginBottom: spacing.md }}>
          Income vs expenses
        </Txt>
        <ChartSizer>
          {(width) => <MonthlyBars data={series} currency={currency} width={width} />}
        </ChartSizer>
      </Card>

      {/* Composition */}
      <Card style={{ marginBottom: spacing.lg }}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: spacing.lg,
          }}>
          <Txt variant="heading">By category</Txt>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            {(['expense', 'income'] as CategoryKind[]).map((k) => (
              <Chip
                key={k}
                label={k === 'income' ? 'In' : 'Out'}
                selected={kind === k}
                color={k === 'income' ? colors.income : colors.expense}
                onPress={() => setKind(k)}
              />
            ))}
          </View>
        </View>

        {slices.length === 0 ? (
          <EmptyState
            icon="pie-chart-outline"
            title="Nothing to chart"
            subtitle={`No ${kind} recorded in ${monthLabel(month)}.`}
          />
        ) : (
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: spacing.lg,
            }}>
            <DonutChart
              data={slices}
              size={168}
              currency={currency}
              centerLabel={kind === 'income' ? 'Income' : 'Spent'}
            />
            <ChartLegend items={slices} currency={currency} />
          </View>
        )}
      </Card>

      {/* Budgets */}
      {budgets.length > 0 ? (
        <Card style={{ marginBottom: spacing.lg, gap: spacing.lg }}>
          <Txt variant="heading">Budgets</Txt>
          {budgets.map(({ category, spent }) => {
            const target = category.budget ?? 0;
            const over = spent > target;
            return (
              <View key={category.id} style={{ gap: 8 }}>
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: spacing.md,
                  }}>
                  <IconBubble icon={category.icon as never} color={category.color} size={32} />
                  <Txt variant="body" style={{ flex: 1 }} numberOfLines={1}>
                    {category.name}
                  </Txt>
                  <Txt
                    variant="caption"
                    numeric
                    style={{ color: over ? colors.expense : colors.textMuted }}>
                    {formatMoney(spent, currency, { compact: true })} /{' '}
                    {formatMoney(target, currency, { compact: true })}
                  </Txt>
                </View>
                <ProgressMeter value={spent} target={target} color={category.color} />
              </View>
            );
          })}
        </Card>
      ) : null}

      <Button
        title={`Export ${monthLabel(month)} statement`}
        icon="download-outline"
        variant="secondary"
        loading={exporting}
        onPress={exportStatement}
      />
    </Screen>
  );
}

function Stat({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <Card style={{ flex: 1, gap: 4 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <View
          style={{
            width: 9,
            height: 9,
            borderRadius: 3,
            backgroundColor: color,
          }}
        />
        <Txt variant="caption" tone="muted">
          {label}
        </Txt>
      </View>
      <Txt variant="heading" numeric>
        {value}
      </Txt>
    </Card>
  );
}
