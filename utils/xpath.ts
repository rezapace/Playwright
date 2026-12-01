// XPath 1.0 tidak punya escape di dalam literal string: kutip yang dipakai adalah kutip pembuka.
// Helper ini memilih kutip yang tidak muncul di nilai (nama produk/label dari workbook & DOM),
// lalu menolak nilai yang memuat keduanya daripada diam-diam membentuk XPath yang salah.
export function xpathLiteral(value: string): string {
  if (!value.includes("'")) return `'${value}'`;
  if (!value.includes('"')) return `"${value}"`;
  throw new Error(`Nilai memuat kutip tunggal dan ganda sehingga tidak bisa menjadi literal XPath: ${JSON.stringify(value)}`);
}
