import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { SwatchPicker } from '@/src/components/form';
import { FormScreen } from '@/src/components/Screen';
import { Button, Card, Field, IconBubble, Txt, withAlpha } from '@/src/components/ui';
import { currencySymbol } from '@/src/lib/format';
import { useAuth } from '@/src/store/auth';
import { WALLET_KINDS } from '@/src/store/defaults';
import { useFinance } from '@/src/store/finance';
import { useTheme } from '@/src/theme/ThemeProvider';
import type { WalletKind } from '@/src/types';

export default function NewWallet() {
  const { colors, spacing } = useTheme();
  const router = useRouter();
  const { user } = useAuth();
  const { addWallet, notify } = useFinance();
  const currency = user?.currency ?? 'USD';

  const [kind, setKind] = useState<WalletKind>('bank');
  const [name, setName] = useState('');
  const [balance, setBalance] = useState('');
  const [reference, setReference] = useState('');
  const [color, setColor] = useState<string>(WALLET_KINDS[1].color);
  const [error, setError] = useState<string | null>(null);

  const save = () => {
    setError(null);
    const label = name.trim();
    if (!label) return setError('Give the wallet a name.');

    addWallet({
      name: label,
      kind,
      openingBalance: Number(balance) || 0,
      color,
      reference: reference.trim() || undefined,
    });
    notify({
      kind: 'system',
      title: 'Wallet added',
      body: `${label} is ready to receive transactions.`,
    });
    router.back();
  };

  return (
    <FormScreen
      title="New wallet"
      footer={<Button title="Create wallet" icon="checkmark-circle-outline" onPress={save} />}>
      <Txt variant="label" tone="muted" style={{ marginBottom: spacing.sm }}>
        TYPE
      </Txt>
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: spacing.md,
          marginBottom: spacing.xl,
        }}>
        {WALLET_KINDS.map((w) => {
          const selected = kind === w.kind;
          return (
            <Pressable
              key={w.kind}
              onPress={() => {
                setKind(w.kind);
                setColor(w.color);
              }}
              style={{ width: '47%', flexGrow: 1 }}>
              <Card
                style={{
                  gap: 8,
                  borderColor: selected ? w.color : colors.border,
                  borderWidth: selected ? 1.5 : 1,
                  backgroundColor: selected ? withAlpha(w.color, 0.08) : colors.surface,
                }}>
                <IconBubble icon={w.icon} color={w.color} size={36} />
                <Txt variant="body">{w.label}</Txt>
                <Txt variant="caption" tone="faint">
                  {w.hint}
                </Txt>
              </Card>
            </Pressable>
          );
        })}
      </View>

      <View style={{ gap: spacing.lg }}>
        <Field
          label="Wallet name"
          icon="pricetag-outline"
          value={name}
          onChangeText={setName}
          placeholder="e.g. Everyday checking"
        />
        <Field
          label="Opening balance"
          icon="wallet-outline"
          value={balance}
          onChangeText={setBalance}
          keyboardType="decimal-pad"
          placeholder={`${currencySymbol(currency)}0.00`}
        />
        <Field
          label="Reference (optional)"
          icon="ellipsis-horizontal-outline"
          value={reference}
          onChangeText={setReference}
          placeholder="Last 4 digits"
          maxLength={4}
          keyboardType="number-pad"
        />
      </View>

      <View style={{ marginTop: spacing.xl }}>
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
