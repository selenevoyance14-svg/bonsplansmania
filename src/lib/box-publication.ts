import type { Edition, Plan } from "./box-plans";

function record(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}
function text(value: unknown): value is string {
  return typeof value === "string" && !!value.trim();
}
function day(value: unknown): value is string {
  return (
    text(value) &&
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    Number.isFinite(Date.parse(value)) &&
    new Date(value).toISOString().slice(0, 10) === value
  );
}
function cents(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}
function themes(value: unknown): value is string[] {
  return Array.isArray(value) && value.length > 0 && value.every(text);
}
function visual(photo: unknown, alt: unknown) {
  return text(photo) && /^(\/images\/|https:\/\/)/.test(photo) && text(alt)
    ? { photo, alt }
    : { photo: "", alt: "" };
}
// Whitelist fields so raw affiliate URLs and internal notes cannot enter the public feed.
function plan(raw: unknown): Plan | null {
  if (!record(raw)) return null;
  const {
    id,
    kind,
    months,
    first,
    next,
    interval,
    shipmentInterval,
    shipping,
    laterShipping,
    delivery,
    renewal,
  } = raw;
  if (
    !text(id) ||
    !/^[a-z0-9-]+$/.test(id) ||
    !cents(first) ||
    !first ||
    !cents(months) ||
    !months ||
    !cents(interval) ||
    !interval ||
    months % interval ||
    !cents(shipmentInterval) ||
    !shipmentInterval ||
    months % shipmentInterval ||
    !(shipping === null || cents(shipping)) ||
    !(laterShipping === null || cents(laterShipping)) ||
    !text(delivery) ||
    !text(renewal) ||
    (kind !== "single" && kind !== "fixed" && kind !== "flex")
  )
    return null;
  if (kind === "single") {
    if (next !== null || interval !== months || renewal !== "Aucune")
      return null;
  } else if (
    !cents(next) ||
    !next ||
    (kind === "flex" && months !== 1) ||
    (kind === "fixed" && months < 2)
  )
    return null;
  if (raw.status !== undefined && raw.status !== "verified") return null;
  return {
    id,
    kind,
    months,
    first,
    next,
    interval,
    shipmentInterval,
    shipping,
    laterShipping,
    delivery,
    renewal,
    direct: raw.direct === true,
    ...(text(raw.alias) ? { alias: raw.alias } : {}),
    ...(text(raw.label) ? { label: raw.label } : {}),
    ...(text(raw.contents) ? { contents: raw.contents } : {}),
    ...(themes(raw.themes) ? { themes: raw.themes } : {}),
    ...(text(raw.reason) ? { reason: raw.reason } : {}),
    ...("photo" in raw ? visual(raw.photo, raw.alt) : {}),
  };
}
export function readBox(
  slug: string,
  data: Record<string, unknown>,
): Edition | null {
  const box = data.boxEdition;
  if (!record(box) || box.status !== "verified" || !Array.isArray(box.plans))
    return null;
  const { brand, name, contents, audience, checked, source, month } = box;
  if (
    !text(brand) ||
    !text(name) ||
    !text(contents) ||
    !text(audience) ||
    !themes(box.themes) ||
    !day(checked) ||
    !text(source) ||
    !/^https:\/\/[^/\s]+/.test(source) ||
    !text(month) ||
    !/^\d{4}-(0[1-9]|1[0-2])$/.test(month)
  )
    return null;
  const end = new Date(month + "-01T12:00Z");
  end.setUTCMonth(end.getUTCMonth() + 1, 0);
  const last = end.toISOString().slice(0, 10);
  const until = box.until ?? last;
  if (!day(until) || until < checked || until < month + "-01" || checked > last)
    return null;
  const plans = box.plans.map(plan).filter((p): p is Plan => p !== null);
  if (!plans.length || new Set(plans.map((p) => p.id)).size !== plans.length)
    return null;
  return {
    slug,
    brand,
    name,
    contents,
    audience,
    checked,
    source,
    status: "verified",
    plans,
    themes: box.themes,
    until: until < last ? until : last,
    ...(box.catalogOnly === true ? {} : { month }),
    starts: month + "-01",
    ...(text(box.pick) ? { pick: box.pick } : {}),
    ...(text(box.favorite) ? { favorite: box.favorite } : {}),
    ...("photo" in box
      ? visual(box.photo, box.alt)
      : visual(data.image, data.imageAlt)),
  };
}
