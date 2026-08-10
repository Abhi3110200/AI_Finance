import { Ionicons } from '@expo/vector-icons';
import { Pressable, TextInput, View } from 'react-native';

import { Card, Txt, withAlpha } from '@/src/components/ui';
import { currencySymbol } from '@/src/lib/format';
import { swatches } from '@/src/theme/tokens';
import { useTheme } from '@/src/theme/ThemeProvider';

/**
 * Form controls shared across the create/edit screens. Each of these was
 * duplicated in three or more screens before being lifted here.
 */

/** Two-or-more-way switch, e.g. expense/income or gave/got. */
export function SegmentedToggle<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string; tint?: string }[];
  value: T;
  onChange: (next: T) => void;
}) {
  const { colors, radius } = useTheme();

  return (
    <View
      style={{
        flexDirection: 'row',
        padding: 4,
        borderRadius: radius.md,
        backgroundColor: colors.surfaceSunken,
      }}>
      {options.map((option) => {
        const active = value === option.value;
        const tint = option.tint ?? colors.brand;

        return (
          <Pressable
            key={option.value}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            onPress={() => onChange(option.value)}
            style={{
              flex: 1,
              paddingVertical: 11,
              borderRadius: radius.sm,
              alignItems: 'center',
              backgroundColor: active ? withAlpha(tint, 0.16) : 'transparent',
            }}>
            <Txt variant="label" style={{ color: active ? tint : colors.textMuted }}>
              {option.label}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Large centred currency input — the focal point of the entry screens. */
export function AmountInput({
  value,
  onChangeText,
  currency,
  color,
  label = 'AMOUNT',
  autoFocus,
}: {
  value: string;
  onChangeText: (next: string) => void;
  currency: string;
  /** Tint for the figure; usually income green or expense red. */
  color: string;
  label?: string;
  autoFocus?: boolean;
}) {
  const { colors, spacing } = useTheme();

  return (
    <Card style={{ alignItems: 'center', gap: spacing.sm }}>
      <Txt variant="label" tone="muted">
        {label}
      </Txt>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 6,
        }}>
        <Txt variant="title" style={{ color }}>
          {currencySymbol(currency)}
        </Txt>
        <TextInput
          placeholder="0.00"
          placeholderTextColor={colors.textFaint}
          keyboardType="decimal-pad"
          value={value}
          onChangeText={onChangeText}
          autoFocus={autoFocus}
          accessibilityLabel="Amount"
          style={{
            fontSize: 38,
            fontWeight: '800',
            letterSpacing: -1,
            color,
            textAlign: 'center',
            minWidth: 120,
            paddingVertical: 4,
          }}
        />
      </View>
      <View
        style={{
          height: 2,
          width: 120,
          borderRadius: 1,
          backgroundColor: colors.border,
        }}
      />
    </Card>
  );
}

/** Colour chooser drawn from the validated categorical palette. */
export function SwatchPicker({
  value,
  onChange,
  label = 'COLOR',
}: {
  value: string;
  onChange: (next: string) => void;
  label?: string;
}) {
  const { colors, spacing } = useTheme();

  return (
    <View style={{ gap: spacing.sm }}>
      {label ? (
        <Txt variant="label" tone="muted">
          {label}
        </Txt>
      ) : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md }}>
        {swatches.map((swatch) => (
          <Pressable
            key={swatch}
            onPress={() => onChange(swatch)}
            accessibilityRole="button"
            accessibilityState={{ selected: value === swatch }}
            accessibilityLabel={`Use color ${swatch}`}
            style={{
              width: 38,
              height: 38,
              borderRadius: 13,
              backgroundColor: swatch,
              borderWidth: value === swatch ? 3 : 0,
              borderColor: colors.background,
              opacity: value === swatch ? 1 : 0.75,
            }}
          />
        ))}
      </View>
    </View>
  );
}

/** Grid of Ionicons to pick from, used when creating a category. */
export function IconPicker({
  icons,
  value,
  onChange,
  tint,
  label = 'ICON',
}: {
  icons: readonly string[];
  value: string;
  onChange: (next: string) => void;
  tint: string;
  label?: string;
}) {
  const { colors, radius, spacing } = useTheme();

  return (
    <View style={{ gap: spacing.sm }}>
      {label ? (
        <Txt variant="label" tone="muted">
          {label}
        </Txt>
      ) : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md }}>
        {icons.map((icon) => {
          const active = value === icon;
          return (
            <Pressable
              key={icon}
              onPress={() => onChange(icon)}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              accessibilityLabel={icon}
              style={{
                width: 46,
                height: 46,
                borderRadius: radius.sm,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: active ? tint : colors.surfaceSunken,
              }}>
              <Ionicons
                name={icon as never}
                size={20}
                color={active ? '#FFFFFF' : colors.textMuted}
              />
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
