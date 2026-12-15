export type ExportColumn<T> = {
  key: keyof T | string;
  header: string;
};

export function escapeCsvValue(val: unknown): string {
  if (val === null || val === undefined) return "";
  const str = String(val);
  if (str.includes(",") || str.includes('"') || str.includes("\n") || str.includes("\r")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportToCsv<T extends object>(
  rows: T[],
  columns: ExportColumn<T>[],
): string {
  const headerRow = columns.map((col) => escapeCsvValue(col.header)).join(",");
  const dataRows = rows.map((row) =>
    columns
      .map((col) => escapeCsvValue((row as Record<string, unknown>)[col.key as string]))
      .join(",")
  );
  return "\uFEFF" + [headerRow, ...dataRows].join("\r\n");
}

export async function exportToExcel<T extends object>(
  rows: T[],
  _filename: string,
): Promise<string> {
  if (rows.length === 0) return "\uFEFF";
  const keys = Object.keys(rows[0] as Record<string, unknown>);
  const columns: ExportColumn<T>[] = keys.map((key) => ({ key, header: key }));
  return exportToCsv(rows, columns);
}
