export function parseCount(raw: string): number {
  const value = raw.trim();
  if (!/^(?:\d+|[1-9]\d{0,2}(?:\.\d{3})+)$/.test(value)) throw new Error('Invalid result count: ' + JSON.stringify(raw));
  const count = Number(value.replaceAll('.', ''));
  if (!Number.isSafeInteger(count)) throw new Error('Unsafe result count: ' + value);
  return count;
}
