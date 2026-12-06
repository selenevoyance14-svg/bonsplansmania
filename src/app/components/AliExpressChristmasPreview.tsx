import OfferCard from "./OfferCard";
import { CODE_PROMO_OFFERS } from "@/lib/code-promo-offers";

/** Les offres à venir utilisent les cartes habituelles sans action d’utilisation. */
export default function AliExpressChristmasPreview({ now = new Date() }: { now?: Date }) {
  const offers = CODE_PROMO_OFFERS.filter((offer) =>
    offer.brandSlug === "aliexpress" && offer.code?.startsWith("12CSFR") &&
    offer.starts && new Date(offer.starts) > now,
  );
  if (!offers.length) return null;
  const referenceDate = now.toLocaleDateString("en-CA", { timeZone: "Europe/Paris" });
  return (
    <section className="section" aria-labelledby="aliexpress-noel-title">
      <div className="container">
        <div className="section-title">
          <h2 id="aliexpress-noel-title">AliExpress : codes de Noël à venir</h2>
          <p>Valables du 7 au 13 décembre 2026 à 23 h 59, heure de Paris, sur les articles sélectionnés. Ils ne sont pas encore utilisables.</p>
        </div>
        <div style={{ display: "grid", gap: "14px" }}>
          {offers.map((offer) => <OfferCard key={offer.id} offer={offer} referenceDate={referenceDate} upcomingLabel="Dès le 7 décembre" />)}
        </div>
      </div>
    </section>
  );
}
