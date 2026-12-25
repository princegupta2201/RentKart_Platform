type Rates = { daily: number; weekly: number | null; monthly: number | null };

// Cheapest mix of daily, weekly and monthly rates.
export function rentFor(days: number, r: Rates) {
  const upToWeeks = (n: number) =>
    Math.min(n * r.daily, Math.ceil(n / 7) * (r.weekly ?? Infinity));
  const upToMonth = (n: number) =>
    n === 0 ? 0 : Math.min(upToWeeks(n), r.monthly ?? Infinity);
  return Math.floor(days / 30) * upToMonth(30) + upToMonth(days % 30);
}
