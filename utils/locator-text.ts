export function literalText(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function exactText(value: string): RegExp {
  const text = value.replace(/\s+/g, ' ').trim();
  return new RegExp(`^\\s*${text.split(' ').map(literalText).join('\\s+')}\\s*$`);
}
