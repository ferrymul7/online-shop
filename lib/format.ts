// Price formatting for Singapore customers: "S$1,234.50".
// Safe to import from browser code (no server dependencies).

const amount = new Intl.NumberFormat("en-SG", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatPrice(price: number | string): string {
  return `S$${amount.format(Number(price))}`;
}

export function formatCents(cents: number): string {
  return formatPrice(cents / 100);
}
