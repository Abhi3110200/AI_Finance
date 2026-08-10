import { useRouter } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Screen } from '@/src/components/Screen';
import { Button, Field, IconButton, Txt } from '@/src/components/ui';
import { useAuth } from '@/src/store/auth';
import { useTheme } from '@/src/theme/ThemeProvider';

export default function SignUp() {
  const { colors, spacing } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { signUp } = useAuth();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [secure, setSecure] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setError(null);
    if (!name.trim()) return setError('What should we call you?');
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError('Enter a valid email address.');
    if (password.length < 6) return setError('Use at least 6 characters for your password.');

    setBusy(true);
    try {
      await signUp(name, email, password);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not create the account.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.background }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen contentStyle={{ paddingTop: insets.top + spacing.md, gap: spacing.xl }}>
        <View style={{ flexDirection: 'row' }}>
          <IconButton icon="chevron-back" accessibilityLabel="Go back" onPress={router.back} />
        </View>

        <View style={{ gap: 6 }}>
          <Txt variant="display">Create account</Txt>
          <Txt variant="body" tone="muted">
            Track wallets, spending and invoices in one place.
          </Txt>
        </View>

        <View style={{ gap: spacing.lg }}>
          <Field
            label="Full name"
            icon="person-outline"
            placeholder="Alex Morgan"
            autoCapitalize="words"
            value={name}
            onChangeText={setName}
          />
          <Field
            label="Email"
            icon="mail-outline"
            placeholder="you@example.com"
            autoCapitalize="none"
            keyboardType="email-address"
            value={email}
            onChangeText={setEmail}
          />
          <Field
            label="Password"
            icon="lock-closed-outline"
            placeholder="At least 6 characters"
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

          <Button title="Create account" onPress={submit} loading={busy} icon="sparkles-outline" />

          <Txt variant="caption" tone="faint" style={{ textAlign: 'center' }}>
            Accounts are stored on this device only.
          </Txt>
        </View>
      </Screen>
    </KeyboardAvoidingView>
  );
}
