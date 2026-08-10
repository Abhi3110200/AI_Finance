import { Pressable, View } from 'react-native';

import { Header, Screen } from '@/src/components/Screen';
import { Card, EmptyState, IconBubble, Txt } from '@/src/components/ui';
import { formatRelative } from '@/src/lib/format';
import { useFinance } from '@/src/store/finance';
import { useTheme } from '@/src/theme/ThemeProvider';
import type { AppNotification } from '@/src/types';

export default function Notifications() {
  const { colors, spacing } = useTheme();
  const { notifications, markNotificationRead, markAllNotificationsRead, clearNotifications } =
    useFinance();

  const meta = (kind: AppNotification['kind']) =>
    ({
      transaction: {
        icon: 'swap-vertical-outline' as const,
        color: colors.brand,
      },
      invoice: { icon: 'document-text-outline' as const, color: colors.info },
      budget: { icon: 'speedometer-outline' as const, color: colors.warning },
      khata: { icon: 'people-outline' as const, color: colors.warning },
      system: { icon: 'sparkles-outline' as const, color: colors.income },
    })[kind];

  const unread = notifications.filter((n) => !n.read).length;

  return (
    <Screen
      header={
        <Header
          title="Notifications"
          subtitle={unread ? `${unread} unread` : 'All caught up'}
          back
        />
      }>
      {notifications.length > 0 ? (
        <View
          style={{
            flexDirection: 'row',
            gap: spacing.lg,
            marginBottom: spacing.lg,
          }}>
          <Pressable onPress={markAllNotificationsRead} hitSlop={8}>
            <Txt variant="label" tone="brand">
              Mark all read
            </Txt>
          </Pressable>
          <Pressable onPress={clearNotifications} hitSlop={8}>
            <Txt variant="label" tone="muted">
              Clear all
            </Txt>
          </Pressable>
        </View>
      ) : null}

      {notifications.length === 0 ? (
        <Card>
          <EmptyState
            icon="notifications-off-outline"
            title="No notifications"
            subtitle="Activity like new transactions and invoice updates will show up here."
          />
        </Card>
      ) : (
        <View style={{ gap: spacing.md }}>
          {notifications.map((n) => {
            const { icon, color } = meta(n.kind);
            return (
              <Pressable key={n.id} onPress={() => markNotificationRead(n.id)}>
                <Card
                  style={{
                    flexDirection: 'row',
                    gap: spacing.md,
                    opacity: n.read ? 0.62 : 1,
                    borderColor: n.read ? colors.border : color,
                    borderWidth: n.read ? 1 : 1.5,
                  }}>
                  <IconBubble icon={icon} color={color} />
                  <View style={{ flex: 1, gap: 2 }}>
                    <Txt variant="body">{n.title}</Txt>
                    <Txt variant="caption" tone="muted">
                      {n.body}
                    </Txt>
                    <Txt variant="caption" tone="faint">
                      {formatRelative(n.date)}
                    </Txt>
                  </View>
                  {!n.read ? (
                    <View
                      style={{
                        width: 8,
                        height: 8,
                        borderRadius: 4,
                        backgroundColor: color,
                        marginTop: 6,
                      }}
                    />
                  ) : null}
                </Card>
              </Pressable>
            );
          })}
        </View>
      )}
    </Screen>
  );
}
