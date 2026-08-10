import { Link } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Screen } from '@/src/components/Screen';
import { Button, Field, GradientPanel, IconButton, Txt } from '@/src/components/ui';
import { useAuth } from '@/src/store/auth';
import { useTheme } from '@/src/theme/ThemeProvider';

export default function SignIn() {
  const { colors, spacing } = useTheme();
  const insets = useSafeAreaInsets();
  const { signIn } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [secure, setSecure] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setError(null);
    if (!email.trim() || !password) {
      setError('Enter your email and password.');
      return;
    }

    setBusy(true);
    try {
      await signIn(email, password);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not sign in.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.background }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen contentStyle={{ paddingTop: insets.top + spacing.xl, gap: spacing.xl }}>
        <GradientPanel style={{ gap: 10 }}>
          <View
            style={{
              width: 44,
              height: 44,
              borderRadius: 14,
              backgroundColor: 'rgba(255,255,255,0.22)',
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            <Txt variant="heading" tone="onBrand">
              L
            </Txt>
          </View>
          <Txt variant="display" tone="onBrand">
            Welcome back
          </Txt>
          <Txt variant="body" tone="onBrand" style={{ opacity: 0.85 }}>
            Sign in to pick up where your money left off.
          </Txt>
        </GradientPanel>

        <View style={{ gap: spacing.lg }}>
          <Field
            label="Email"
            icon="mail-outline"
            placeholder="you@example.com"
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            value={email}
            onChangeText={setEmail}
          />
          <Field
            label="Password"
            icon="lock-closed-outline"
            placeholder="••••••••"
            secureTextEntry={secure}
            autoCapitalize="none"
            value={password}
            onChangeText={setPassword}
            onSubmitEditing={submit}
            returnKeyType="go"
            right={
              <IconButton
                icon={secure ? 'eye-outline' : 'eye-off-outline'}
                tone="plain"
                size={28}
                accessibilityLabel={secure ? 'Show password' : 'Hide password'}
                onPress={() => setSecure((s) => !s)}
              />
            }
          />

          {error ? (
            <Txt variant="caption" tone="expense">
              {error}
            </Txt>
          ) : null}

          <Button title="Sign in" onPress={submit} loading={busy} icon="log-in-outline" />

          <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 6 }}>
            <Txt variant="caption" tone="muted">
              New here?
            </Txt>
            <Link href="/(auth)/sign-up">
              <Txt variant="caption" tone="brand">
                Create an account
              </Txt>
            </Link>
          </View>
        </View>
      </Screen>
    </KeyboardAvoidingView>
  );
}
