import { useRouter } from 'expo-router';
import { Alert, View } from 'react-native';

import { Header, Screen } from '@/src/components/Screen';
import { Badge, Button, Card, EmptyState, IconBubble, IconButton, Txt } from '@/src/components/ui';
import { formatMoney } from '@/src/lib/format';
import { useAuth } from '@/src/store/auth';
import { walletMeta } from '@/src/store/defaults';
import { totalBalance, useFinance, walletBalance } from '@/src/store/finance';
import { useTheme } from '@/src/theme/ThemeProvider';
import type { Wallet } from '@/src/types';

export default function Wallets() {
  const { colors, spacing } = useTheme();
  const router = useRouter();
  const { user } = useAuth();
  const { wallets, transactions, removeWallet } = useFinance();
  const currency = user?.currency ?? 'USD';

  const confirmRemove = (wallet: Wallet) => {
    const count = transactions.filter((t) => t.walletId === wallet.id).length;
    Alert.alert(
      `Delete ${wallet.name}?`,
      count
        ? `${count} transaction(s) in this wallet will be deleted too.`
        : 'This wallet has no transactions.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => removeWallet(wallet.id),
        },
      ],
    );
  };

  return (
    <Screen
      header={
        <Header
          title="Wallets"
          subtitle={`${formatMoney(totalBalance(wallets, transactions), currency)} across ${wallets.length} wallet(s)`}
          back
          action="add"
          actionLabel="Add wallet"
          onAction={() => router.push('/wallet/new')}
        />
      }>
      {wallets.length === 0 ? (
        <Card>
          <EmptyState
            icon="wallet-outline"
            title="No wallets"
            subtitle="Cash, bank, credit or mobile money — add the accounts you actually use."
            actionLabel="Add wallet"
            onAction={() => router.push('/wallet/new')}
          />
        </Card>
      ) : (
        <View style={{ gap: spacing.md }}>
          {wallets.map((wallet) => {
            const meta = walletMeta(wallet.kind);
            const balance = walletBalance(wallet, transactions);
            const count = transactions.filter((t) => t.walletId === wallet.id).length;

            return (
              <Card key={wallet.id} style={{ gap: spacing.lg }}>
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: spacing.md,
                  }}>
                  <IconBubble icon={meta.icon} color={wallet.color} />
                  <View style={{ flex: 1 }}>
                    <Txt variant="body" numberOfLines={1}>
                      {wallet.name}
                    </Txt>
                    <Txt variant="caption" tone="faint">
                      {count} transaction(s)
                      {wallet.reference ? ` · ••${wallet.reference}` : ''}
                    </Txt>
                  </View>
                  <IconButton
                    icon="trash-outline"
                    tone="plain"
                    accessibilityLabel={`Delete ${wallet.name}`}
                    onPress={() => confirmRemove(wallet)}
                  />
                </View>

                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'flex-end',
                    justifyContent: 'space-between',
                  }}>
                  <View>
                    <Txt variant="caption" tone="muted">
                      Current balance
                    </Txt>
                    <Txt
                      variant="title"
                      numeric
                      style={{
                        color: balance < 0 ? colors.expense : colors.text,
                      }}>
                      {formatMoney(balance, currency)}
                    </Txt>
                  </View>
                  <Badge label={meta.label} color={wallet.color} />
                </View>
              </Card>
            );
          })}

          <Button
            title="Add another wallet"
            variant="ghost"
            icon="add"
            onPress={() => router.push('/wallet/new')}
          />
        </View>
      )}
    </Screen>
  );
}
