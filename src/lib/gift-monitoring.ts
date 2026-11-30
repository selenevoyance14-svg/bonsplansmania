export type ReviewLink = { slug: string; reviewHours?: number };
/** Due-time order prevents repeatedly checking cheap-to-fetch merchants and starving untouched links. */
export function dueMonitoringBatch<T extends ReviewLink>(rows: T[], observations: Record<string, number>, now: number, limit = 30): T[] {
  const deadline = (r: T) => (observations[r.slug] || 0) + (r.reviewHours && r.reviewHours >= 24 && r.reviewHours <= 168 ? r.reviewHours : 120) * 3600000;
  return rows.filter(r => deadline(r) <= now).sort((a,b) => deadline(a) - deadline(b) || a.slug.localeCompare(b.slug)).slice(0,limit);
}
