import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { DateField } from '@/src/components/DateField';
import { AmountInput, SegmentedToggle } from '@/src/components/form';
import { FormScreen } from '@/src/components/Screen';
import { Button, Card, Chip, Field, IconBubble, Txt, withAlpha } from '@/src/components/ui';
import { formatMoney } from '@/src/lib/format';
import { useAuth } from '@/src/store/auth';
import { walletMeta } from '@/src/store/defaults';
import { useFinance, walletBalance } from '@/src/store/finance';
import { useTheme } from '@/src/theme/ThemeProvider';
import type { CategoryKind } from '@/src/types';

export default function NewTransaction() {
  const { colors, spacing } = useTheme();
  const router = useRouter();
  const params = useLocalSearchParams<{ kind?: string }>();

  const { user } = useAuth();
  const { wallets, categories, transactions, addTransaction, notify } = useFinance();
  const currency = user?.currency ?? 'USD';

  const [kind, setKind] = useState<CategoryKind>(params.kind === 'income' ? 'income' : 'expense');
  const [amount, setAmount] = useState('');
  const [walletId, setWalletId] = useState(wallets[0]?.id ?? '');
  const [categoryId, setCategoryId] = useState('');
  const [note, setNote] = useState('');
  const [date, setDate] = useState(new Date());
  const [error, setError] = useState<string | null>(null);

  const options = useMemo(() => categories.filter((c) => c.kind === kind), [categories, kind]);
  const numericAmount = Number(amount.replace(/,/g, ''));

  const save = () => {
    setError(null);
    if (!wallets.length) return setError('Add a wallet first.');
    if (!numericAmount || numericAmount <= 0) return setError('Enter an amount greater than zero.');
    if (!categoryId) return setError('Pick a category.');

    const wallet = wallets.find((w) => w.id === walletId) ?? wallets[0];
    const category = categories.find((c) => c.id === categoryId);

    addTransaction({
      kind,
      amount: numericAmount,
      walletId: wallet.id,
      categoryId,
      note: note.trim() || undefined,
      date: date.toISOString(),
    });

    notify({
      kind: 'transaction',
      title: kind === 'income' ? 'Income recorded' : 'Expense recorded',
      body: `${formatMoney(numericAmount, currency)} · ${category?.name ?? 'Uncategorized'} · ${wallet.name}`,
    });

    router.back();
  };

  const accent = kind === 'income' ? colors.income : colors.expense;

  return (
    <FormScreen
      title="New transaction"
      footer={
        <Button
          title={`Save ${kind}`}
          icon="checkmark-circle-outline"
          onPress={save}
          style={{ backgroundColor: accent }}
        />
      }>
      <View style={{ marginBottom: spacing.xl }}>
        <SegmentedToggle
          value={kind}
          onChange={(next) => {
            setKind(next);
            setCategoryId('');
          }}
          options={[
            { value: 'expense', label: 'Expense', tint: colors.expense },
            { value: 'income', label: 'Income', tint: colors.income },
          ]}
        />
      </View>

      <View style={{ marginBottom: spacing.xl }}>
        <AmountInput value={amount} onChangeText={setAmount} currency={currency} color={accent} />
      </View>

      {/* Wallet */}
      <Txt variant="label" tone="muted" style={{ marginBottom: spacing.sm }}>
        WALLET
      </Txt>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: spacing.md, paddingBottom: spacing.lg }}>
        {wallets.map((w) => {
          const selected = walletId === w.id;
          return (
            <Pressable key={w.id} onPress={() => setWalletId(w.id)}>
              <Card
                style={{
                  width: 150,
                  gap: 8,
                  borderColor: selected ? w.color : colors.border,
                  borderWidth: selected ? 1.5 : 1,
                  backgroundColor: selected ? withAlpha(w.color, 0.08) : colors.surface,
                }}>
                <IconBubble icon={walletMeta(w.kind).icon} color={w.color} size={34} />
                <Txt variant="caption" numberOfLines={1}>
                  {w.name}
                </Txt>
                <Txt variant="caption" tone="faint" numeric>
                  {formatMoney(walletBalance(w, transactions), currency, {
                    compact: true,
                  })}
                </Txt>
              </Card>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Category */}
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          marginBottom: spacing.sm,
        }}>
        <Txt variant="label" tone="muted">
          CATEGORY
        </Txt>
        <Pressable onPress={() => router.push('/category/new')} hitSlop={8}>
          <Txt variant="label" tone="brand">
            + New
          </Txt>
        </Pressable>
      </View>
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: 8,
          marginBottom: spacing.xl,
        }}>
        {options.map((c) => (
          <Chip
            key={c.id}
            label={c.name}
            icon={c.icon as never}
            color={c.color}
            selected={categoryId === c.id}
            onPress={() => setCategoryId(categoryId === c.id ? '' : c.id)}
          />
        ))}
        {options.length === 0 ? (
          <Txt variant="caption" tone="faint">
            No {kind} categories yet — tap “+ New” to add one.
          </Txt>
        ) : null}
      </View>

      <View style={{ gap: spacing.lg }}>
        <DateField label="Date" value={date} onChange={setDate} maximumDate={new Date()} />
        <Field
          label="Note (optional)"
          icon="create-outline"
          value={note}
          onChangeText={setNote}
          placeholder="What was this for?"
        />
      </View>

      {error ? (
        <Txt variant="caption" tone="expense" style={{ marginTop: spacing.md }}>
          {error}
        </Txt>
      ) : null}
    </FormScreen>
  );
}
