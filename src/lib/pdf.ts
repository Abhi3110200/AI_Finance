import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

import { formatDate, formatMoney } from '@/src/lib/format';
import { invoiceTotals } from '@/src/store/finance';
import type {
  Category,
  Invoice,
  LedgerEntry,
  Party,
  Transaction,
  User,
  Wallet,
} from '@/src/types';

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!,
  );

const documentShell = (title: string, body: string) => `<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${escapeHtml(title)}</title>
    <style>
      * { box-sizing: border-box; }
      body {
        font-family: -apple-system, "Helvetica Neue", Roboto, sans-serif;
        color: #11142D;
        margin: 0;
        padding: 40px;
        font-size: 13px;
        line-height: 1.5;
      }
      .row { display: flex; justify-content: space-between; align-items: flex-start; }
      .brand { font-size: 22px; font-weight: 800; letter-spacing: -0.6px; color: #6C5CE7; }
      .muted { color: #6B7091; }
      .label { font-size: 10px; text-transform: uppercase; letter-spacing: 1px; color: #9AA0BC; font-weight: 700; }
      h1 { font-size: 26px; letter-spacing: -1px; margin: 0; }
      table { width: 100%; border-collapse: collapse; margin-top: 26px; }
      th {
        text-align: left; font-size: 10px; text-transform: uppercase; letter-spacing: 1px;
        color: #9AA0BC; padding: 10px 8px; border-bottom: 2px solid #EEF0F8;
      }
      td { padding: 12px 8px; border-bottom: 1px solid #F2F3F9; }
      .num { text-align: right; font-variant-numeric: tabular-nums; }
      .totals { margin-top: 22px; margin-left: auto; width: 260px; }
      .totals div { display: flex; justify-content: space-between; padding: 7px 0; }
      .totals .grand {
        border-top: 2px solid #11142D; margin-top: 6px; padding-top: 12px;
        font-size: 17px; font-weight: 800;
      }
      .pill {
        display: inline-block; padding: 5px 12px; border-radius: 999px;
        font-size: 10px; font-weight: 800; letter-spacing: 1px; text-transform: uppercase;
      }
      .card {
        border: 1px solid #EEF0F8; border-radius: 14px; padding: 16px; flex: 1;
      }
      .cards { display: flex; gap: 12px; margin-top: 22px; }
      footer { margin-top: 44px; padding-top: 16px; border-top: 1px solid #EEF0F8; color: #9AA0BC; font-size: 11px; }
    </style>
  </head>
  <body>${body}</body>
</html>`;

const STATUS_COLORS: Record<string, [string, string]> = {
  draft: ['#6B7091', '#EEF0F8'],
  sent: ['#4E9BFF', '#E7F0FF'],
  paid: ['#00A578', '#E1F8F0'],
  overdue: ['#E23F5F', '#FDE8EC'],
};

