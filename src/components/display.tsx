import { Ionicons } from '@expo/vector-icons';
import { Pressable, View, type ViewStyle } from 'react-native';

import { Card, Txt, withAlpha } from '@/src/components/ui';
import { useTheme } from '@/src/theme/ThemeProvider';

type IconName = keyof typeof Ionicons.glyphMap;

/**
 * Display primitives shared across list and detail screens — the row, tile and
 * avatar shapes that were previously re-declared per screen.
 */

/** Rounded initial-letter avatar for a person or account. */
export function Avatar({ name, color, size = 44 }: { name: string; color: string; size?: number }) {
  const initial = (name.trim() || '?').charAt(0).toUpperCase();

  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2.9,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: withAlpha(color, 0.16),
      }}>
      <Txt variant={size >= 54 ? 'title' : size >= 40 ? 'heading' : 'body'} style={{ color }}>
        {initial}
      </Txt>
    </View>
  );
}

/**
 * Leading visual + title/subtitle + trailing value. The workhorse row used by
 * the transaction, wallet, category and khata lists.
 */
export function ListRow({
  leading,
  title,
  subtitle,
  value,
  valueColor,
  valueCaption,
  trailing,
  onPress,
  onLongPress,
  style,
}: {
  leading?: React.ReactNode;
  title: string;
  subtitle?: string;
  value?: string;
  valueColor?: string;
  valueCaption?: React.ReactNode;
  trailing?: React.ReactNode;
  onPress?: () => void;
  onLongPress?: () => void;
  style?: ViewStyle;
}) {
  const { colors, spacing } = useTheme();

  const content = (
    <Card
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
        ...style,
      }}>
      {leading}

      <View style={{ flex: 1, gap: 2 }}>
        <Txt variant="body" numberOfLines={1}>
          {title}
        </Txt>
        {subtitle ? (
          <Txt variant="caption" tone="faint" numberOfLines={1}>
            {subtitle}
          </Txt>
        ) : null}
      </View>

      {value || valueCaption ? (
        <View style={{ alignItems: 'flex-end', gap: 4 }}>
          {value ? (
            <Txt
              variant="body"
              numeric
              style={{ color: valueColor ?? colors.text, fontWeight: '700' }}>
              {value}
            </Txt>
          ) : null}
          {valueCaption}
        </View>
      ) : null}

      {trailing}
    </Card>
  );

  if (!onPress && !onLongPress) return content;

  return (
    <Pressable onPress={onPress} onLongPress={onLongPress} delayLongPress={350}>
      {content}
    </Pressable>
  );
}

/** Tappable settings/navigation row inside a grouped card. */
export function NavRow({
  icon,
  label,
  value,
  onPress,
}: {
  icon: IconName;
  label: string;
  value?: string;
  onPress: () => void;
}) {
  const { colors, spacing } = useTheme();

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
        padding: spacing.lg,
        opacity: pressed ? 0.6 : 1,
      })}>
      <Ionicons name={icon} size={18} color={colors.textMuted} />
      <Txt variant="body" style={{ flex: 1 }}>
        {label}
      </Txt>
      {value ? (
        <Txt variant="caption" tone="faint" numeric>
          {value}
        </Txt>
      ) : null}
      <Ionicons name="chevron-forward" size={16} color={colors.textFaint} />
    </Pressable>
  );
}

/** Labelled figure with a colour key — the summary tiles above charts. */
export function StatTile({
  label,
  value,
  color,
  style,
}: {
  label: string;
  value: string;
  color?: string;
  style?: ViewStyle;
}) {
  return (
    <Card style={{ flex: 1, gap: 4, ...style }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        {color ? (
          <View
            style={{
              width: 9,
              height: 9,
              borderRadius: 3,
              backgroundColor: color,
            }}
          />
        ) : null}
        <Txt variant="caption" tone="muted">
          {label}
        </Txt>
      </View>
      <Txt variant="heading" numeric style={color ? { color } : undefined}>
        {value}
      </Txt>
    </Card>
  );
}

/** Two figures side by side, e.g. "you will receive" / "you will pay". */
export function StatPair({
  left,
  right,
}: {
  left: { label: string; value: string; color?: string };
  right: { label: string; value: string; color?: string };
}) {
  return (
    <View style={{ flexDirection: 'row' }}>
      {[left, right].map((item, i) => (
        <View key={i} style={{ flex: 1, gap: 2 }}>
          <Txt variant="caption" tone="muted">
            {item.label}
          </Txt>
          <Txt variant="heading" numeric style={item.color ? { color: item.color } : undefined}>
            {item.value}
          </Txt>
        </View>
      ))}
    </View>
  );
}

/** Label/value line used in totals blocks. */
export function SummaryRow({
  label,
  value,
  emphasis,
}: {
  label: string;
  value: string;
  emphasis?: boolean;
}) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
      <Txt variant={emphasis ? 'heading' : 'body'} tone={emphasis ? 'default' : 'muted'}>
        {label}
      </Txt>
      <Txt variant={emphasis ? 'heading' : 'body'} numeric>
        {value}
      </Txt>
    </View>
  );
}
