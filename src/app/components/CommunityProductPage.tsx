import Link from "next/link";
import Image from "next/image";
import { ChevronRight, ShieldCheck } from "lucide-react";
import Header from "@/app/components/Header";
import ProductFavoriteButton from "@/app/components/ProductFavoriteButton";
import ProductReviewForm from "@/app/components/ProductReviewForm";
import HelpfulButton from "@/app/components/HelpfulButton";
import ProductPublishedReviews from "@/app/components/ProductPublishedReviews";
import ProductRatingSummary from "@/app/components/ProductRatingSummary";
import AmazonProductOffer from "@/app/components/AmazonProductOffer";
import { COMMUNITY_PRODUCTS } from "@/lib/community-products";
import productAffiliateLinks from "@/lib/product-affiliate-links.json";

/**
 * Un marchand chez qui le produit est disponible.
 *
 * Volontairement SANS prix : les tarifs saisis à la main devenaient faux en
 * quelques jours (31/07/2026 — un flacon affiché 134,99 € n'était même plus
 * vendu). Tant qu'un prix n'est pas tiré d'une API, on n'en affiche aucun et
 * on laisse la lectrice le lire chez le marchand.
 */
type MerchantOffer = {
  merchant: string;
  note?: string;
  href: string;
  /** Prix saisi uniquement après contrôle chez un marchand hors Amazon. */
  price?: string;
  checkedAt?: string;
  verificationStatus?: "verified" | "to-check";
  priceKind?: "public" | "welcome";
  offer?: string;
  /** Amazon : le prix vient exclusivement de l'API officielle. */
  amazonAsin?: string;
};

