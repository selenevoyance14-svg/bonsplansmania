// Amazon peut transmettre un prix sans préciser la disponibilité.
export function isListingInStock(listing?: {
  availability?: { type?: string; message?: string };
}): boolean | undefined {
  const { type, message = "" } = listing?.availability ?? {};
  if (type === "OUT_OF_STOCK" || type === "UNAVAILABLE" ||
      /indisponible|rupture|(?:pas|plus|non) (?:en stock|disponible)|épuisé/i.test(message)) return false;
  if (type === "IN_STOCK" || /en stock|reste plus que|^disponible[.! ]*$/i.test(message)) return true;
  return undefined;
}
