/**
 * Українська множина: one — 1, 21, 31…; few — 2–4, 22–24…; many — решта (5–20, 25–30…).
 */
export function plural(n: number, one: string, few: string, many: string): string {
  const abs = Math.abs(Math.trunc(n));
  const mod10 = abs % 10;
  const mod100 = abs % 100;
  if (mod10 === 1 && mod100 !== 11) return one;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few;
  return many;
}

/** Англійська множина: 1 — one, решта (і нуль) — many. */
export function pluralEn(n: number, one: string, many: string): string {
  return Math.abs(Math.trunc(n)) === 1 ? one : many;
}
