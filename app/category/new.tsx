import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { IconPicker, SegmentedToggle, SwatchPicker } from '@/src/components/form';
import { FormScreen } from '@/src/components/Screen';
import { Button, Card, Field, IconBubble, Txt } from '@/src/components/ui';
import { currencySymbol } from '@/src/lib/format';
import { useAuth } from '@/src/store/auth';
import { CATEGORY_ICONS } from '@/src/store/defaults';
import { useFinance } from '@/src/store/finance';
import { swatches } from '@/src/theme/tokens';
import { useTheme } from '@/src/theme/ThemeProvider';
import type { CategoryKind } from '@/src/types';

export default function NewCategory() {
  const { colors, spacing } = useTheme();
  const router = useRouter();
  const params = useLocalSearchParams<{ kind?: string }>();

  const { user } = useAuth();
  const { addCategory } = useFinance();
  const currency = user?.currency ?? 'USD';

  const [kind, setKind] = useState<CategoryKind>(params.kind === 'income' ? 'income' : 'expense');
  const [name, setName] = useState('');
  const [icon, setIcon] = useState<string>(CATEGORY_ICONS[0]);
  const [color, setColor] = useState<string>(swatches[0]);
  const [budget, setBudget] = useState('');
  const [error, setError] = useState<string | null>(null);

  const save = () => {
    setError(null);
    const label = name.trim();
    if (!label) return setError('Give the category a name.');

    addCategory({
      name: label,
      kind,
      icon,
      color,
      budget: kind === 'expense' && Number(budget) > 0 ? Number(budget) : undefined,
    });
    router.back();
  };

  return (
    <FormScreen
      title="New category"
      footer={<Button title="Create category" icon="checkmark-circle-outline" onPress={save} />}>
      <Card
        style={{
          alignItems: 'center',
          gap: spacing.md,
          marginBottom: spacing.xl,
        }}>
        <IconBubble icon={icon as never} color={color} size={64} />
        <Txt variant="heading">{name.trim() || 'Category preview'}</Txt>
      </Card>

      <View style={{ marginBottom: spacing.lg }}>
        <SegmentedToggle
          value={kind}
          onChange={setKind}
          options={[
            { value: 'expense', label: 'Expense', tint: colors.expense },
            { value: 'income', label: 'Income', tint: colors.income },
          ]}
        />
      </View>

      <View style={{ gap: spacing.lg }}>
        <Field
          label="Name"
          icon="pricetag-outline"
          value={name}
          onChangeText={setName}
          placeholder="e.g. Coffee"
        />
        {kind === 'expense' ? (
          <Field
            label="Monthly budget (optional)"
            icon="speedometer-outline"
            value={budget}
            onChangeText={setBudget}
            keyboardType="decimal-pad"
            placeholder={`${currencySymbol(currency)}0.00`}
          />
        ) : null}
      </View>

      <View style={{ gap: spacing.xl, marginTop: spacing.xl }}>
        <IconPicker icons={CATEGORY_ICONS} value={icon} onChange={setIcon} tint={color} />
        <SwatchPicker value={color} onChange={setColor} />
      </View>

      {error ? (
        <Txt variant="caption" tone="expense" style={{ marginTop: spacing.md }}>
          {error}
        </Txt>
      ) : null}
    </FormScreen>
  );
}
