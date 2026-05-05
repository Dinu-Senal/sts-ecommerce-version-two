export function formatCents(cents: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(cents / 100);
}

export function parseCents(display: string): number {
  return Math.round(parseFloat(display.replace(/[^0-9.]/g, "")) * 100);
}
