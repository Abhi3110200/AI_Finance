import { useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  Button,
  Card,
  Chip,
  Field,
  GradientPanel,
  IconBubble,
  Txt,
  withAlpha,
} from '@/src/components/ui';
import { CURRENCIES, currencySymbol } from '@/src/lib/format';
import { useAuth } from '@/src/store/auth';
import { WALLET_KINDS } from '@/src/store/defaults';
import { useFinance } from '@/src/store/finance';
import { useTheme } from '@/src/theme/ThemeProvider';
import type { WalletKind } from '@/src/types';

const STEPS = ['Currency', 'Wallet', 'Categories'] as const;

export default function Onboarding() {
  const { colors, spacing, radius } = useTheme();
  const insets = useSafeAreaInsets();
  const { user, updateUser } = useAuth();
  const { addWallet, seedDefaults, categories, notify } = useFinance();

  const [step, setStep] = useState(0);
  const [currency, setCurrency] = useState(user?.currency ?? 'USD');
  const [kind, setKind] = useState<WalletKind>('bank');
  const [walletName, setWalletName] = useState('Main account');
  const [balance, setBalance] = useState('');
  const [busy, setBusy] = useState(false);

  const finish = async () => {
    setBusy(true);
    const meta = WALLET_KINDS.find((w) => w.kind === kind)!;

    addWallet({
      name: walletName.trim() || meta.label,
      kind,
      openingBalance: Number(balance) || 0,
      color: meta.color,
    });
    seedDefaults();
    notify({
      kind: 'system',
      title: 'Welcome to Ledgerly',
      body: 'Your wallet is ready — record your first transaction to see the dashboard fill in.',
    });

    await updateUser({ currency, onboarded: true });
    setBusy(false);
  };

  const next = () => (step === STEPS.length - 1 ? finish() : setStep((s) => s + 1));

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.background }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={{ flex: 1, paddingTop: insets.top + spacing.lg }}>
        {/* Step rail */}
        <View
          style={{
            flexDirection: 'row',
            gap: 8,
            paddingHorizontal: spacing.lg,
          }}>
          {STEPS.map((label, i) => (
            <View key={label} style={{ flex: 1, gap: 6 }}>
              <View
                style={{
                  height: 4,
                  borderRadius: 2,
                  backgroundColor: i <= step ? colors.brand : colors.surfaceSunken,
                }}
              />
              <Txt variant="caption" tone={i <= step ? 'brand' : 'faint'}>
                {label}
              </Txt>
            </View>
          ))}
        </View>

        <ScrollView
          contentContainerStyle={{ padding: spacing.lg, gap: spacing.xl }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          {step === 0 ? (
            <>
              <View style={{ gap: 6 }}>
                <Txt variant="display">Hi {user?.name?.split(' ')[0] ?? 'there'} 👋</Txt>
                <Txt variant="body" tone="muted">
                  Which currency should we show your balances in?
                </Txt>
              </View>

              <View style={{ gap: spacing.md }}>
                {CURRENCIES.map((c) => {
                  const selected = currency === c.code;
                  return (
                    <Pressable key={c.code} onPress={() => setCurrency(c.code)}>
                      <Card
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          gap: spacing.lg,
                          borderColor: selected ? colors.brand : colors.border,
                          borderWidth: selected ? 1.5 : 1,
                        }}>
                        <View
                          style={{
                            width: 44,
                            height: 44,
                            borderRadius: radius.sm,
                            alignItems: 'center',
                            justifyContent: 'center',
                            backgroundColor: selected ? colors.brand : colors.surfaceSunken,
                          }}>
                          <Txt variant="heading" tone={selected ? 'onBrand' : 'muted'}>
                            {c.symbol}
                          </Txt>
                        </View>
                        <View style={{ flex: 1 }}>
                          <Txt variant="body">{c.label}</Txt>
                          <Txt variant="caption" tone="faint">
                            {c.code}
                          </Txt>
                        </View>
                      </Card>
                    </Pressable>
                  );
                })}
              </View>
            </>
          ) : null}

          {step === 1 ? (
            <>
              <View style={{ gap: 6 }}>
                <Txt variant="display">Add your first wallet</Txt>
                <Txt variant="body" tone="muted">
                  Wallets hold your money — add more any time.
                </Txt>
              </View>

              <FlatList
                data={WALLET_KINDS}
                keyExtractor={(item) => item.kind}
                numColumns={2}
                columnWrapperStyle={{
                  gap: spacing.md,
                }}
                contentContainerStyle={{
                  gap: spacing.md,
                }}
                renderItem={({ item: w }) => (
                  <Pressable
                    onPress={() => setKind(w.kind)}
                    style={{
                      // flexWrap:'wrap',
                      width: '48%',
                    }}>
                    <Card
                      style={{
                        height: 160,
                        gap: 10,

                        borderColor: kind === w.kind ? w.color : colors.border,

                        borderWidth: kind === w.kind ? 1.5 : 1,

                        backgroundColor:
                          kind === w.kind ? withAlpha(w.color, 0.08) : colors.surface,
                      }}>
                      <IconBubble icon={w.icon} color={w.color} />
                      <Txt variant="body">{w.label}</Txt>
                      <Txt variant="caption" tone="faint">
                        {w.hint}
                      </Txt>
                    </Card>
                  </Pressable>
                )}
              />

              <View style={{ gap: spacing.lg }}>
                <Field
                  label="Wallet name"
                  icon="pricetag-outline"
                  value={walletName}
                  onChangeText={setWalletName}
                  placeholder="Main account"
                />
                <Field
                  label="Opening balance"
                  icon="wallet-outline"
                  value={balance}
                  onChangeText={setBalance}
                  keyboardType="decimal-pad"
                  placeholder={`${currencySymbol(currency)}0.00`}
                />
              </View>
            </>
          ) : null}

          {step === 2 ? (
            <>
              <View style={{ gap: 6 }}>
                <Txt variant="display">You&apos;re all set</Txt>
                <Txt variant="body" tone="muted">
                  We&apos;ll start you with a set of common categories. Edit, rename or delete them
                  whenever you like.
                </Txt>
              </View>

              <GradientPanel style={{ gap: spacing.md }}>
                <Txt variant="label" tone="onBrand" style={{ opacity: 0.8 }}>
                  YOUR SETUP
                </Txt>
                <Row label="Currency" value={currency} />
                <Row label="Wallet" value={walletName || 'Main account'} />
                <Row
                  label="Opening balance"
                  value={`${currencySymbol(currency)}${Number(balance || 0).toFixed(2)}`}
                />
                <Row
                  label="Categories"
                  value={categories.length ? `${categories.length} existing` : '12 starter'}
                />
              </GradientPanel>

              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {['Salary', 'Groceries', 'Rent', 'Transport', 'Dining', 'Utilities'].map((c) => (
                  <Chip key={c} label={c} />
                ))}
              </View>
            </>
          ) : null}
        </ScrollView>

        <View
          style={{
            flexDirection: 'row',
            gap: spacing.md,
            padding: spacing.lg,
            paddingBottom: insets.bottom + spacing.lg,
          }}>
          {step > 0 ? (
            <Button
              title="Back"
              variant="ghost"
              full={false}
              onPress={() => setStep((s) => s - 1)}
              style={{ flex: 0.4 }}
            />
          ) : null}
          <Button
            title={step === STEPS.length - 1 ? 'Start tracking' : 'Continue'}
            onPress={next}
            loading={busy}
            style={{ flex: 1 }}
          />
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
      <Txt variant="body" tone="onBrand" style={{ opacity: 0.8 }}>
        {label}
      </Txt>
      <Txt variant="body" tone="onBrand">
        {value}
      </Txt>
    </View>
  );
}
