/** YYYY-MM-DD → «viernes 4 de diciembre» (the day as stored, never shifted by the time zone). */
export function formatRunDate(ymd: string | null | undefined, withWeekday = true): string {
  if (!ymd) return '';
  const date = new Date(`${ymd}T12:00:00.000Z`);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('es-MX', {
    ...(withWeekday ? { weekday: 'long' as const } : {}),
    day: 'numeric',
    month: 'long',
    timeZone: 'America/Mexico_City',
  });
}

/** Today in Mexico City, as YYYY-MM-DD (the day the backend uses for `nextRunDate`). */
export function mexicoToday(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Mexico_City',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

export function addDaysYmd(ymd: string, days: number): string {
  const date = new Date(`${ymd}T12:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/** «Visa •••• 4242». */
export function cardText(card: { brand: string; last4: string } | null | undefined): string {
  if (!card) return '';
  const brand = card.brand ? card.brand.charAt(0).toUpperCase() + card.brand.slice(1) : 'Tarjeta';
  return `${brand} •••• ${card.last4}`;
}
