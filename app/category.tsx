import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, View } from 'react-native';

import { Header, Screen } from '@/src/components/Screen';
import { Button, Card, Chip, EmptyState, IconBubble, IconButton, Txt } from '@/src/components/ui';
import { formatMoney } from '@/src/lib/format';
import { useAuth } from '@/src/store/auth';
import { useFinance } from '@/src/store/finance';
import { useTheme } from '@/src/theme/ThemeProvider';
import type { Category, CategoryKind } from '@/src/types';

export default function Categories() {
  const { spacing } = useTheme();
  const router = useRouter();
  const { user } = useAuth();
  const { categories, transactions, removeCategory } = useFinance();
  const currency = user?.currency ?? 'USD';

  const [kind, setKind] = useState<CategoryKind>('expense');
  const list = categories.filter((c) => c.kind === kind);

  const confirmRemove = (category: Category) => {
    const count = transactions.filter((t) => t.categoryId === category.id).length;
    Alert.alert(
      `Delete ${category.name}?`,
      count
        ? `${count} transaction(s) using this category will be deleted too.`
        : 'This category is not used by any transaction.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => removeCategory(category.id),
        },
      ],
    );
  };

  return (
    <Screen
      header={
        <Header
          title="Categories"
          subtitle={`${categories.length} total`}
          back
          action="add"
          actionLabel="Add category"
          onAction={() => router.push('/category/new')}
        />
      }>
      <View style={{ flexDirection: 'row', gap: 8, marginBottom: spacing.lg }}>
        {(['expense', 'income'] as CategoryKind[]).map((k) => (
          <Chip
            key={k}
            label={k === 'income' ? 'Income' : 'Expenses'}
            selected={kind === k}
            onPress={() => setKind(k)}
          />
        ))}
      </View>

      {list.length === 0 ? (
        <Card>
          <EmptyState
            icon="pricetags-outline"
            title={`No ${kind} categories`}
            subtitle="Categories group your transactions so the reports make sense."
            actionLabel="Add category"
            onAction={() => router.push('/category/new')}
          />
        </Card>
      ) : (
        <View style={{ gap: spacing.md }}>
          {list.map((category) => {
            const spent = transactions
              .filter((t) => t.categoryId === category.id)
              .reduce((s, t) => s + t.amount, 0);

            return (
              <Card
                key={category.id}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: spacing.md,
                }}>
                <IconBubble icon={category.icon as never} color={category.color} />
                <View style={{ flex: 1 }}>
                  <Txt variant="body" numberOfLines={1}>
                    {category.name}
                  </Txt>
                  <Txt variant="caption" tone="faint" numeric>
                    {formatMoney(spent, currency)} all time
                    {category.budget ? ` · ${formatMoney(category.budget, currency)} budget` : ''}
                  </Txt>
                </View>
                <IconButton
                  icon="trash-outline"
                  tone="plain"
                  accessibilityLabel={`Delete ${category.name}`}
                  onPress={() => confirmRemove(category)}
                />
              </Card>
            );
          })}

          <Button
            title="Add category"
            variant="ghost"
            icon="add"
            onPress={() => router.push('/category/new')}
          />
        </View>
      )}
    </Screen>
  );
}