export function invoiceHtml(invoice: Invoice, user: User) {
  const { subtotal, tax, total } = invoiceTotals(invoice);
  const currency = user.currency;
  const [fg, bg] = STATUS_COLORS[invoice.status] ?? STATUS_COLORS.draft;

  const rows = invoice.items
    .map(
      (item) => `<tr>
        <td>${escapeHtml(item.description || 'Item')}</td>
        <td class="num">${item.quantity}</td>
        <td class="num">${formatMoney(item.unitPrice, currency)}</td>
        <td class="num"><strong>${formatMoney(item.quantity * item.unitPrice, currency)}</strong></td>
      </tr>`,
    )
    .join('');

  return documentShell(
    invoice.number,
    `<div class="row">
      <div>
        <div class="brand">Ledgerly</div>
        <div class="muted">${escapeHtml(user.name)}<br/>${escapeHtml(user.email)}</div>
      </div>
      <div style="text-align:right">
        <h1>Invoice</h1>
        <div class="muted">${escapeHtml(invoice.number)}</div>
        <div style="margin-top:8px"><span class="pill" style="color:${fg};background:${bg}">${invoice.status}</span></div>
      </div>
    </div>

    <div class="cards">
      <div class="card">
        <div class="label">Billed to</div>
        <div style="font-weight:700;margin-top:4px">${escapeHtml(invoice.clientName || 'Client')}</div>
        <div class="muted">${escapeHtml(invoice.clientEmail ?? '')}</div>
      </div>
      <div class="card">
        <div class="label">Issued</div>
        <div style="font-weight:700;margin-top:4px">${formatDate(invoice.issueDate)}</div>
        <div class="label" style="margin-top:10px">Due</div>
        <div style="font-weight:700;margin-top:4px">${formatDate(invoice.dueDate)}</div>
      </div>
    </div>

    <table>
      <thead>
        <tr>
          <th>Description</th><th class="num">Qty</th><th class="num">Rate</th><th class="num">Amount</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>

    <div class="totals">
      <div><span class="muted">Subtotal</span><span>${formatMoney(subtotal, currency)}</span></div>
      <div><span class="muted">Tax (${invoice.taxRate}%)</span><span>${formatMoney(tax, currency)}</span></div>
      <div class="grand"><span>Total</span><span>${formatMoney(total, currency)}</span></div>
    </div>

    ${invoice.notes ? `<div style="margin-top:32px"><div class="label">Notes</div><div class="muted">${escapeHtml(invoice.notes)}</div></div>` : ''}

    <footer>Generated with Ledgerly on ${formatDate(new Date())}</footer>`,
  );
}

export function statementHtml(params: {
  user: User;
  transactions: Transaction[];
  wallets: Wallet[];
  categories: Category[];
  periodLabel: string;
  income: number;
  expense: number;
}) {
  const { user, transactions, wallets, categories, periodLabel, income, expense } = params;
  const currency = user.currency;

  const rows = transactions
    .map((t) => {
      const category = categories.find((c) => c.id === t.categoryId);
      const wallet = wallets.find((w) => w.id === t.walletId);
      const sign = t.kind === 'income' ? '+' : '−';
      const color = t.kind === 'income' ? '#00A578' : '#E23F5F';
      return `<tr>
        <td>${formatDate(t.date)}</td>
        <td>${escapeHtml(category?.name ?? 'Uncategorized')}${t.note ? `<div class="muted">${escapeHtml(t.note)}</div>` : ''}</td>
        <td>${escapeHtml(wallet?.name ?? '—')}</td>
        <td class="num" style="color:${color};font-weight:700">${sign}${formatMoney(t.amount, currency)}</td>
      </tr>`;
    })
    .join('');

  return documentShell(
    `Statement — ${periodLabel}`,
    `<div class="row">
      <div>
        <div class="brand">Ledgerly</div>
        <div class="muted">${escapeHtml(user.name)} · ${escapeHtml(user.email)}</div>
      </div>
      <div style="text-align:right">
        <h1>Statement</h1>
        <div class="muted">${escapeHtml(periodLabel)}</div>
      </div>
    </div>

    <div class="cards">
      <div class="card"><div class="label">Income</div>
        <div style="font-size:20px;font-weight:800;color:#00A578">${formatMoney(income, currency)}</div></div>
      <div class="card"><div class="label">Expenses</div>
        <div style="font-size:20px;font-weight:800;color:#E23F5F">${formatMoney(expense, currency)}</div></div>
      <div class="card"><div class="label">Net</div>
        <div style="font-size:20px;font-weight:800">${formatMoney(income - expense, currency)}</div></div>
    </div>

    <table>
      <thead><tr><th>Date</th><th>Category</th><th>Wallet</th><th class="num">Amount</th></tr></thead>
      <tbody>${rows || '<tr><td colspan="4" class="muted">No transactions in this period.</td></tr>'}</tbody>
    </table>

    <footer>Generated with Ledgerly on ${formatDate(new Date())} · ${transactions.length} transaction(s)</footer>`,
  );
}

