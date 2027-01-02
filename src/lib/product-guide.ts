export type GuideOffer = {
  showNewPriceWithDelay?: boolean;
  showDispatchEstimate?: boolean;
  merchant: string; alias: string; checked: string; available?: boolean; localPrice?: boolean; ctaLabel?: string;
  cents?: number; shipping?: number; asin?: string; reference?: number; basis?: string;
};
export type GuideProduct = {
  id: string; name: string; brand: string; format: string; photo: string; alt: string;
  /** Volume total de tous les tubes du lot. */
  volumeMl?: number;
  weightGrams?: number;
  unitPrice?: { count: number; label: string };
  consumable?: { name: string; alias: string; dose: number; pack: number; cents?: number; asin?: string };
  fallbackPhoto?: string; fallbackAlt?: string;
  advice: string; detail?: string; offers: GuideOffer[];
};
export type ProductGuide = {
  presentation: "selection" | "comparatif"; products: GuideProduct[];
  livePriceComparison?: boolean;
  comparisonModel?: "beurer";
  label: string; tip: string; note: string; quantity: number; unit: string;
  budget?: number; portion?: { label: string; count: number; capacity: number };
};

export function readGuide(data: Partial<ProductGuide>): ProductGuide | undefined {
  const { presentation, products } = data;
  if ((presentation !== "selection" && presentation !== "comparatif") || !Array.isArray(products)) return;
  const items = products.filter(p => p?.id && p.name).map(p => ({
    ...p, offers: Array.isArray(p.offers)
      ? p.offers.filter(o => o?.merchant && /^[a-z0-9-]+$/.test(o.alias || "")) : []
  }));
  if (new Set(items.map(p => p.id)).size < 2) return;
  return { presentation, products: items,
    comparisonModel: presentation === "comparatif" && data.comparisonModel === "beurer" ? "beurer" : undefined,
    livePriceComparison: data.livePriceComparison === true, label: data.label || "", tip: data.tip || "",
    note: data.note || "", unit: data.unit || "Produit", budget: data.budget, portion: data.portion,
    quantity: Number.isSafeInteger(data.quantity) && Number(data.quantity) > 0 ? Number(data.quantity) : 1 };
}

export function delivered(price: number | undefined, shipping: number | undefined, quantity = 1) {
  if (price == null || shipping == null || !Number.isSafeInteger(price) || !Number.isSafeInteger(shipping)
    || price < 0 || shipping < 0) return;
  return price * quantity + shipping;
}
