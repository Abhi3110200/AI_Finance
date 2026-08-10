import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, Pressable, View } from 'react-native';

import { DateField } from '@/src/components/DateField';
import { Avatar } from '@/src/components/display';
import { AmountInput, SegmentedToggle } from '@/src/components/form';
import { FormScreen } from '@/src/components/Screen';
import { Button, Card, Field, Txt, withAlpha } from '@/src/components/ui';
import { formatMoney } from '@/src/lib/format';
import { scheduleDueReminders } from '@/src/lib/notifications';
import { useAuth } from '@/src/store/auth';
import { partyBalance, useFinance } from '@/src/store/finance';
import { swatches } from '@/src/theme/tokens';
import { useTheme } from '@/src/theme/ThemeProvider';
import type { LedgerDirection } from '@/src/types';

/**
 * Quick-add: person → amount → given/received → save.
 *
 * Everything optional (date, due date, note, receipt) hides behind "More" so
 * the default path stays a few taps. Typing a name that doesn't exist creates
 * the party inline — no separate "create person" step.
 */
export default function NewLedgerEntry() {
  const { colors, spacing, radius } = useTheme();
  const router = useRouter();
  const params = useLocalSearchParams<{
    partyId?: string;
    direction?: string;
  }>();

  const { user } = useAuth();
  const { parties, ledgerEntries, addParty, addLedgerEntry, updateLedgerEntry, notify } =
    useFinance();
  const currency = user?.currency ?? 'USD';

  const [direction, setDirection] = useState<LedgerDirection>(
    params.direction === 'got' ? 'got' : 'gave',
  );
  const [partyId, setPartyId] = useState(params.partyId ?? '');
  const [personQuery, setPersonQuery] = useState('');
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [date, setDate] = useState(new Date());
  const [dueDate, setDueDate] = useState<Date | null>(null);
  const [receiptUri, setReceiptUri] = useState<string | null>(null);
  const [showMore, setShowMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selected = parties.find((p) => p.id === partyId) ?? null;

  const matches = useMemo(() => {
    const needle = personQuery.trim().toLowerCase();
    const pool = [...parties].sort((a, b) => a.name.localeCompare(b.name));
    if (!needle) return pool.slice(0, 6);
    return pool.filter((p) => p.name.toLowerCase().includes(needle)).slice(0, 6);
  }, [parties, personQuery]);

  const exactMatch = parties.some(
    (p) => p.name.trim().toLowerCase() === personQuery.trim().toLowerCase(),
  );
  const canCreate = personQuery.trim().length > 0 && !exactMatch;
  const numericAmount = Number(amount.replace(/,/g, ''));
  const accent = direction === 'gave' ? colors.expense : colors.income;

  const pickReceipt = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Photos permission needed', 'Allow photo access to attach a receipt.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.6,
    });
    if (!result.canceled && result.assets[0]) setReceiptUri(result.assets[0].uri);
  };

  const save = async () => {
    setError(null);
    if (!numericAmount || numericAmount <= 0) return setError('Enter an amount greater than zero.');

    // Resolve the person: an existing selection, or create from what was typed.
    let resolvedId = partyId;
    let resolvedName = selected?.name ?? '';

    if (!resolvedId) {
      const typed = personQuery.trim();
      if (!typed) return setError('Pick or type a person.');

      const existing = parties.find((p) => p.name.trim().toLowerCase() === typed.toLowerCase());
      if (existing) {
        resolvedId = existing.id;
        resolvedName = existing.name;
      } else {
        const created = addParty({
          name: typed,
          color: swatches[parties.length % swatches.length],
        });
        resolvedId = created.id;
        resolvedName = created.name;
      }
    }

    const entry = addLedgerEntry({
      partyId: resolvedId,
      direction,
      amount: numericAmount,
      note: note.trim() || undefined,
      receiptUri: receiptUri ?? undefined,
      date: date.toISOString(),
      dueDate: dueDate ? dueDate.toISOString() : undefined,
    });

    // Only receivables with a due date get chased.
    if (dueDate && direction === 'gave') {
      const ids = await scheduleDueReminders({
        dueDate: dueDate.toISOString(),
        partyName: resolvedName,
        amountLabel: formatMoney(numericAmount, currency),
      });
      if (ids.length) updateLedgerEntry(entry.id, { reminderIds: ids });
    }

    const balance = partyBalance(resolvedId, [...ledgerEntries, entry]);
    notify({
      kind: 'khata',
      title: direction === 'gave' ? 'You gave' : 'You received',
      body: `${formatMoney(numericAmount, currency)} · ${resolvedName} · balance ${formatMoney(
        Math.abs(balance),
        currency,
      )} ${balance >= 0 ? 'to collect' : 'to pay'}`,
    });

    router.back();
  };

  return (
    <FormScreen
      title="Khata entry"
      footer={
        <Button
          title={direction === 'gave' ? 'Save — you gave' : 'Save — you received'}
          icon="checkmark-circle-outline"
          onPress={save}
          style={{ backgroundColor: accent }}
        />
      }>
      <View style={{ marginBottom: spacing.xl }}>
        <SegmentedToggle
          value={direction}
          onChange={setDirection}
          options={[
            { value: 'gave', label: 'You gave', tint: colors.expense },
            { value: 'got', label: 'You received', tint: colors.income },
          ]}
        />
      </View>

      <View style={{ marginBottom: spacing.xl }}>
        <AmountInput
          value={amount}
          onChangeText={setAmount}
          currency={currency}
          color={accent}
          autoFocus={!!partyId}
        />
      </View>

      {/* Person */}
      <Txt variant="label" tone="muted" style={{ marginBottom: spacing.sm }}>
        PERSON
      </Txt>

      {selected ? (
        <Card
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.md,
          }}>
          <Avatar name={selected.name} color={selected.color} size={40} />
          <Txt variant="body" style={{ flex: 1 }} numberOfLines={1}>
            {selected.name}
          </Txt>
          <Pressable
            onPress={() => {
              setPartyId('');
              setPersonQuery('');
            }}
            hitSlop={8}>
            <Txt variant="label" tone="brand">
              Change
            </Txt>
          </Pressable>
        </Card>
      ) : (
        <>
          <Field
            icon="person-outline"
            placeholder="Type a name"
            value={personQuery}
            onChangeText={setPersonQuery}
            autoCapitalize="words"
          />
          <View
            style={{
              flexDirection: 'row',
              flexWrap: 'wrap',
              gap: 8,
              marginTop: spacing.md,
            }}>
            {matches.map((p) => (
              <Pressable
                key={p.id}
                onPress={() => {
                  setPartyId(p.id);
                  setPersonQuery(p.name);
                }}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 6,
                  paddingHorizontal: 12,
                  paddingVertical: 8,
                  borderRadius: radius.pill,
                  backgroundColor: withAlpha(p.color, 0.14),
                }}>
                <View
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: 4,
                    backgroundColor: p.color,
                  }}
                />
                <Txt variant="caption">{p.name}</Txt>
              </Pressable>
            ))}
            {canCreate ? (
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 6,
                  paddingHorizontal: 12,
                  paddingVertical: 8,
                  borderRadius: radius.pill,
                  backgroundColor: colors.brandMuted,
                }}>
                <Ionicons name="add" size={13} color={colors.brand} />
                <Txt variant="caption" tone="brand">
                  “{personQuery.trim()}” will be created
                </Txt>
              </View>
            ) : null}
          </View>
        </>
      )}

      {/* Optional details */}
      <Pressable
        onPress={() => setShowMore((s) => !s)}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 6,
          marginTop: spacing.xl,
        }}>
        <Txt variant="label" tone="brand">
          {showMore ? 'Hide details' : 'Add date, due date, note or receipt'}
        </Txt>
        <Ionicons name={showMore ? 'chevron-up' : 'chevron-down'} size={14} color={colors.brand} />
      </Pressable>

      {showMore ? (
        <View style={{ gap: spacing.lg, marginTop: spacing.lg }}>
          <DateField label="Date" value={date} onChange={setDate} maximumDate={new Date()} />

          {dueDate ? (
            <View style={{ gap: spacing.sm }}>
              <DateField
                label="Due date"
                icon="alarm-outline"
                value={dueDate}
                onChange={setDueDate}
                minimumDate={date}
              />
              <Pressable onPress={() => setDueDate(null)} hitSlop={8}>
                <Txt variant="caption" tone="muted">
                  Remove due date
                </Txt>
              </Pressable>
            </View>
          ) : (
            <Button
              title="Set a due date"
              variant="ghost"
              size="md"
              icon="alarm-outline"
              onPress={() => setDueDate(new Date(Date.now() + 7 * 86_400_000))}
            />
          )}

          <Field
            label="Note"
            icon="create-outline"
            value={note}
            onChangeText={setNote}
            placeholder="What was this for?"
          />

          {receiptUri ? (
            <View style={{ gap: spacing.sm }}>
              <Txt variant="label" tone="muted">
                RECEIPT
              </Txt>
              <Image
                source={{ uri: receiptUri }}
                style={{ width: '100%', height: 180, borderRadius: radius.md }}
                contentFit="cover"
              />
              <Pressable onPress={() => setReceiptUri(null)} hitSlop={8}>
                <Txt variant="caption" tone="muted">
                  Remove receipt
                </Txt>
              </Pressable>
            </View>
          ) : (
            <Button
              title="Attach receipt photo"
              variant="ghost"
              size="md"
              icon="camera-outline"
              onPress={pickReceipt}
            />
          )}
        </View>
      ) : null}

      {error ? (
        <Txt variant="caption" tone="expense" style={{ marginTop: spacing.md }}>
          {error}
        </Txt>
      ) : null}
    </FormScreen>
  );
}
