import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

import { toISODate } from '@/src/lib/format';
import { partyBalance } from '@/src/store/finance';
import type { LedgerEntry, Party } from '@/src/types';

/**
 * CSV export for the khata ledger.
 *
 * CSV rather than real .xlsx — a true spreadsheet would need a new dependency,
 * and CSV opens directly in Excel, Sheets and Numbers.
 */

/** Wraps a field in quotes and doubles any embedded quotes (RFC 4180). */
function cell(value: string | number | undefined | null) {
  const text = value === undefined || value === null ? '' : String(value);
  return `"${text.replace(/"/g, '""')}"`;
}

function toCsv(rows: (string | number | undefined | null)[][]) {
  return rows.map((row) => row.map(cell).join(',')).join('\r\n');
}

export function ledgerCsv(entries: LedgerEntry[], parties: Party[]) {
  const header = ['Date', 'Person', 'Phone', 'Direction', 'Amount', 'Note', 'Due date', 'Status'];

  const rows = [...entries]
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .map((entry) => {
      const party = parties.find((p) => p.id === entry.partyId);
      return [
        toISODate(new Date(entry.date)),
        party?.name ?? 'Unknown',
        party?.phone ?? '',
        entry.direction === 'gave' ? 'You gave' : 'You received',
        entry.amount,
        entry.note ?? '',
        entry.dueDate ? toISODate(new Date(entry.dueDate)) : '',
        entry.settled ? 'Settled' : 'Open',
      ];
    });

  return toCsv([header, ...rows]);
}

export function partiesCsv(parties: Party[], entries: LedgerEntry[]) {
  const header = ['Person', 'Phone', 'Email', 'Balance', 'Direction'];

  const rows = parties.map((party) => {
    const balance = partyBalance(party.id, entries);
    return [
      party.name,
      party.phone ?? '',
      party.email ?? '',
      Math.abs(balance),
      balance > 0 ? 'They owe you' : balance < 0 ? 'You owe them' : 'Settled',
    ];
  });

  return toCsv([header, ...rows]);
}

/** Writes the CSV to app storage and opens the share sheet. */
export async function shareCsv(contents: string, fileName: string) {
  const file = new File(Paths.document, fileName);
  if (file.exists) file.delete();
  file.create();
  file.write(contents);

  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(file.uri, {
      mimeType: 'text/csv',
      dialogTitle: fileName,
      UTI: 'public.comma-separated-values-text',
    });
    return { shared: true as const, uri: file.uri };
  }

  return { shared: false as const, uri: file.uri };
}
