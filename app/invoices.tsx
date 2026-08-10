import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, View } from 'react-native';

import { Header, Screen } from '@/src/components/Screen';
import { Badge, Button, Card, Chip, EmptyState, IconButton, Txt } from '@/src/components/ui';
import { daysBetween, formatDate, formatMoney, toISODate } from '@/src/lib/format';
import { invoiceHtml, sharePdf } from '@/src/lib/pdf';
import { useAuth } from '@/src/store/auth';
import { invoiceTotals, useFinance } from '@/src/store/finance';
import { useTheme } from '@/src/theme/ThemeProvider';
import type { Invoice, InvoiceStatus } from '@/src/types';

const STATUS_FLOW: InvoiceStatus[] = ['draft', 'sent', 'paid', 'overdue'];

export default function Invoices() {
  const { colors, spacing } = useTheme();
  const router = useRouter();
  const { user } = useAuth();
  const { invoices, setInvoiceStatus, removeInvoice, notify } = useFinance();
  const currency = user?.currency ?? 'USD';

  const [filter, setFilter] = useState<InvoiceStatus | 'all'>('all');
  const [busyId, setBusyId] = useState<string | null>(null);

  const statusColor = (status: InvoiceStatus) =>
    ({
      draft: colors.textMuted,
      sent: colors.info,
      paid: colors.income,
      overdue: colors.expense,
    })[status];

  /** An unpaid invoice past its due date reads as overdue regardless of stored status. */
  const effectiveStatus = (invoice: Invoice): InvoiceStatus => {
    if (invoice.status === 'paid' || invoice.status === 'draft') return invoice.status;
    return daysBetween(toISODate(new Date()), invoice.dueDate) > 0 ? 'overdue' : invoice.status;
  };

  const visible = useMemo(
    () =>
      invoices
        .filter((i) => filter === 'all' || effectiveStatus(i) === filter)
        .sort((a, b) => new Date(b.issueDate).getTime() - new Date(a.issueDate).getTime()),
    [invoices, filter],
  );

  const summary = useMemo(() => {
    return invoices.reduce(
      (acc, invoice) => {
        const { total } = invoiceTotals(invoice);
        const status = effectiveStatus(invoice);
        if (status === 'paid') acc.paid += total;
        else if (status !== 'draft') acc.outstanding += total;
        return acc;
      },
      { paid: 0, outstanding: 0 },
    );
  }, [invoices]);

  const share = async (invoice: Invoice) => {
    if (!user) return;
    setBusyId(invoice.id);
    try {
      await sharePdf(invoiceHtml(invoice, user), `${invoice.number}.pdf`);
    } catch (e) {
      Alert.alert('Export failed', e instanceof Error ? e.message : 'Could not create the PDF.');
    } finally {
      setBusyId(null);
    }
  };

  const advance = (invoice: Invoice) => {
    const current = STATUS_FLOW.indexOf(invoice.status);
    const next = STATUS_FLOW[(current + 1) % STATUS_FLOW.length];
    setInvoiceStatus(invoice.id, next);

    if (next === 'paid') {
      notify({
        kind: 'invoice',
        title: `${invoice.number} marked paid`,
        body: `${formatMoney(invoiceTotals(invoice).total, currency)} from ${invoice.clientName}.`,
      });
    }
  };

  const confirmRemove = (invoice: Invoice) =>
    Alert.alert(`Delete ${invoice.number}?`, 'This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => removeInvoice(invoice.id),
      },
    ]);

  return (
    <Screen
      header={
        <Header
          title="Invoices"
          subtitle={`${formatMoney(summary.outstanding, currency, { compact: true })} outstanding`}
          action="add"
          actionLabel="New invoice"
          onAction={() => router.push('/invoice/new')}
        />
      }>
      <View
        style={{
          flexDirection: 'row',
          gap: spacing.md,
          marginBottom: spacing.lg,
        }}>
        <Card style={{ flex: 1, gap: 4 }}>
          <Txt variant="caption" tone="muted">
            Outstanding
          </Txt>
          <Txt variant="heading" numeric style={{ color: colors.warning }}>
            {formatMoney(summary.outstanding, currency, { compact: true })}
          </Txt>
        </Card>
        <Card style={{ flex: 1, gap: 4 }}>
          <Txt variant="caption" tone="muted">
            Paid
          </Txt>
          <Txt variant="heading" numeric style={{ color: colors.income }}>
            {formatMoney(summary.paid, currency, { compact: true })}
          </Txt>
        </Card>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 8, paddingBottom: spacing.lg }}>
        {(['all', ...STATUS_FLOW] as const).map((s) => (
          <Chip
            key={s}
            label={s === 'all' ? 'All' : s[0].toUpperCase() + s.slice(1)}
            selected={filter === s}
            color={s === 'all' ? undefined : statusColor(s)}
            onPress={() => setFilter(s)}
          />
        ))}
      </ScrollView>

      {visible.length === 0 ? (
        <Card>
          <EmptyState
            icon="document-text-outline"
            title={invoices.length ? 'Nothing here' : 'No invoices yet'}
            subtitle={
              invoices.length
                ? 'No invoices match this filter.'
                : 'Create an invoice, track its status and share it as a PDF.'
            }
            actionLabel="New invoice"
            onAction={() => router.push('/invoice/new')}
          />
        </Card>
      ) : (
        <View style={{ gap: spacing.md }}>
          {visible.map((invoice) => {
            const { total } = invoiceTotals(invoice);
            const status = effectiveStatus(invoice);
            const overdueBy = daysBetween(toISODate(new Date()), invoice.dueDate);

            return (
              <Card key={invoice.id} style={{ gap: spacing.lg }}>
                <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Txt variant="body" numberOfLines={1}>
                      {invoice.clientName}
                    </Txt>
                    <Txt variant="caption" tone="faint">
                      {invoice.number} · issued {formatDate(invoice.issueDate)}
                    </Txt>
                  </View>
                  <Pressable onPress={() => advance(invoice)} hitSlop={6}>
                    <Badge label={status} color={statusColor(status)} />
                  </Pressable>
                </View>

                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'flex-end',
                    justifyContent: 'space-between',
                  }}>
                  <View>
                    <Txt variant="caption" tone="muted">
                      {status === 'overdue'
                        ? `${overdueBy} day(s) overdue`
                        : `Due ${formatDate(invoice.dueDate)}`}
                    </Txt>
                    <Txt variant="title" numeric>
                      {formatMoney(total, currency)}
                    </Txt>
                  </View>

                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    <IconButton
                      icon="trash-outline"
                      accessibilityLabel={`Delete ${invoice.number}`}
                      onPress={() => confirmRemove(invoice)}
                    />
                    <IconButton
                      icon={busyId === invoice.id ? 'hourglass-outline' : 'share-outline'}
                      tone="brand"
                      accessibilityLabel={`Share ${invoice.number} as PDF`}
                      onPress={() => share(invoice)}
                    />
                  </View>
                </View>

                <Txt variant="caption" tone="faint">
                  Tap the status pill to move it through draft → sent → paid.
                </Txt>
              </Card>
            );
          })}

          <Button
            title="New invoice"
            variant="ghost"
            icon="add"
            onPress={() => router.push('/invoice/new')}
          />
        </View>
      )}
    </Screen>
  );
}
