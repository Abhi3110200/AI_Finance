import * as MailComposer from 'expo-mail-composer';
import * as SMS from 'expo-sms';
import { Linking } from 'react-native';

import { daysBetween, formatDate, formatMoney, toISODate } from '@/src/lib/format';
import { khataStatementHtml, renderPdf } from '@/src/lib/pdf';
import type { LedgerEntry, Party, User } from '@/src/types';

/**
 * Outbound payment reminders across WhatsApp, SMS and email.
 *
 * All three share one message body so the wording stays consistent. Only email
 * can carry the statement PDF — WhatsApp deep links and SMS are text-only.
 */

export type ReminderChannel = 'whatsapp' | 'sms' | 'email';

/** 'sent' means handed off to the OS, not confirmed delivered — see note below. */
export type ReminderOutcome = 'sent' | 'cancelled' | 'unavailable';

export type ReminderContext = {
  party: Party;
  /** Positive = they owe you. */
  balance: number;
  currency: string;
  /** Oldest unsettled due date, if any. */
  dueDate?: string;
  senderName: string;
};

export function overdueDays(dueDate?: string) {
  if (!dueDate) return 0;
  const days = daysBetween(toISODate(new Date()), dueDate.slice(0, 10));
  return days > 0 ? days : 0;
}

export function buildReminderText(ctx: ReminderContext) {
  const amount = formatMoney(Math.abs(ctx.balance), ctx.currency);
  const late = overdueDays(ctx.dueDate);

  const opening = `Hi ${ctx.party.name},`;
  const body =
    ctx.balance >= 0
      ? late > 0
        ? `This is a friendly reminder that ${amount} has been outstanding since ${formatDate(ctx.dueDate!)} — ${late} day${late === 1 ? '' : 's'} ago.`
        : ctx.dueDate
          ? `This is a friendly reminder that ${amount} is due on ${formatDate(ctx.dueDate)}.`
          : `This is a friendly reminder about the ${amount} outstanding on our account.`
      : `Just confirming I owe you ${amount}. I'll settle it shortly.`;

  return `${opening}\n\n${body}\n\nThanks,\n${ctx.senderName}`;
}

export function buildReminderSubject(ctx: ReminderContext) {
  const amount = formatMoney(Math.abs(ctx.balance), ctx.currency);
  return overdueDays(ctx.dueDate) > 0
    ? `Payment reminder — ${amount} overdue`
    : `Payment reminder — ${amount}`;
}

/** Digits only; WhatsApp's wa.me requires the country code and no symbols. */
function normalizePhone(phone: string) {
  return phone.replace(/[^\d]/g, '');
}

export async function sendViaWhatsApp(ctx: ReminderContext): Promise<ReminderOutcome> {
  if (!ctx.party.phone) return 'unavailable';

  const url = `https://wa.me/${normalizePhone(ctx.party.phone)}?text=${encodeURIComponent(
    buildReminderText(ctx),
  )}`;

  const canOpen = await Linking.canOpenURL(url).catch(() => false);
  if (!canOpen) return 'unavailable';

  await Linking.openURL(url);
  return 'sent';
}

export async function sendViaSms(ctx: ReminderContext): Promise<ReminderOutcome> {
  if (!ctx.party.phone) return 'unavailable';
  if (!(await SMS.isAvailableAsync())) return 'unavailable';

  const { result } = await SMS.sendSMSAsync([ctx.party.phone], buildReminderText(ctx));
  return result === 'cancelled' ? 'cancelled' : 'sent';
}

/**
 * The only channel that can attach the statement PDF.
 *
 * Note: on Android `composeAsync` always reports `SENT` regardless of what the
 * user actually did, so a 'sent' result means "handed to the mail app", not
 * "delivered".
 */
export async function sendViaEmail(
  ctx: ReminderContext,
  attachment?: { party: Party; entries: LedgerEntry[]; user: User },
): Promise<ReminderOutcome> {
  if (!ctx.party.email) return 'unavailable';
  if (!(await MailComposer.isAvailableAsync())) return 'unavailable';

  const attachments: string[] = [];
  if (attachment) {
    try {
      const uri = await renderPdf(
        khataStatementHtml(attachment.party, attachment.entries, attachment.user),
      );
      attachments.push(uri);
    } catch {
      // Send the message without the statement rather than failing outright.
    }
  }

  const { status } = await MailComposer.composeAsync({
    recipients: [ctx.party.email],
    subject: buildReminderSubject(ctx),
    body: buildReminderText(ctx).replace(/\n/g, '<br/>'),
    isHtml: true,
    attachments,
  });

  return status === MailComposer.MailComposerStatus.CANCELLED ? 'cancelled' : 'sent';
}
