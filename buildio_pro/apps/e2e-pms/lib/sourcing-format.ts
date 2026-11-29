const shortDate = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});
const fullDate = new Intl.DateTimeFormat("en-IN", {
  dateStyle: "medium",
  timeZone: "UTC",
});

export function todayUtc() {
  return new Date().toISOString().slice(0, 10);
}

export function formatSourcingDate(value: string, short = false) {
  return (short ? shortDate : fullDate).format(new Date(value));
}

export function formatPrice(minor: number, currency: string) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency }).format(
    minor / 100,
  );
}
