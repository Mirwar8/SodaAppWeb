export type ExportColumn<T> = {
  key: keyof T | string;
  header: string;
};

export function escapeCsvValue(val: unknown): string {
  if (val === null || val === undefined) {
    return "";
  }
  const str = String(val);
  // Si contiene coma, comillas dobles, saltos de línea o retornos de carro, envolver en comillas dobles y escapar comillas dobles internas
  if (str.includes(",") || str.includes('"') || str.includes("\n") || str.includes("\r")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportToCsv<T extends Record<string, unknown>>(
  rows: T[],
  columns: ExportColumn<T>[],
): string {
  const headerRow = columns.map((col) => escapeCsvValue(col.header)).join(",");
  const dataRows = rows.map((row) =>
    columns
      .map((col) => {
        const val = row[col.key as string];
        return escapeCsvValue(val);
      })
      .join(",")
  );

  const csvContent = [headerRow, ...dataRows].join("\r\n");
  // UTF-8 BOM (\uFEFF) para que Excel interprete correctamente UTF-8 (colones ₡, acentos, etc.)
  return "\uFEFF" + csvContent;
}

export async function exportToExcel<T extends Record<string, unknown>>(
  rows: T[],
  _filename: string,
): Promise<string> {
  if (rows.length === 0) {
    return "\uFEFF";
  }
  const keys = Object.keys(rows[0]);
  const columns: ExportColumn<T>[] = keys.map((key) => ({ key, header: key }));
  return exportToCsv(rows, columns);
}
