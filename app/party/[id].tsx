import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, Pressable, View } from 'react-native';

import { Avatar } from '@/src/components/display';
import { Header, Screen } from '@/src/components/Screen';
import { Badge, Button, Card, EmptyState, IconButton, Txt, withAlpha } from '@/src/components/ui';
import { formatDate, formatMoney } from '@/src/lib/format';
import { khataStatementHtml, sharePdf } from '@/src/lib/pdf';
import {
  overdueDays,
  sendViaEmail,
  sendViaSms,
  sendViaWhatsApp,
  type ReminderChannel,
  type ReminderContext,
} from '@/src/lib/reminders';
import { useAuth } from '@/src/store/auth';
import { partyBalance, useFinance } from '@/src/store/finance';
import { useTheme } from '@/src/theme/ThemeProvider';

export default function PartyDetail() {
  const { colors, spacing, radius } = useTheme();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const { parties, ledgerEntries, settleEntry, removeLedgerEntry, removeParty } = useFinance();
  const currency = user?.currency ?? 'USD';

  const [busy, setBusy] = useState<ReminderChannel | 'pdf' | null>(null);

  const party = parties.find((p) => p.id === id);

  const entries = useMemo(
    () =>
      ledgerEntries
        .filter((e) => e.partyId === id)
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()),
    [ledgerEntries, id],
  );

  const balance = party ? partyBalance(party.id, ledgerEntries) : 0;

  /** Oldest unsettled receivable due date — what the reminder text refers to. */
  const dueDate = useMemo(
    () =>
      entries
        .filter((e) => !e.settled && e.direction === 'gave' && e.dueDate)
        .map((e) => e.dueDate!)
        .sort()[0],
    [entries],
  );

  if (!party) {
    return (
      <Screen header={<Header title="Not found" back />}>
        <Card>
          <EmptyState
            icon="person-outline"
            title="Person not found"
            subtitle="They may have been deleted."
            actionLabel="Back to Khata"
            onAction={() => router.replace('/khata')}
          />
        </Card>
      </Screen>
    );
  }

  const ctx: ReminderContext = {
    party,
    balance,
    currency,
    dueDate,
    senderName: user?.name ?? 'Me',
  };

  const late = overdueDays(dueDate);

  const remind = async (channel: ReminderChannel) => {
    setBusy(channel);
    try {
      const outcome =
        channel === 'whatsapp'
          ? await sendViaWhatsApp(ctx)
          : channel === 'sms'
            ? await sendViaSms(ctx)
            : await sendViaEmail(ctx, { party, entries, user: user! });

      if (outcome === 'unavailable') {
        Alert.alert(
          'Not available',
          channel === 'email'
            ? party.email
              ? 'No mail account is set up on this device.'
              : `Add an email address for ${party.name} first.`
            : party.phone
              ? `${channel === 'sms' ? 'Messaging' : 'WhatsApp'} isn't available on this device.`
              : `Add a phone number for ${party.name} first.`,
        );
      }
    } catch (e) {
      Alert.alert('Could not send', e instanceof Error ? e.message : 'Something went wrong.');
    } finally {
      setBusy(null);
    }
  };

  const shareStatement = async () => {
    if (!user) return;
    setBusy('pdf');
    try {
      await sharePdf(khataStatementHtml(party, entries, user), `Khata-${party.name}.pdf`);
    } catch (e) {
      Alert.alert('Export failed', e instanceof Error ? e.message : 'Could not create the PDF.');
    } finally {
      setBusy(null);
    }
  };

  const confirmDeleteParty = () =>
    Alert.alert(
      `Delete ${party.name}?`,
      entries.length
        ? `${entries.length} entr${entries.length === 1 ? 'y' : 'ies'} will be deleted too.`
        : 'This person has no entries.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            removeParty(party.id);
            router.replace('/khata');
          },
        },
      ],
    );

  return (
    <Screen
      header={
        <Header
          title={party.name}
          subtitle={party.phone ?? party.email ?? 'No contact details'}
          back
          action="share"
          actionLabel="Share statement"
          onAction={shareStatement}
        />
      }>
      {/* Balance */}
      <Card style={{ gap: spacing.lg, marginBottom: spacing.lg }}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.md,
          }}>
          <Avatar name={party.name} color={party.color} size={48} />
          <View style={{ flex: 1 }}>
            <Txt variant="caption" tone="muted">
              {balance > 0 ? 'They owe you' : balance < 0 ? 'You owe them' : 'All settled'}
            </Txt>
            <Txt
              variant="display"
              numeric
              style={{
                color: balance > 0 ? colors.income : balance < 0 ? colors.expense : colors.text,
              }}>
              {formatMoney(Math.abs(balance), currency)}
            </Txt>
          </View>
          <IconButton
            icon="trash-outline"
            accessibilityLabel={`Delete ${party.name}`}
            onPress={confirmDeleteParty}
          />
        </View>

        {late > 0 ? (
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 8,
              padding: spacing.md,
              borderRadius: radius.sm,
              backgroundColor: withAlpha(colors.warning, 0.14),
            }}>
            <Ionicons name="alarm-outline" size={16} color={colors.warning} />
            <Txt variant="caption" style={{ color: colors.warning, flex: 1 }}>
              Overdue by {late} day{late === 1 ? '' : 's'} (due {formatDate(dueDate!)})
            </Txt>
          </View>
        ) : null}

        <View style={{ flexDirection: 'row', gap: spacing.md }}>
          <Button
            title="You gave"
            variant="danger"
            size="md"
            style={{ flex: 1 }}
            onPress={() => router.push(`/ledger/new?partyId=${party.id}&direction=gave`)}
          />
          <Button
            title="You got"
            variant="secondary"
            size="md"
            style={{ flex: 1 }}
            onPress={() => router.push(`/ledger/new?partyId=${party.id}&direction=got`)}
          />
        </View>
      </Card>

      {/* Reminders */}
      {balance > 0 ? (
        <Card style={{ gap: spacing.md, marginBottom: spacing.lg }}>
          <Txt variant="heading">Send a reminder</Txt>
          <Txt variant="caption" tone="muted">
            WhatsApp and SMS send the message text. Email also attaches the PDF statement.
          </Txt>
          <View style={{ flexDirection: 'row', gap: spacing.md }}>
            <Button
              title="WhatsApp"
              icon="logo-whatsapp"
              variant="secondary"
              size="md"
              style={{ flex: 1 }}
              loading={busy === 'whatsapp'}
              onPress={() => remind('whatsapp')}
            />
            <Button
              title="SMS"
              icon="chatbubble-outline"
              variant="secondary"
              size="md"
              style={{ flex: 1 }}
              loading={busy === 'sms'}
              onPress={() => remind('sms')}
            />
          </View>
          <Button
            title="Email with PDF statement"
            icon="mail-outline"
            variant="ghost"
            size="md"
            loading={busy === 'email'}
            onPress={() => remind('email')}
          />
        </Card>
      ) : null}

      {/* History */}
      <Txt variant="heading" style={{ marginBottom: spacing.md }}>
        History
      </Txt>

      {entries.length === 0 ? (
        <Card>
          <EmptyState
            icon="receipt-outline"
            title="No entries yet"
            subtitle={`Record what you gave or received from ${party.name}.`}
            actionLabel="Add entry"
            onAction={() => router.push(`/ledger/new?partyId=${party.id}`)}
          />
        </Card>
      ) : (
        <View style={{ gap: spacing.md }}>
          {entries.map((entry) => {
            const isGave = entry.direction === 'gave';
            const accent = isGave ? colors.expense : colors.income;
            const entryLate =
              !entry.settled && entry.dueDate && new Date(entry.dueDate) < new Date();

            return (
              <Card key={entry.id} style={{ gap: spacing.md, opacity: entry.settled ? 0.65 : 1 }}>
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'flex-start',
                    gap: spacing.md,
                  }}>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Txt variant="body">{isGave ? 'You gave' : 'You received'}</Txt>
                    <Txt variant="caption" tone="faint">
                      {formatDate(entry.date)}
                      {entry.dueDate ? ` · due ${formatDate(entry.dueDate)}` : ''}
                    </Txt>
                    {entry.note ? (
                      <Txt variant="caption" tone="muted">
                        {entry.note}
                      </Txt>
                    ) : null}
                  </View>
                  <View style={{ alignItems: 'flex-end', gap: 6 }}>
                    <Txt variant="body" numeric style={{ color: accent, fontWeight: '700' }}>
                      {isGave ? '−' : '+'}
                      {formatMoney(entry.amount, currency)}
                    </Txt>
                    {entry.settled ? (
                      <Badge label="settled" color={colors.income} />
                    ) : entryLate ? (
                      <Badge label="overdue" color={colors.warning} />
                    ) : null}
                  </View>
                </View>

                {entry.receiptUri ? (
                  <Image
                    source={{ uri: entry.receiptUri }}
                    style={{
                      width: '100%',
                      height: 140,
                      borderRadius: radius.sm,
                    }}
                    contentFit="cover"
                  />
                ) : null}

                <View style={{ flexDirection: 'row', gap: spacing.lg }}>
                  {!entry.settled ? (
                    <Pressable onPress={() => settleEntry(entry.id)} hitSlop={8}>
                      <Txt variant="label" tone="brand">
                        Mark settled
                      </Txt>
                    </Pressable>
                  ) : null}
                  <Pressable
                    onPress={() =>
                      Alert.alert('Delete entry?', 'This cannot be undone.', [
                        { text: 'Cancel', style: 'cancel' },
                        {
                          text: 'Delete',
                          style: 'destructive',
                          onPress: () => removeLedgerEntry(entry.id),
                        },
                      ])
                    }
                    hitSlop={8}>
                    <Txt variant="label" tone="muted">
                      Delete
                    </Txt>
                  </Pressable>
                </View>
              </Card>
            );
          })}
        </View>
      )}
    </Screen>
  );
}