export function khataStatementHtml(
  party: Party,
  entries: LedgerEntry[],
  user: User,
  opts?: { asOf?: Date },
) {
  const currency = user.currency;
  const asOf = opts?.asOf ?? new Date();

  const open = entries.filter((e) => !e.settled);
  const gave = open.filter((e) => e.direction === 'gave').reduce((s, e) => s + e.amount, 0);
  const got = open.filter((e) => e.direction === 'got').reduce((s, e) => s + e.amount, 0);
  const balance = gave - got;

  const rows = [...entries]
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .map((entry) => {
      const isGave = entry.direction === 'gave';
      const overdue =
        !entry.settled && entry.dueDate && new Date(entry.dueDate).getTime() < asOf.getTime();

      const status = entry.settled
        ? '<span class="pill" style="color:#00A578;background:#E1F8F0">settled</span>'
        : overdue
          ? '<span class="pill" style="color:#E23F5F;background:#FDE8EC">overdue</span>'
          : '<span class="pill" style="color:#6B7091;background:#EEF0F8">open</span>';

      return `<tr>
        <td>${formatDate(entry.date)}${
          entry.dueDate ? `<div class="muted">due ${formatDate(entry.dueDate)}</div>` : ''
        }</td>
        <td>${escapeHtml(entry.note ?? (isGave ? 'You gave' : 'You received'))}</td>
        <td>${status}</td>
        <td class="num" style="color:${isGave ? '#E23F5F' : '#00A578'};font-weight:700">
          ${isGave ? '−' : '+'}${formatMoney(entry.amount, currency)}
        </td>
      </tr>`;
    })
    .join('');

  const owedLabel = balance >= 0 ? 'Amount due to you' : 'Amount you owe';

  return documentShell(
    `Khata — ${party.name}`,
    `<div class="row">
      <div>
        <div class="brand">Ledgerly</div>
        <div class="muted">${escapeHtml(user.name)}<br/>${escapeHtml(user.email)}</div>
      </div>
      <div style="text-align:right">
        <h1>Khata</h1>
        <div class="muted">${escapeHtml(party.name)}</div>
        ${party.phone ? `<div class="muted">${escapeHtml(party.phone)}</div>` : ''}
      </div>
    </div>

    <div class="cards">
      <div class="card"><div class="label">You gave</div>
        <div style="font-size:20px;font-weight:800;color:#E23F5F">${formatMoney(gave, currency)}</div></div>
      <div class="card"><div class="label">You received</div>
        <div style="font-size:20px;font-weight:800;color:#00A578">${formatMoney(got, currency)}</div></div>
      <div class="card"><div class="label">${owedLabel}</div>
        <div style="font-size:20px;font-weight:800">${formatMoney(Math.abs(balance), currency)}</div></div>
    </div>

    <table>
      <thead><tr><th>Date</th><th>Note</th><th>Status</th><th class="num">Amount</th></tr></thead>
      <tbody>${rows || '<tr><td colspan="4" class="muted">No entries recorded.</td></tr>'}</tbody>
    </table>

    <div class="totals">
      <div class="grand"><span>${owedLabel}</span><span>${formatMoney(Math.abs(balance), currency)}</span></div>
    </div>

    ${party.note ? `<div style="margin-top:28px"><div class="label">Notes</div><div class="muted">${escapeHtml(party.note)}</div></div>` : ''}

    <footer>Generated with Ledgerly on ${formatDate(asOf)} · ${entries.length} entr${entries.length === 1 ? 'y' : 'ies'}</footer>`,
  );
}

/**
 * Renders HTML to a PDF file and returns its URI — no share sheet.
 * The email path needs the file without any UI, so this is split out of
 * `sharePdf`, which now calls it internally.
 */
export async function renderPdf(html: string) {
  const { uri } = await Print.printToFileAsync({ html });
  return uri;
}

/**
 * Renders HTML to a PDF and opens the share sheet.
 * On web there is no share sheet, so the print dialog is used instead.
 */
export async function sharePdf(html: string, fileName: string) {
  if (Platform.OS === 'web') {
    await Print.printAsync({ html });
    return { shared: false as const, uri: null };
  }

  const uri = await renderPdf(html);

  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(uri, {
      mimeType: 'application/pdf',
      dialogTitle: fileName,
      UTI: 'com.adobe.pdf',
    });
    return { shared: true as const, uri };
  }

  return { shared: false as const, uri };
}
