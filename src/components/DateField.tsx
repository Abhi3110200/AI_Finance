import { Ionicons } from '@expo/vector-icons';
import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { useState } from 'react';
import { Modal, Platform, Pressable, StyleSheet, View } from 'react-native';

import { Button, Txt } from '@/src/components/ui';
import { formatDate } from '@/src/lib/format';
import { useTheme } from '@/src/theme/ThemeProvider';

/**
 * Date input backed by the system picker.
 *
 * Android shows the platform dialog and reports a single `set`/`dismissed`
 * event, so it commits immediately. iOS renders an inline spinner that emits on
 * every scroll tick, so it is held in a sheet with an explicit Done button.
 */
export function DateField({
  label,
  value,
  onChange,
  minimumDate,
  maximumDate,
  icon = 'calendar-outline',
}: {
  label?: string;
  value: Date;
  onChange: (next: Date) => void;
  minimumDate?: Date;
  maximumDate?: Date;
  icon?: keyof typeof Ionicons.glyphMap;
}) {
  const { colors, radius, spacing, isDark } = useTheme();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(value);

  const handleAndroid = (event: DateTimePickerEvent, selected?: Date) => {
    setOpen(false);
    if (event.type === 'set' && selected) onChange(selected);
  };

  return (
    <View style={{ gap: spacing.sm }}>
      {label ? (
        <Txt variant="label" tone="muted">
          {label}
        </Txt>
      ) : null}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label ?? 'Date'}: ${formatDate(value)}`}
        onPress={() => {
          setDraft(value);
          setOpen(true);
        }}
        style={({ pressed }) => ({
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.md,
          minHeight: 54,
          paddingHorizontal: spacing.lg,
          borderRadius: radius.md,
          backgroundColor: colors.surfaceSunken,
          borderWidth: StyleSheet.hairlineWidth,
          borderColor: colors.border,
          opacity: pressed ? 0.7 : 1,
        })}>
        <Ionicons name={icon} size={18} color={colors.textMuted} />
        <Txt variant="body" style={{ flex: 1 }}>
          {formatDate(value)}
        </Txt>
        <Ionicons name="chevron-down" size={16} color={colors.textFaint} />
      </Pressable>

      {open && Platform.OS === 'android' ? (
        <DateTimePicker
          value={value}
          mode="date"
          display="calendar"
          minimumDate={minimumDate}
          maximumDate={maximumDate}
          onChange={handleAndroid}
        />
      ) : null}

      {Platform.OS === 'ios' ? (
        <Modal visible={open} transparent animationType="slide">
          <Pressable
            style={{ flex: 1, backgroundColor: colors.overlay }}
            onPress={() => setOpen(false)}
          />
          <View
            style={{
              backgroundColor: colors.surface,
              borderTopLeftRadius: radius.xl,
              borderTopRightRadius: radius.xl,
              padding: spacing.lg,
              paddingBottom: spacing.xxl,
              gap: spacing.md,
            }}>
            <Txt variant="heading">{label ?? 'Pick a date'}</Txt>
            <DateTimePicker
              value={draft}
              mode="date"
              display="spinner"
              minimumDate={minimumDate}
              maximumDate={maximumDate}
              themeVariant={isDark ? 'dark' : 'light'}
              onChange={(_, selected) => selected && setDraft(selected)}
            />
            <View style={{ flexDirection: 'row', gap: spacing.md }}>
              <Button
                title="Cancel"
                variant="ghost"
                style={{ flex: 1 }}
                onPress={() => setOpen(false)}
              />
              <Button
                title="Done"
                style={{ flex: 1 }}
                onPress={() => {
                  onChange(draft);
                  setOpen(false);
                }}
              />
            </View>
          </View>
        </Modal>
      ) : null}

      {open && Platform.OS === 'web' ? (
        <DateTimePicker
          value={value}
          mode="date"
          minimumDate={minimumDate}
          maximumDate={maximumDate}
          onChange={(_, selected) => {
            setOpen(false);
            if (selected) onChange(selected);
          }}
        />
      ) : null}
    </View>
  );
}
