import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { forwardRef, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  type PressableProps,
  StyleSheet,
  Text,
  type TextProps,
  TextInput,
  type TextInputProps,
  View,
  type ViewProps,
  type ViewStyle,
} from 'react-native';

import { useTheme } from '@/src/theme/ThemeProvider';

type IconName = keyof typeof Ionicons.glyphMap;

/* -------------------------------------------------------------------------- */
/* Typography                                                                  */
/* -------------------------------------------------------------------------- */

type VariantKey = 'display' | 'title' | 'heading' | 'body' | 'label' | 'caption';
type Tone = 'default' | 'muted' | 'faint' | 'brand' | 'income' | 'expense' | 'onBrand';

export function Txt({
  variant = 'body',
  tone = 'default',
  style,
  numeric,
  ...rest
}: TextProps & { variant?: VariantKey; tone?: Tone; numeric?: boolean }) {
  const { colors, typography } = useTheme();
  const toneColor = {
    default: colors.text,
    muted: colors.textMuted,
    faint: colors.textFaint,
    brand: colors.brand,
    income: colors.income,
    expense: colors.expense,
    onBrand: '#FFFFFF',
  }[tone];

  return (
    <Text
      {...rest}
      style={[
        typography[variant],
        { color: toneColor },
        numeric && { fontVariant: ['tabular-nums'] },
        style,
      ]}
    />
  );
}

/* -------------------------------------------------------------------------- */
/* Surfaces                                                                    */
/* -------------------------------------------------------------------------- */

export function Card({
  style,
  padded = true,
  tone = 'surface',
  ...rest
}: ViewProps & { padded?: boolean; tone?: 'surface' | 'sunken' | 'outline' }) {
  const { colors, radius, spacing, isDark } = useTheme();

  return (
    <View
      {...rest}
      style={[
        {
          backgroundColor: tone === 'sunken' ? colors.surfaceSunken : colors.surface,
          borderRadius: radius.lg,
          borderWidth: StyleSheet.hairlineWidth,
          borderColor: colors.border,
          padding: padded ? spacing.lg : 0,
        },
        tone === 'outline' && { backgroundColor: 'transparent' },
        !isDark && tone === 'surface' && shadow(colors.shadow),
        style,
      ]}
    />
  );
}

function shadow(color: string): ViewStyle {
  return Platform.select<ViewStyle>({
    ios: {
      shadowColor: color,
      shadowOpacity: 0.07,
      shadowRadius: 18,
      shadowOffset: { width: 0, height: 8 },
    },
    android: { elevation: 2 },
    default: {},
  })!;
}

export function Divider({ style }: { style?: ViewStyle }) {
  const { colors } = useTheme();
  return (
    <View style={[{ height: StyleSheet.hairlineWidth, backgroundColor: colors.border }, style]} />
  );
}

/* -------------------------------------------------------------------------- */
/* Buttons                                                                     */
/* -------------------------------------------------------------------------- */

type ButtonProps = PressableProps & {
  title: string;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'md' | 'lg';
  icon?: IconName;
  loading?: boolean;
  full?: boolean;
};

export function Button({
  title,
  variant = 'primary',
  size = 'lg',
  icon,
  loading,
  full = true,
  disabled,
  style,
  onPress,
  ...rest
}: ButtonProps) {
  const { colors, radius } = useTheme();
  const height = size === 'lg' ? 54 : 44;
  const isDisabled = disabled || loading;

  const palette = {
    primary: { bg: colors.brand, fg: '#FFFFFF', border: 'transparent' },
    secondary: {
      bg: colors.brandMuted,
      fg: colors.brand,
      border: 'transparent',
    },
    ghost: { bg: 'transparent', fg: colors.text, border: colors.border },
    danger: {
      bg: colors.expenseMuted,
      fg: colors.expense,
      border: 'transparent',
    },
  }[variant];

  return (
    <Pressable
      {...rest}
      disabled={isDisabled}
      onPress={(e) => {
        if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
        onPress?.(e);
      }}
      style={({ pressed }) => [
        {
          height,
          borderRadius: radius.md,
          backgroundColor: palette.bg,
          borderWidth: variant === 'ghost' ? StyleSheet.hairlineWidth : 0,
          borderColor: palette.border,
          alignItems: 'center',
          justifyContent: 'center',
          flexDirection: 'row',
          gap: 8,
          paddingHorizontal: 20,
          alignSelf: full ? 'stretch' : 'flex-start',
          opacity: isDisabled ? 0.5 : pressed ? 0.85 : 1,
          transform: [{ scale: pressed && !isDisabled ? 0.985 : 1 }],
        },
        style as ViewStyle,
      ]}>
      {loading ? (
        <ActivityIndicator color={palette.fg} />
      ) : (
        <>
          {icon ? <Ionicons name={icon} size={18} color={palette.fg} /> : null}
          <Text
            style={{
              color: palette.fg,
              fontSize: size === 'lg' ? 16 : 14,
              fontWeight: '700',
            }}>
            {title}
          </Text>
        </>
      )}
    </Pressable>
  );
}

