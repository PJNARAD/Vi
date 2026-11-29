import { toast } from '../store/useRuntimeStore';

export async function copyText(text: string, what = 'Copied to clipboard') {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
    } else {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      if (!ok) throw new Error('execCommand failed');
    }
    toast(what, 'success');
    return true;
  } catch {
    toast('Clipboard access was blocked by the browser. Select and copy the text manually.', 'error');
    return false;
  }
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export interface CsvData {
  filename: string;
  header: string[];
  rows: (string | number)[][];
  /** optional comment lines describing the data (prefixed with #) */
  notes?: string[];
}

export function toCsv(data: CsvData): string {
  const esc = (v: string | number) => {
    const s = typeof v === 'number' ? (Number.isFinite(v) ? String(Number(v.toPrecision(10))) : 'NaN') : v;
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lines = [...(data.notes ?? []).map((n) => `# ${n}`), data.header.map(esc).join(','), ...data.rows.map((r) => r.map(esc).join(','))];
  return lines.join('\n') + '\n';
}

export function downloadCsv(data: CsvData) {
  try {
    downloadBlob(new Blob([toCsv(data)], { type: 'text/csv;charset=utf-8' }), data.filename);
    toast(`Exported ${data.rows.length} rows to ${data.filename}`, 'success');
  } catch (e) {
    toast(`CSV export failed: ${(e as Error).message}`, 'error');
  }
}
