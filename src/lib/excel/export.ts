import ExcelJS from "exceljs";

export type ExportColumn<T> = {
  key: keyof T | string;
  header: string;
};

export type ExcelSheetSpec<T extends object = Record<string, unknown>> = {
  name: string;
  columns: ExportColumn<T>[];
  rows: T[];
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
      .join(","),
  );
  return "\uFEFF" + [headerRow, ...dataRows].join("\r\n");
}

export async function exportWorkbookToBuffer(sheets: ExcelSheetSpec[]): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "SodaOps · Antojitos Tribilín";
  workbook.created = new Date();

  for (const sheetSpec of sheets) {
    const ws = workbook.addWorksheet(sheetSpec.name.slice(0, 31));
    ws.columns = sheetSpec.columns.map((col) => ({
      header: col.header,
      key: String(col.key),
      width: Math.max(col.header.length + 4, 16),
    }));

    ws.getRow(1).font = { bold: true };
    for (const row of sheetSpec.rows) {
      ws.addRow(row);
    }
  }

  const arrayBuffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(arrayBuffer);
}
