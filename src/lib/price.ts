export interface ParsedPrice {
  now?: string;
  was?: string;
  nowAmount?: number;
  wasAmount?: number;
  discountPct?: number;
  savings?: string;
  savingsEur?: string;
}

const LEADING_EURO_AMOUNT =
  /^[(]?\s*(\d{1,3}(?:[\s\u00a0\u202f]\d{3})*(?:[.,]\d{1,2})?|\d+(?:[.,]\d{1,2})?)\s*€/;
const EXPLICIT_DISCOUNT = /[-−]\s*(\d{1,3})\s*%/;

/** Formate les montants bruts du catalogue, sans modifier les libellés d'offres. */
export function formatPriceLabel(raw?: string): string | undefined {
  if (!raw) return undefined;
  const value = raw.trim();
  if (!/^\d+(?:[.,]\d{1,2})?$/.test(value)) return value;
  const amount = Number(value.replace(",", "."));
  return `${new Intl.NumberFormat("fr-FR", {
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount)} €`;
}

/** Extrait le premier prix monétaire d'un libellé éditorial ancien ou récent. */
export function extractPriceAmount(text?: string): number | undefined {
  if (!text) return undefined;
  const match = formatPriceLabel(text)?.match(
    /(\d{1,4}(?:[\s\u00a0\u202f]\d{3})*(?:[.,]\d{1,2})?)\s*(?:€|euros?)/i,
  );
  if (!match) return undefined;
  const amount = Number.parseFloat(
    match[1].replace(/[\s\u00a0\u202f]/g, "").replace(",", "."),
  );
  return Number.isFinite(amount) ? amount : undefined;
}

function parseLeadingEuroAmount(text: string): {
  amount?: number;
  label?: string;
} {
  const match = text.trim().match(LEADING_EURO_AMOUNT);
  if (!match) return {};

  const amount = Number.parseFloat(
    match[1].replace(/[\s\u00a0\u202f]/g, "").replace(",", "."),
  );

  return {
    amount: Number.isFinite(amount) ? amount : undefined,
    label: match[0].replace(/^\(/, "").trim(),
  };
}

/**
 * Parse les formats éditoriaux du type :
 * "79,90 € au lieu de 149 € (-46 %)".
 *
 * Le prix barré est lu uniquement au début de la seconde partie afin que le
 * pourcentage ou le montant d'économie ne soit jamais concaténé au prix.
 */
export function parsePrice(raw?: string): ParsedPrice {
  if (!raw) return {};

  const value = formatPriceLabel(raw)!;
  const explicitMatch = value.match(EXPLICIT_DISCOUNT);
  const explicitDiscount = explicitMatch
    ? Number.parseInt(explicitMatch[1], 10)
    : undefined;
  const validExplicitDiscount =
    explicitDiscount !== undefined &&
    explicitDiscount > 0 &&
    explicitDiscount <= 100
      ? explicitDiscount
      : undefined;

  const parts = value.match(/^(.+?)\s*au lieu de\s*(.+?)$/i);
  if (!parts) {
    const current = parseLeadingEuroAmount(value);
    return {
      now: value,
      nowAmount: current.amount ?? extractPriceAmount(value),
      discountPct: validExplicitDiscount,
      savings:
        validExplicitDiscount !== undefined
          ? `−${validExplicitDiscount}%`
          : undefined,
    };
  }

  const now = parts[1].trim();
  const rawWas = parts[2].trim();
  const current = parseLeadingEuroAmount(now);
  const previous = parseLeadingEuroAmount(rawWas);

  let discountPct = validExplicitDiscount;
  if (
    discountPct === undefined &&
    current.amount !== undefined &&
    previous.amount !== undefined &&
    previous.amount > current.amount
  ) {
    discountPct = Math.round(
      ((previous.amount - current.amount) / previous.amount) * 100,
    );
  }

  const savingsAmount =
    current.amount !== undefined &&
    previous.amount !== undefined &&
    previous.amount > current.amount
      ? previous.amount - current.amount
      : undefined;

  return {
    now,
    was: previous.label ?? rawWas,
    nowAmount: current.amount,
    wasAmount: previous.amount,
    discountPct,
    savings: discountPct !== undefined ? `−${discountPct}%` : undefined,
    savingsEur:
      savingsAmount !== undefined
        ? `−${savingsAmount.toFixed(2).replace(".", ",")}€`
        : undefined,
  };
}

// Keep qualifiers such as “dès” and coupon conditions with the selling price.
export function titlePriceParts(raw?: string) {
  return formatPriceLabel(raw)?.replace(/^à partir de\s+/i, "dès ").replace(/\s*\($/, "")
    .match(/^(dès\s+)?(\d[\d\s]*(?:[.,]\d{1,2})?\s*€)(?! de réduction| remboursé)(.*)$/i);
}

export function priceInRelatedTitle(item: { category: string; productHeading?: { title: string }; price?: string }) {
  return ["bon-plan", "box-beaute", "bon-plan-beaute"].includes(item.category) && item.productHeading && !item.productHeading.title.includes("€")
    && !!titlePriceParts(item.price);
}
