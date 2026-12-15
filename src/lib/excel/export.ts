// Placeholder S1: implementar exportación real (Excel) en un sprint posterior.
export async function exportToExcel<T extends Record<string, unknown>>(
  _rows: T[],
  _filename: string,
): Promise<never> {
  throw new Error("Not implemented (export)");
}
