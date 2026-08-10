import { useRouter } from 'expo-router';
import { useState, type ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { IconButton, Txt } from '@/src/components/ui';
import { useTheme } from '@/src/theme/ThemeProvider';

/**
 * Screen scaffolding.
 *
 * `header` and `footer` render *outside* the scroll view, so they stay put
 * while the body scrolls. The header grows a hairline border once the content
 * has moved beneath it, which is what makes it read as pinned rather than
 * floating.
 */

/** Pinned bar with a divider that fades in once content scrolls under it. */
export function StickyBar({
  children,
  raised,
  edge = 'top',
  style,
}: {
  children: ReactNode;
  /** True once the content has scrolled beneath this bar. */
  raised?: boolean;
  edge?: 'top' | 'bottom';
  style?: ViewStyle;
}) {
  const { colors } = useTheme();

  return (
    <View
      style={[
        {
          backgroundColor: colors.background,
          zIndex: 10,
          ...(edge === 'top'
            ? { borderBottomWidth: StyleSheet.hairlineWidth }
            : { borderTopWidth: StyleSheet.hairlineWidth }),
          borderColor: raised ? colors.border : 'transparent',
        },
        style,
      ]}>
      {children}
    </View>
  );
}

export function Screen({
  children,
  header,
  footer,
  scroll = true,
  padded = true,
  style,
  contentStyle,
}: {
  children: ReactNode;
  /** Stays pinned above the scrolling body. */
  header?: ReactNode;
  /** Stays pinned below the scrolling body — action bars go here. */
  footer?: ReactNode;
  scroll?: boolean;
  padded?: boolean;
  style?: ViewStyle;
  contentStyle?: ViewStyle;
}) {
  const { colors, spacing } = useTheme();
  const insets = useSafeAreaInsets();
  const [raised, setRaised] = useState(false);

  const pad: ViewStyle = {
    paddingHorizontal: padded ? spacing.lg : 0,
    // A pinned footer already occupies the bottom inset.
    paddingBottom: footer ? spacing.xl : insets.bottom + 32,
  };

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const scrolled = e.nativeEvent.contentOffset.y > 4;
    if (scrolled !== raised) setRaised(scrolled);
  };

  const body = scroll ? (
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={[pad, contentStyle]}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      scrollEventThrottle={16}
      onScroll={onScroll}>
      {children}
    </ScrollView>
  ) : (
    <View style={[{ flex: 1 }, pad]}>{children}</View>
  );

  return (
    <View style={[{ flex: 1, backgroundColor: colors.background }, style]}>
      {header ? (
        <StickyBar raised={raised} style={{ paddingHorizontal: padded ? spacing.lg : 0 }}>
          {header}
        </StickyBar>
      ) : null}

      {body}

      {footer ? (
        <StickyBar
          edge="bottom"
          raised
          style={{
            paddingHorizontal: spacing.lg,
            paddingTop: spacing.lg,
            paddingBottom: insets.bottom + spacing.lg,
            backgroundColor: colors.surface,
          }}>
          {footer}
        </StickyBar>
      ) : null}
    </View>
  );
}

/**
 * Modal/form scaffold: pinned header, scrolling body, pinned action bar, and
 * the keyboard handling every form screen needs.
 */
export function FormScreen({
  title,
  subtitle,
  footer,
  children,
  onClose,
}: {
  title: string;
  subtitle?: string;
  /** The submit bar. Pinned to the bottom, above the keyboard. */
  footer?: ReactNode;
  children: ReactNode;
  onClose?: () => void;
}) {
  const { colors } = useTheme();
  const router = useRouter();

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.background }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen
        header={
          <Header
            title={title}
            subtitle={subtitle}
            action="close"
            onAction={onClose ?? (() => router.back())}
          />
        }
        footer={footer}>
        {children}
      </Screen>
    </KeyboardAvoidingView>
  );
}

/** Screen header with an optional back button and one trailing action. */
export function Header({
  title,
  subtitle,
  back,
  action,
  onAction,
  actionLabel,
  right,
}: {
  title: string;
  subtitle?: string;
  back?: boolean;
  action?: 'close' | 'add' | 'settings' | 'share';
  onAction?: () => void;
  actionLabel?: string;
  /** Custom trailing content, used instead of `action`. */
  right?: ReactNode;
}) {
  const { spacing } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const icon = {
    close: 'close' as const,
    add: 'add' as const,
    settings: 'settings-outline' as const,
    share: 'share-outline' as const,
  };

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
        paddingTop: insets.top + spacing.md,
        paddingBottom: spacing.lg,
      }}>
      {back ? (
        <IconButton
          icon="chevron-back"
          accessibilityLabel="Go back"
          onPress={() => (router.canGoBack() ? router.back() : router.replace('..'))}
        />
      ) : null}

      <View style={{ flex: 1 }}>
        <Txt variant="title" numberOfLines={1}>
          {title}
        </Txt>
        {subtitle ? (
          <Txt variant="caption" tone="muted" numberOfLines={1}>
            {subtitle}
          </Txt>
        ) : null}
      </View>

      {right ??
        (action ? (
          <IconButton
            icon={icon[action]}
            accessibilityLabel={actionLabel ?? action}
            onPress={onAction}
          />
        ) : null)}
    </View>
  );
}
