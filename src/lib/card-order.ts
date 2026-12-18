type Dated = { date: string; slug: string };
export function newestFirst(a: Dated, b: Dated) {
  return Date.parse(b.date) - Date.parse(a.date) || (a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0);
}
