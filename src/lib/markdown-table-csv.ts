/**
 * 先頭の GFM 形式の Markdown 表を検出して行の配列にパースする。
 */
export function parseFirstGfmTable(markdown: string): string[][] | null {
  const lines = markdown.split(/\r?\n/);
  let i = 0;
  while (i < lines.length) {
    const line = lines[i].trim();
    if (!line.startsWith("|")) {
      i++;
      continue;
    }
    const next = i + 1 < lines.length ? lines[i + 1].trim() : "";
    if (!next.startsWith("|") || !isSeparatorRow(next)) {
      i++;
      continue;
    }
    const header = parseTableRow(line);
    if (header.length === 0) {
      i++;
      continue;
    }
    const rows: string[][] = [header];
    i += 2;
    while (i < lines.length) {
      const rowLine = lines[i].trim();
      if (!rowLine.startsWith("|")) break;
      if (isSeparatorRow(rowLine)) {
        i++;
        continue;
      }
      rows.push(parseTableRow(rowLine));
      i++;
    }
    return rows.length >= 1 ? rows : null;
  }
  return null;
}

function parseTableRow(line: string): string[] {
  let s = line.trim();
  if (s.startsWith("|")) s = s.slice(1);
  if (s.endsWith("|")) s = s.slice(0, -1);
  return s.split("|").map((c) => c.trim());
}

function isSeparatorRow(line: string): boolean {
  const cells = parseTableRow(line);
  if (cells.length < 2) return false;
  return cells.every((c) => /^[\s:-]+$/.test(c) && /-/.test(c));
}

function escapeCsvField(value: string): string {
  const v = value.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  if (/[",\n]/.test(v)) {
    return `"${v.replace(/"/g, '""')}"`;
  }
  return v;
}

/** BOM 付き UTF-8 の CSV 文字列（Excel 向け） */
export function matrixToCsvUtf8Bom(rows: string[][]): string {
  const body = rows.map((row) => row.map(escapeCsvField).join(",")).join("\r\n");
  return `\uFEFF${body}`;
}
