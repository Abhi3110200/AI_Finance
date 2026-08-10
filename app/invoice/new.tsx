import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DateField } from '@/src/components/DateField';
import { Header } from '@/src/components/Screen';
import { Button, Card, Divider, Field, IconButton, Txt } from '@/src/components/ui';
import { formatMoney, uid } from '@/src/lib/format';
import { invoiceHtml, sharePdf } from '@/src/lib/pdf';
import { useAuth } from '@/src/store/auth';
import { useFinance } from '@/src/store/finance';
import { useTheme } from '@/src/theme/ThemeProvider';
import type { InvoiceItem } from '@/src/types';

const blankItem = (): InvoiceItem => ({
  id: uid('item'),
  description: '',
  quantity: 1,
  unitPrice: 0,
});

export default function NewInvoice() {
  const { colors, spacing } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user } = useAuth();
  const { addInvoice, notify } = useFinance();
  const currency = user?.currency ?? 'USD';

  const [clientName, setClientName] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [issueDate, setIssueDate] = useState(new Date());
  const [dueDate, setDueDate] = useState(new Date(Date.now() + 14 * 86_400_000));
  const [taxRate, setTaxRate] = useState('0');
  const [notes, setNotes] = useState('');
  const [items, setItems] = useState<InvoiceItem[]>([blankItem()]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const totals = useMemo(() => {
    const subtotal = items.reduce((s, i) => s + i.quantity * i.unitPrice, 0);
    const tax = subtotal * ((Number(taxRate) || 0) / 100);
    return { subtotal, tax, total: subtotal + tax };
  }, [items, taxRate]);

  const patchItem = (id: string, patch: Partial<InvoiceItem>) =>
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, ...patch } : i)));

  const validate = () => {
    if (!clientName.trim()) return 'Who is this invoice for?';
    if (!items.some((i) => i.description.trim() && i.quantity > 0 && i.unitPrice > 0))
      return 'Add at least one line item with a quantity and price.';
    if (dueDate < issueDate) return 'The due date cannot be before the issue date.';
    return null;
  };

  const build = () => ({
    clientName: clientName.trim(),
    clientEmail: clientEmail.trim() || undefined,
    issueDate: issueDate.toISOString(),
    dueDate: dueDate.toISOString(),
    status: 'draft' as const,
    items: items.filter((i) => i.description.trim() && i.unitPrice > 0),
    taxRate: Number(taxRate) || 0,
    notes: notes.trim() || undefined,
  });

  const save = () => {
    const problem = validate();
    if (problem) return setError(problem);

    const invoice = addInvoice(build());
    notify({
      kind: 'invoice',
      title: `${invoice.number} created`,
      body: `${formatMoney(totals.total, currency)} for ${invoice.clientName}.`,
    });
    router.back();
  };

  const saveAndShare = async () => {
    const problem = validate();
    if (problem) return setError(problem);
    if (!user) return;

    setBusy(true);
    const invoice = addInvoice({ ...build(), status: 'sent' });
    try {
      await sharePdf(invoiceHtml(invoice, user), `${invoice.number}.pdf`);
      notify({
        kind: 'invoice',
        title: `${invoice.number} sent`,
        body: `Shared with ${invoice.clientName} · ${formatMoney(totals.total, currency)}.`,
      });
      router.back();
    } catch (e) {
      Alert.alert('Export failed', e instanceof Error ? e.message : 'Could not create the PDF.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.background }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: spacing.lg,
          paddingBottom: 24,
        }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        <Header title="New invoice" action="close" onAction={() => router.back()} />

        <View style={{ gap: spacing.lg }}>
          <Field
            label="Client name"
            icon="person-outline"
            value={clientName}
            onChangeText={setClientName}
            placeholder="Acme Studio"
          />
          <Field
            label="Client email (optional)"
            icon="mail-outline"
            value={clientEmail}
            onChangeText={setClientEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            placeholder="billing@acme.com"
          />

          <View style={{ flexDirection: 'row', gap: spacing.md }}>
            <View style={{ flex: 1 }}>
              <DateField label="Issue date" value={issueDate} onChange={setIssueDate} />
            </View>
            <View style={{ flex: 1 }}>
              <DateField
                label="Due date"
                icon="alarm-outline"
                value={dueDate}
                onChange={setDueDate}
                minimumDate={issueDate}
              />
            </View>
          </View>
        </View>

        {/* Line items */}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginTop: spacing.xl,
            marginBottom: spacing.md,
          }}>
          <Txt variant="heading">Line items</Txt>
          <IconButton
            icon="add"
            tone="brand"
            size={34}
            accessibilityLabel="Add line item"
            onPress={() => setItems((prev) => [...prev, blankItem()])}
          />
        </View>

        <View style={{ gap: spacing.md }}>
          {items.map((item, index) => (
            <Card key={item.id} style={{ gap: spacing.md }}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Txt variant="label" tone="muted" style={{ flex: 1 }}>
                  ITEM {index + 1}
                </Txt>
                {items.length > 1 ? (
                  <IconButton
                    icon="close"
                    tone="plain"
                    size={26}
                    accessibilityLabel={`Remove item ${index + 1}`}
                    onPress={() => setItems((prev) => prev.filter((i) => i.id !== item.id))}
                  />
                ) : null}
              </View>

              <Field
                placeholder="Description of work"
                value={item.description}
                onChangeText={(v) => patchItem(item.id, { description: v })}
              />

              <View style={{ flexDirection: 'row', gap: spacing.md }}>
                <View style={{ flex: 1 }}>
                  <Field
                    label="Qty"
                    keyboardType="number-pad"
                    value={String(item.quantity)}
                    onChangeText={(v) => patchItem(item.id, { quantity: Number(v) || 0 })}
                  />
                </View>
                <View style={{ flex: 2 }}>
                  <Field
                    label="Unit price"
                    keyboardType="decimal-pad"
                    value={item.unitPrice ? String(item.unitPrice) : ''}
                    onChangeText={(v) => patchItem(item.id, { unitPrice: Number(v) || 0 })}
                    placeholder="0.00"
                  />
                </View>
              </View>

              <Txt variant="caption" tone="muted" numeric style={{ textAlign: 'right' }}>
                Line total {formatMoney(item.quantity * item.unitPrice, currency)}
              </Txt>
            </Card>
          ))}
        </View>

        {/* Totals */}
        <Card style={{ marginTop: spacing.xl, gap: spacing.md }}>
          <SummaryRow label="Subtotal" value={formatMoney(totals.subtotal, currency)} />
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: spacing.md,
            }}>
            <Txt variant="body" tone="muted" style={{ flex: 1 }}>
              Tax rate %
            </Txt>
            <View style={{ width: 110 }}>
              <Field
                keyboardType="decimal-pad"
                value={taxRate}
                onChangeText={setTaxRate}
                style={{ textAlign: 'right' }}
              />
            </View>
          </View>
          <SummaryRow label="Tax" value={formatMoney(totals.tax, currency)} />
          <Divider />
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Txt variant="heading">Total</Txt>
            <Txt variant="heading" numeric>
              {formatMoney(totals.total, currency)}
            </Txt>
          </View>
        </Card>

        <View style={{ marginTop: spacing.lg }}>
          <Field
            label="Notes (optional)"
            icon="document-text-outline"
            value={notes}
            onChangeText={setNotes}
            placeholder="Payment terms, thank-you note…"
            multiline
          />
        </View>

        {error ? (
          <Txt variant="caption" tone="expense" style={{ marginTop: spacing.md }}>
            {error}
          </Txt>
        ) : null}
      </ScrollView>

      <View
        style={{
          flexDirection: 'row',
          gap: spacing.md,
          padding: spacing.lg,
          paddingBottom: insets.bottom + spacing.lg,
          borderTopWidth: 1,
          borderTopColor: colors.border,
          backgroundColor: colors.surface,
        }}>
        <Button title="Save draft" variant="ghost" onPress={save} style={{ flex: 1 }} />
        <Button
          title="Save & share"
          icon="share-outline"
          loading={busy}
          onPress={saveAndShare}
          style={{ flex: 1.2 }}
        />
      </View>
    </KeyboardAvoidingView>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
      <Txt variant="body" tone="muted">
        {label}
      </Txt>
      <Txt variant="body" numeric>
        {value}
      </Txt>
    </View>
  );
}
