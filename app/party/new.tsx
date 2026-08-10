import { useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Avatar } from '@/src/components/display';
import { SwatchPicker } from '@/src/components/form';
import { FormScreen } from '@/src/components/Screen';
import { Button, Card, Field, Txt } from '@/src/components/ui';
import { useFinance } from '@/src/store/finance';
import { swatches } from '@/src/theme/tokens';
import { useTheme } from '@/src/theme/ThemeProvider';

export default function NewParty() {
  const { spacing } = useTheme();
  const router = useRouter();
  const { parties, addParty } = useFinance();

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [note, setNote] = useState('');
  const [color, setColor] = useState<string>(swatches[parties.length % swatches.length]);
  const [error, setError] = useState<string | null>(null);

  const save = () => {
    setError(null);
    const label = name.trim();
    if (!label) return setError('Enter a name.');
    if (parties.some((p) => p.name.trim().toLowerCase() === label.toLowerCase())) {
      return setError('You already have someone with that name.');
    }

    const party = addParty({
      name: label,
      phone: phone.trim() || undefined,
      email: email.trim() || undefined,
      note: note.trim() || undefined,
      color,
    });

    // Straight into recording the first entry — that's why they added a person.
    router.replace(`/ledger/new?partyId=${party.id}`);
  };

  return (
    <FormScreen
      title="Add person"
      footer={<Button title="Save & add entry" icon="arrow-forward" onPress={save} />}>
      <Card
        style={{
          alignItems: 'center',
          gap: spacing.md,
          marginBottom: spacing.xl,
        }}>
        <Avatar name={name} color={color} size={64} />
        <Txt variant="heading">{name.trim() || 'New person'}</Txt>
      </Card>

      <View style={{ gap: spacing.lg }}>
        <Field
          label="Name"
          icon="person-outline"
          value={name}
          onChangeText={setName}
          placeholder="e.g. Rahul"
          autoCapitalize="words"
        />
        <Field
          label="Phone (for WhatsApp / SMS reminders)"
          icon="call-outline"
          value={phone}
          onChangeText={setPhone}
          placeholder="+91 98765 43210"
          keyboardType="phone-pad"
        />
        <Field
          label="Email (for PDF statements)"
          icon="mail-outline"
          value={email}
          onChangeText={setEmail}
          placeholder="rahul@example.com"
          autoCapitalize="none"
          keyboardType="email-address"
        />
        <Field
          label="Note (optional)"
          icon="create-outline"
          value={note}
          onChangeText={setNote}
          placeholder="Shop supplier, cousin, colleague…"
        />
      </View>

      <View style={{ marginTop: spacing.xl }}>
        <SwatchPicker value={color} onChange={setColor} />
      </View>

      {error ? (
        <Txt variant="caption" tone="expense" style={{ marginTop: spacing.md }}>
          {error}
        </Txt>
      ) : null}
    </FormScreen>
  );
}