export default function CommunityProductPage({
  slug,
  brand,
  name,
  image,
  imageAlt,
  gallery,
  lead,
  idealFor,
  strengths,
  watchOut,
  editorialNote,
  offers,
}: {
  slug: string;
  brand: string;
  name: string;
  image: string;
  imageAlt: string;
  gallery?: { src: string; alt: string }[];
  lead: string;
  idealFor?: string[];
  strengths?: string[];
  watchOut?: string[];
  editorialNote?: string;
  offers?: MerchantOffer[];
}) {
  const linkedOffers = offers?.map(offer => {
    const href = offer.href.startsWith("/go/") ? offer.href : (productAffiliateLinks as Record<string, string>)[offer.href];
    if (!href) throw new Error(`Missing product affiliate alias: ${slug} / ${offer.merchant}`);
    return { ...offer, href };
  });
  const amazon = linkedOffers?.find(offer => offer.amazonAsin);
  const currentProduct = COMMUNITY_PRODUCTS.find(product => product.slug === slug);
  const similar = currentProduct ? COMMUNITY_PRODUCTS.filter(product => product.slug !== slug && product.category === currentProduct.category).slice(0, 3) : [];

  return (
    <>
      <Header />
      <main className="community-product-page">
        <section className="community-product-hero">
          <div className="container">
            <nav className="breadcrumbs">
              <Link href="/">Accueil</Link>
              <ChevronRight size={12} />
              <Link href="/bons-plans-beaute">Beauté</Link>
              <ChevronRight size={12} />
              <span>{name}</span>
            </nav>

            <div className="community-product-grid">
              <div className="community-product-visual">
                <Image
                  className="community-product-image"
                  src={image}
                  alt={imageAlt}
                  width={520}
                  height={520}
                  sizes="(max-width: 768px) 100vw, 520px"
                />
              </div>
              <div className="community-product-copy">
                <p className="product-brand">{brand}</p>
                <h1>{name}</h1>
                <p className="product-lead">{lead}</p>
                {amazon?.amazonAsin && <AmazonProductOffer asin={amazon.amazonAsin} href={amazon.href} />}
                <ProductRatingSummary productSlug={slug} />
                <div className="community-product-actions">
                  <a href="#donner-avis" className="btn btn-outline">Donner mon avis</a>
                  <ProductFavoriteButton productSlug={slug} />
                </div>
              </div>
            </div>
          </div>
        </section>

        {gallery && gallery.length > 0 && (
          <section className="community-product-section">
            <div className="container community-product-narrow">
              <span className="community-section-kicker">Photos du test</span>
              <h2>Le produit en images</h2>
              <p className="community-section-intro">Photos réalisées après réception du produit : flacon, texture, pipette et édition collector KPop Demon Hunters.</p>
              <div className="community-product-gallery">
                {gallery.map((photo) => (
                  <Image key={photo.src} src={photo.src} alt={photo.alt} width={520} height={720} sizes="(max-width: 680px) 100vw, 50vw" />
                ))}
              </div>
            </div>
          </section>
        )}

        {(idealFor?.length || strengths?.length || watchOut?.length || editorialNote) && (
          <section className="community-product-section">
            <div className="container community-product-narrow">
              <span className="community-section-kicker">Notre analyse</span>
              <h2>Avis rapide : à qui convient ce produit ?</h2>
              {editorialNote && <p className="community-section-intro">{editorialNote}</p>}
              <div className="merchant-comparison">
                {idealFor?.length ? <article className="merchant-offer"><div className="merchant-info"><strong>Idéal pour</strong><span>{idealFor.join(" · ")}</span></div></article> : null}
                {strengths?.length ? <article className="merchant-offer"><div className="merchant-info"><strong>Points forts</strong><ul>{strengths.slice(0, 5).map(strength => <li key={strength}>{strength}</li>)}</ul></div></article> : null}
                {watchOut?.length ? <article className="merchant-offer"><div className="merchant-info"><strong>À savoir avant d’acheter</strong><span>{watchOut.join(" · ")}</span></div></article> : null}
              </div>
            </div>
          </section>
        )}

        {linkedOffers && linkedOffers.length > 0 && (
          <section className="community-product-section" id="prix">
            <div className="container community-product-narrow">
              <span className="community-section-kicker">Où l’acheter</span>
              <h2>Voir le produit chez nos partenaires</h2>
              <p className="community-section-intro">
                Les prix vérifiés manuellement sont datés. Les offres Amazon
                automatiques utilisent l’API officielle lorsqu’un tarif est disponible.
                Le tarif affiché chez le marchand au moment
                de la commande reste celui qui fait foi.
              </p>
              <div className="merchant-comparison" role="list">
                {linkedOffers.map((offer) => (
                  <article className="merchant-offer" role="listitem" key={offer.merchant}>
                    <div className="merchant-info">
                      <strong>{offer.merchant}</strong>
                      {offer.note && <span>{offer.note}</span>}
                      {!offer.amazonAsin && offer.offer && <span>{offer.offer}</span>}
                    </div>
                    {offer.amazonAsin ? (
                      <a className="btn btn-primary btn-sm" href={offer.href} target="_blank" rel="nofollow sponsored noopener">Voir sur Amazon</a>
                    ) : (
                      <div className="merchant-live-offer">
                        <span className="merchant-live-label">{offer.priceKind === "welcome" ? "Offre de bienvenue" : `Prix chez ${offer.merchant}`}</span>
                        <strong>{offer.verificationStatus === "to-check" ? "À vérifier" : (offer.price || "Prix actuel à consulter")}</strong>
                        {offer.checkedAt && (
                          <small>
                            {offer.verificationStatus === "to-check" ? "Contrôle tenté le " : "Prix relevé le "}{new Date(`${offer.checkedAt}T12:00:00`).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Paris" })}
                          </small>
                        )}
                        <a
                          className="btn btn-primary btn-sm"
                          href={offer.href}
                          target="_blank"
                          rel="sponsored nofollow noopener"
                          data-affiliate-position="beauty_comparator"
                        >
                          Voir chez {offer.merchant}
                        </a>
                      </div>
                    )}
                  </article>
                ))}
              </div>
              <p className="affiliate-disclaimer">
                Liens affiliés : Bons Plans Mania peut recevoir une commission sans coût supplémentaire annoncé pour vous.
              </p>
            </div>
          </section>
        )}

        <section className="community-product-section community-opinion-section">
          <div className="container community-product-narrow">
            <span className="community-section-kicker">Avis de la communauté</span>
            <h2>Vous connaissez ce produit ?</h2>
            <ProductPublishedReviews productSlug={slug} />
            <div className="community-trust-note">
              <ShieldCheck size={20} />
              <p>Les notes des marchands ne sont jamais mélangées avec les avis de la communauté Bons Plans Mania.</p>
            </div>
            <div className="helpful-row">
              <span>Cette fiche vous a aidé ?</span>
              <HelpfulButton id={`product:${slug}`} />
            </div>
            <ProductReviewForm productSlug={slug} productName={`${name} — ${brand}`} />
          </div>
        </section>
        {similar.length > 0 && <section className="community-product-section">
          <div className="container community-product-narrow">
            <h2>À découvrir aussi</h2>
            <div className="beauty-product-similar">
              {similar.map(product => <Link href={`/produit/${product.slug}`} key={product.slug}>
                <Image src={product.image} alt={product.imageAlt} width={180} height={180} sizes="(max-width: 760px) 40vw, 180px" />
                <span>{product.brand}</span><strong>{product.name}</strong>
              </Link>)}
            </div>
          </div>
        </section>}
      </main>
      <footer className="footer">
        <div className="container">
          <div className="footer-bottom">
            <p>© {new Date().getFullYear()} BonsPlansMania — Certains liens sont des liens affiliés.</p>
          </div>
        </div>
      </footer>
    </>
  );
}
