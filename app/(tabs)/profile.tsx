import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, Switch, View } from 'react-native';

import { Avatar, NavRow } from '@/src/components/display';
import { Header, Screen } from '@/src/components/Screen';
import { Button, Card, Chip, Divider, GradientPanel, Txt } from '@/src/components/ui';
import { ledgerCsv, partiesCsv, shareCsv } from '@/src/lib/csv';
import { CURRENCIES, formatDate } from '@/src/lib/format';
import {
  cancelAllScheduled,
  ensureNotificationPermission,
  scheduleDailyReminder,
} from '@/src/lib/notifications';
import { useAuth } from '@/src/store/auth';
import { useFinance } from '@/src/store/finance';
import { useTheme, type ThemePreference } from '@/src/theme/ThemeProvider';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function Profile() {
  const { colors, spacing, preference, setPreference } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user, signOut, updateUser } = useAuth();
  const {
    wallets,
    categories,
    transactions,
    invoices,
    parties,
    ledgerEntries,
    notifications,
    notificationsEnabled,
    setNotificationsEnabled,
    resetAll,
  } = useFinance();

  const [reminderOn, setReminderOn] = useState(false);
  const [exporting, setExporting] = useState<'ledger' | 'parties' | null>(null);

  const runExport = async (kind: 'ledger' | 'parties') => {
    if (!ledgerEntries.length && !parties.length) {
      Alert.alert('Nothing to export', 'Add some khata entries first.');
      return;
    }

    setExporting(kind);
    try {
      const stamp = new Date().toISOString().slice(0, 10);
      await shareCsv(
        kind === 'ledger' ? ledgerCsv(ledgerEntries, parties) : partiesCsv(parties, ledgerEntries),
        `${kind === 'ledger' ? 'Khata' : 'People'}-${stamp}.csv`,
      );
    } catch (e) {
      Alert.alert('Export failed', e instanceof Error ? e.message : 'Could not write the file.');
    } finally {
      setExporting(null);
    }
  };

  const toggleNotifications = async (value: boolean) => {
    setNotificationsEnabled(value);
    if (value) {
      const granted = await ensureNotificationPermission();
      if (!granted) {
        Alert.alert(
          'Notifications blocked',
          'Enable notifications for Ledgerly in your device settings to receive alerts.',
        );
      }
    } else {
      setReminderOn(false);
      await cancelAllScheduled();
    }
  };

  const toggleReminder = async (value: boolean) => {
    if (value) {
      const id = await scheduleDailyReminder(20, 0);
      if (!id) {
        Alert.alert('Permission needed', 'Allow notifications first to schedule the reminder.');
        return;
      }
      setReminderOn(true);
    } else {
      await cancelAllScheduled();
      setReminderOn(false);
    }
  };

  const confirmReset = () =>
    Alert.alert(
      'Erase all data?',
      'Wallets, categories, transactions and invoices for this account will be deleted.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Erase', style: 'destructive', onPress: resetAll },
      ],
    );

  return (
    <Screen contentStyle={{paddingBottom: 60 + insets.bottom}} header={<Header title="Profile" subtitle={user?.email} />}>
      <GradientPanel style={{ gap: spacing.lg, marginBottom: spacing.lg }}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.md,
          }}>
          <Avatar name={user?.name ?? 'U'} color="#FFFFFF" size={54} />
          <View style={{ flex: 1 }}>
            <Txt variant="heading" tone="onBrand" numberOfLines={1}>
              {user?.name}
            </Txt>
            <Txt variant="caption" tone="onBrand" style={{ opacity: 0.82 }}>
              Member since {user ? formatDate(user.createdAt) : '—'}
            </Txt>
          </View>
        </View>

        <View style={{ flexDirection: 'row', gap: spacing.lg }}>
          <MiniStat label="Wallets" value={wallets.length} />
          <MiniStat label="Transactions" value={transactions.length} />
          <MiniStat label="Invoices" value={invoices.length} />
        </View>
      </GradientPanel>

      {/* Appearance */}
      <Card style={{ gap: spacing.lg, marginBottom: spacing.lg }}>
        <Txt variant="heading">Appearance</Txt>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {(['system', 'light', 'dark'] as ThemePreference[]).map((p) => (
            <Chip
              key={p}
              label={p[0].toUpperCase() + p.slice(1)}
              icon={
                p === 'system'
                  ? 'phone-portrait-outline'
                  : p === 'light'
                    ? 'sunny-outline'
                    : 'moon-outline'
              }
              selected={preference === p}
              onPress={() => setPreference(p)}
            />
          ))}
        </View>
        <Txt variant="caption" tone="faint">
          “System” follows your device&apos;s light/dark setting.
        </Txt>
      </Card>

      {/* Currency */}
      <Card style={{ gap: spacing.md, marginBottom: spacing.lg }}>
        <Txt variant="heading">Currency</Txt>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8 }}>
          {CURRENCIES.map((c) => (
            <Chip
              key={c.code}
              label={`${c.symbol} ${c.code}`}
              selected={user?.currency === c.code}
              onPress={() => updateUser({ currency: c.code })}
            />
          ))}
        </ScrollView>
      </Card>

      {/* Notifications */}
      <Card style={{ gap: spacing.lg, marginBottom: spacing.lg }}>
        <Txt variant="heading">Notifications</Txt>

        <ToggleRow
          label="In-app alerts"
          hint={`${notifications.length} in your history`}
          value={notificationsEnabled}
          onChange={toggleNotifications}
        />
        <Divider />
        <ToggleRow
          label="Daily 8pm reminder"
          hint="A nudge to log the day's spending"
          value={reminderOn}
          onChange={toggleReminder}
        />

        <Pressable
          onPress={() => router.push('/notifications')}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Txt variant="label" tone="brand">
            Open notification history
          </Txt>
          <Ionicons name="chevron-forward" size={14} color={colors.brand} />
        </Pressable>
      </Card>

      {/* Export */}
      <Card style={{ gap: spacing.md, marginBottom: spacing.lg }}>
        <Txt variant="heading">Export</Txt>
        <Txt variant="caption" tone="muted">
          CSV opens in Excel, Google Sheets and Numbers.
        </Txt>
        <View style={{ flexDirection: 'row', gap: spacing.md }}>
          <Button
            title="Khata CSV"
            icon="download-outline"
            variant="secondary"
            size="md"
            style={{ flex: 1 }}
            loading={exporting === 'ledger'}
            onPress={() => runExport('ledger')}
          />
          <Button
            title="People CSV"
            icon="people-outline"
            variant="secondary"
            size="md"
            style={{ flex: 1 }}
            loading={exporting === 'parties'}
            onPress={() => runExport('parties')}
          />
        </View>
      </Card>

      {/* Data */}
      <Card padded={false} style={{ marginBottom: spacing.lg, overflow: 'hidden' }}>
        <NavRow
          icon="people-outline"
          label="Khata people"
          value={`${parties.length}`}
          onPress={() => router.push('/khata')}
        />
        <Divider />
        <NavRow
          icon="wallet-outline"
          label="Wallets"
          value={`${wallets.length}`}
          onPress={() => router.push('/wallet')}
        />
        <Divider />
        <NavRow
          icon="pricetags-outline"
          label="Categories"
          value={`${categories.length}`}
          onPress={() => router.push('/category')}
        />
        <Divider />
        <NavRow
          icon="document-text-outline"
          label="Invoices"
          value={`${invoices.length}`}
          onPress={() => router.push('/invoices')}
        />
      </Card>

      <View style={{ gap: spacing.md }}>
        <Button
          title="Erase all data"
          variant="danger"
          icon="trash-outline"
          onPress={confirmReset}
        />
        <Button title="Sign out" variant="ghost" icon="log-out-outline" onPress={signOut} />
      </View>

      <Txt variant="caption" tone="faint" style={{ textAlign: 'center', marginTop: spacing.xl }}>
        Ledgerly · data stored on this device
      </Txt>
    </Screen>
  );
}

function MiniStat({ label, value }: { label: string; value: number }) {
  return (
    <View style={{ flex: 1 }}>
      <Txt variant="heading" tone="onBrand" numeric>
        {value}
      </Txt>
      <Txt variant="caption" tone="onBrand" style={{ opacity: 0.8 }}>
        {label}
      </Txt>
    </View>
  );
}

function ToggleRow({
  label,
  hint,
  value,
  onChange,
}: {
  label: string;
  hint: string;
  value: boolean;
  onChange: (next: boolean) => void;
}) {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <View style={{ flex: 1 }}>
        <Txt variant="body">{label}</Txt>
        <Txt variant="caption" tone="faint">
          {hint}
        </Txt>
      </View>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ true: colors.brand, false: colors.surfaceSunken }}
        thumbColor="#FFFFFF"
      />
    </View>
  );
}