export function IconButton({
  icon,
  onPress,
  tone = 'surface',
  size = 40,
  accessibilityLabel,
}: {
  icon: IconName;
  onPress?: () => void;
  tone?: 'surface' | 'brand' | 'plain';
  size?: number;
  accessibilityLabel?: string;
}) {
  const { colors, radius } = useTheme();
  const bg =
    tone === 'brand' ? colors.brand : tone === 'plain' ? 'transparent' : colors.surfaceSunken;
  const fg = tone === 'brand' ? '#FFFFFF' : colors.text;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? icon}
      onPress={() => {
        if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
        onPress?.();
      }}
      style={({ pressed }) => ({
        width: size,
        height: size,
        borderRadius: radius.md,
        backgroundColor: bg,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: pressed ? 0.7 : 1,
      })}>
      <Ionicons name={icon} size={size * 0.5} color={fg} />
    </Pressable>
  );
}

/* -------------------------------------------------------------------------- */
/* Inputs                                                                      */
/* -------------------------------------------------------------------------- */

type FieldProps = TextInputProps & {
  label?: string;
  icon?: IconName;
  error?: string | null;
  right?: ReactNode;
};

export const Field = forwardRef<TextInput, FieldProps>(function Field(
  { label, icon, error, right, style, ...rest },
  ref,
) {
  const { colors, radius, spacing } = useTheme();

  return (
    <View style={{ gap: spacing.sm }}>
      {label ? (
        <Txt variant="label" tone="muted">
          {label}
        </Txt>
      ) : null}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.md,
          minHeight: 54,
          paddingHorizontal: spacing.lg,
          borderRadius: radius.md,
          backgroundColor: colors.surfaceSunken,
          borderWidth: StyleSheet.hairlineWidth,
          borderColor: error ? colors.expense : colors.border,
        }}>
        {icon ? <Ionicons name={icon} size={18} color={colors.textMuted} /> : null}
        <TextInput
          ref={ref}
          placeholderTextColor={colors.textFaint}
          {...rest}
          style={[
            {
              flex: 1,
              color: colors.text,
              fontSize: 15,
              fontWeight: '500',
              paddingVertical: 14,
            },
            style,
          ]}
        />
        {right}
      </View>
      {error ? (
        <Txt variant="caption" tone="expense">
          {error}
        </Txt>
      ) : null}
    </View>
  );
});

/* -------------------------------------------------------------------------- */
/* Small display pieces                                                        */
/* -------------------------------------------------------------------------- */

export function Chip({
  label,
  selected,
  onPress,
  color,
  icon,
}: {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  color?: string;
  icon?: IconName;
}) {
  const { colors, radius } = useTheme();
  const accent = color ?? colors.brand;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: 14,
        paddingVertical: 9,
        borderRadius: radius.pill,
        backgroundColor: selected ? accent : colors.surfaceSunken,
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: selected ? accent : colors.border,
        opacity: pressed ? 0.75 : 1,
      })}>
      {icon ? (
        <Ionicons name={icon} size={14} color={selected ? '#FFFFFF' : colors.textMuted} />
      ) : null}
      <Text
        style={{
          fontSize: 13,
          fontWeight: '600',
          color: selected ? '#FFFFFF' : colors.textMuted,
        }}>
        {label}
      </Text>
    </Pressable>
  );
}

export function Badge({ label, color }: { label: string; color: string }) {
  const { radius } = useTheme();
  return (
    <View
      style={{
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: radius.pill,
        backgroundColor: withAlpha(color, 0.16),
      }}>
      <Text style={{ color, fontSize: 11, fontWeight: '800', letterSpacing: 0.4 }}>
        {label.toUpperCase()}
      </Text>
    </View>
  );
}

export function IconBubble({
  icon,
  color,
  size = 44,
}: {
  icon: IconName;
  color: string;
  size?: number;
}) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 3,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: withAlpha(color, 0.16),
      }}>
      <Ionicons name={icon} size={size * 0.46} color={color} />
    </View>
  );
}

export function SectionHeader({
  title,
  actionLabel,
  onAction,
}: {
  title: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 12,
      }}>
      <Txt variant="heading">{title}</Txt>
      {actionLabel ? (
        <Pressable onPress={onAction} hitSlop={8}>
          <Txt variant="label" tone="brand">
            {actionLabel}
          </Txt>
        </Pressable>
      ) : null}
    </View>
  );
}

export function EmptyState({
  icon,
  title,
  subtitle,
  actionLabel,
  onAction,
}: {
  icon: IconName;
  title: string;
  subtitle: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  const { colors, spacing } = useTheme();
  return (
    <View
      style={{
        alignItems: 'center',
        paddingVertical: spacing.xxl,
        gap: spacing.md,
      }}>
      <IconBubble icon={icon} color={colors.brand} size={64} />
      <Txt variant="heading">{title}</Txt>
      <Txt variant="body" tone="muted" style={{ textAlign: 'center', maxWidth: 280 }}>
        {subtitle}
      </Txt>
      {actionLabel ? (
        <Button title={actionLabel} onPress={onAction} full={false} size="md" />
      ) : null}
    </View>
  );
}

export function GradientPanel({
  children,
  style,
  colors: override,
}: {
  children: ReactNode;
  style?: ViewStyle;
  colors?: readonly string[];
}) {
  const { colors, radius } = useTheme();
  const stops = (override ?? colors.heroGradient) as unknown as readonly [
    string,
    string,
    ...string[],
  ];

  return (
    <LinearGradient
      colors={stops}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[{ borderRadius: radius.xl, padding: 22, overflow: 'hidden' }, style]}>
      {children}
    </LinearGradient>
  );
}

/** Expands a `#RRGGBB` string into an `rgba()` string with the given alpha. */
export function withAlpha(hex: string, alpha: number) {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const int = parseInt(full, 16);
  const r = (int >> 16) & 255;
  const g = (int >> 8) & 255;
  const b = int & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
