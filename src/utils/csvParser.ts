import { CsvFile } from '../types/csv';

export const INITIAL_FILES: CsvFile[] = [
  {
    id: 'inventory_2026',
    name: 'inventory_2026.csv',
    updatedAt: '2m ago',
    saved: true,
    headers: ['sku_code', 'product_name', 'warehouse', 'stock_qty', 'unit_price'],
    rows: [
      ['PRD-1042', 'Thermal Barcode Printer', 'SEA-01', '48', '249.00'],
      ['PRD-1088', 'USB-C Label Scanner', 'SEA-01', '134', '89.50'],
      ['PRD-1104', 'Heavy Duty Shipping Scale', 'ORD-02', '19', '175.00'],
      ['PRD-1129', '4x6 Thermal Labels (Roll)', 'ORD-02', '620', '14.25'],
      ['PRD-1155', 'Wireless Pallet Terminal', 'DFW-01', '12', '495.00'],
      ['PRD-1190', 'Packing Tape Dispenser', 'SEA-01', '85', '28.00'],
      ['PRD-1203', 'Anti-Static Storage Bin', 'DFW-01', '210', '18.75'],
      ['PRD-1241', 'RFID Inventory Tag (50pk)', 'ORD-02', '94', '62.00'],
    ],
  },
  {
    id: 'customers_q4',
    name: 'customers_q4.csv',
    updatedAt: '18m ago',
    saved: true,
    headers: ['account_id', 'company_name', 'plan_tier', 'mrr_usd', 'renewal_date'],
    rows: [
      ['ACC-401', 'Northwind Logistics', 'Enterprise', '2400.00', '2026-12-15'],
      ['ACC-402', 'Cascade Roasters', 'Growth', '480.00', '2026-12-22'],
      ['ACC-403', 'Harborline Freight', 'Enterprise', '3150.00', '2027-01-04'],
      ['ACC-404', 'Redwood BioLabs', 'Pro', '890.00', '2027-01-11'],
      ['ACC-405', 'Summit Hardware Co', 'Growth', '480.00', '2027-01-19'],
    ],
  },
  {
    id: 'transactions_nov',
    name: 'transactions_nov.csv',
    updatedAt: '1h ago',
    saved: true,
    headers: ['tx_id', 'timestamp', 'category', 'amount_usd', 'status'],
    rows: [
      ['TX-9910', '2026-11-28 09:14', 'Cloud Hosting', '412.80', 'Settled'],
      ['TX-9911', '2026-11-28 11:42', 'API Overage', '64.20', 'Settled'],
      ['TX-9912', '2026-11-29 14:05', 'Hardware Lease', '1250.00', 'Pending'],
      ['TX-9913', '2026-11-30 08:30', 'Data Storage', '189.50', 'Settled'],
    ],
  },
  {
    id: 'api_metrics',
    name: 'api_metrics.csv',
    updatedAt: '3h ago',
    saved: true,
    headers: ['endpoint', 'method', 'p95_ms', 'requests_24h', 'error_rate'],
    rows: [
      ['/api/v1/csv/open', 'GET', '14', '12840', '0.02%'],
      ['/api/v1/csv/save', 'POST', '29', '4310', '0.05%'],
      ['/api/v1/csv/import', 'POST', '68', '920', '0.11%'],
      ['/api/v1/csv/export', 'GET', '21', '1845', '0.00%'],
    ],
  },
];

export function escapeCsvCell(val: string | number | null | undefined): string {
  const s = String(val ?? '');
  if (s.includes(',') || s.includes('"') || s.includes('\n') || s.includes('\r')) {
    return '"' + s.replace(/"/g, '""') + '"';
  }
  return s;
}

export function toCsvString(file: Pick<CsvFile, 'headers' | 'rows'>): string {
  const lines = [file.headers.map(escapeCsvCell).join(',')];
  file.rows.forEach((r) => lines.push(r.map(escapeCsvCell).join(',')));
  return lines.join('\n');
}

export function parseCsvString(text: string): { headers: string[]; rows: string[][] } {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        row.push(cell);
        cell = '';
      } else if (ch === '\r' && next === '\n') {
        row.push(cell);
        rows.push(row);
        row = [];
        cell = '';
        i++;
      } else if (ch === '\n' || ch === '\r') {
        row.push(cell);
        rows.push(row);
        row = [];
        cell = '';
      } else {
        cell += ch;
      }
    }
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }

  const clean = rows.filter((r) => r.some((c) => c.trim() !== ''));
  if (clean.length === 0) {
    return { headers: ['col_1'], rows: [] };
  }

  const headers = clean[0].map((h, idx) => h.trim() || `col_${idx + 1}`);
  const dataRows = clean.slice(1).map((r) => headers.map((_, idx) => r[idx] ?? ''));
  return { headers, rows: dataRows };
}

export function downloadCsvFile(filename: string, content: string): void {
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename.endsWith('.csv') ? filename : `${filename}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
