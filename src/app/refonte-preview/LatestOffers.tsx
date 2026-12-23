"use client";
import { offerLink } from "./offerLink";
import { useEffect, useState } from "react";
import { priceState, type PriceReview } from "@/lib/price-review";
import type { Article } from "@/lib/articles";
import { withoutAmount } from "@/lib/article-commerce";
import { Fragment } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import ListAd from "@/app/components/ListAd";
import AmazonProductImage from "@/app/components/AmazonProductImage";
import { formatCardTitle } from "@/lib/display-title";
import styles from "./refonte.module.css";
import {
  Heart,
  Check,
  CalendarDays,
  Ticket,
  Trophy,
  Tag,
  FlaskConical,
  Gift,
  BookOpen,
  Scale,
  ArrowRight,
} from "lucide-react";
import { offerHasEnded, parisDay } from "@/lib/deal-archive";
import { useLatestMarks } from "./useLatestMarks";
import LatestPrice from "./LatestPrice";
import s from "./latest.module.css";

const kinds = {
  deal: ["Bons plans", "Bon plan", "Voir l’offre", "#aa3344", Tag],
  test: [
    "Tests produits",
    "Test produit",
    "Découvrir le test",
    "#176555",
    FlaskConical,
  ],
  game: ["Concours", "Jeu concours", "Voir le concours", "#644298", Trophy],
  sample: [
    "Échantillons",
    "Échantillon",
    "Voir l’échantillon",
    "#a33970",
    Gift,
  ],
  code: ["Codes promo", "Code promo", "Voir le code promo", "#b44909", Ticket],
  selection: [
    "Sélections",
    "Sélection",
    "Lire la sélection",
    "#295b90",
    BookOpen,
  ],
  compare: [
    "Comparatifs",
    "Comparatif",
    "Voir le comparatif",
    "#295b90",
    Scale,
  ],
} as const;
type Kind = keyof typeof kinds;
function kindOf({ meta: m, homeTest, presentation }: Item): Kind {
  if (m.contest || m.category === "concours") return "game";
  if (homeTest?.sample) return "sample";
  if (homeTest) return "test";
  if (m.category === "code-promo") return "code";
  if (presentation)
    return presentation === "comparatif" ? "compare" : "selection";
  if (m.category === "comparatif") return "compare";
  if (m.campaign || m.category === "selection" || m.category === "test-avis")
    return "selection";
  return "deal";
}
function headline(item: Item, kind: Kind) {
  const { meta: m, homeTest } = item;
  if (homeTest) {
    const name = homeTest.title.replace(
      /^(Candidatez pour tester le berceau cododo) (.+) (Chicco)$/i,
      "$1 $3 $2",
    );
    if (homeTest.sample)
      return /candidatez|suspendu/i.test(name)
        ? name
        : name.replace(
            /^Échantillon( gratuit)?\s*(?::\s*)?/i,
            "Recevez un échantillon$1 ",
          );
    return name
      .replace(/^Candidatez pour tester /, "Testez ")
      .replace(
        /^(\d[\d\s]*) testeurs recherchés pour /,
        "$1 personnes recherchées pour tester ",
      );
  }
  if (m.contest) {
    const prize = m.contest.name
      .replace(/^(?:jeu[- ]concours|concours)\s*[:–-]?\s*/i, "")
      .replace(/\s+à gagner[.!]?$/i, "");
    if (
      /^un séjour à (.+) pour deux$/i.test(prize) &&
      /\bski\b/i.test(m.contest.sub || "")
    )
      return prize.replace(
        /^un séjour à (.+) pour deux$/i,
        "Gagnez un séjour au ski pour deux à $1",
      );
    if (/^gagnez|^tentez/i.test(prize)) return prize;
    if (/^(un[e]? |des |le |la |les |\d)/i.test(prize))
      return "Gagnez " + prize.charAt(0).toLowerCase() + prize.slice(1);
    return "À gagner · " + prize;
  }
  if (kind === "deal")
    return (
      m.productHeading?.title ||
      (m.amazonAsin || m.price ? withoutAmount(m.title) : m.title)
    );
  return formatCardTitle(m.title);
}
function LatestCard({
  item,
  index,
  now,
  marks,
  toggle,
}: Pick<ReturnType<typeof useLatestMarks>, "marks" | "toggle"> & {
  item: Item;
  index: number;
  now: number;
}) {
  const { meta: m, terms } = item,
    kind = kindOf(item);
  const [, badge, button, color, Icon] = kinds[kind];
  const x = m.campaign,
    g = m.contest,
    mark = marks[m.slug];
  const title = headline(item, kind);
  const link = offerLink(m, !g && !x && item.directMerchantCta, "home_latest");
  const brand =
    g?.org ||
    (x
      ? [x.b, x.p].filter((v, i, a) => v && a.indexOf(v) === i).join(" · ")
      : m.productHeading?.merchant || m.merchant);
  const end = g?.end || x?.end || item.end;
  const date = new Intl.DateTimeFormat("fr-FR", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Europe/Paris",
  }).format(new Date(end || m.updated || m.date));
  const detail = end
    ? "Jusqu’au " + date
    : x || g
      ? "Date de fin non précisée"
      : date;
  const description =
    g?.conditions ||
    (x
      ? m.description
      : kind === "deal"
        ? terms || m.productHeading?.detail || m.description
        : m.description);
  return (
    <article
      className={s.card}
      data-kind={kind}
      style={{ "--color": color } as React.CSSProperties}
    >
      <figure>
        <a {...link} aria-label={title}>
          <AmazonProductImage
            asin={m.amazonAsin}
            fallbackSrc={g?.image || x?.image || m.image}
            alt={g?.alt || x?.alt || m.imageAlt || title}
            sizes="(max-width: 890px) 96vw, 548px"
            priority={index < 2}
            objectFit="contain"
            padding="0px"
          />
        </a>
        <span className={s.badge}>
          <Icon size={17} />
          {badge}
        </span>
        <button
          className={s.heart}
          aria-label={"Favori · " + title}
          aria-pressed={!!mark?.fav}
          onClick={() => toggle(m.slug, g)}
        >
          <Heart size={19} />
        </button>
      </figure>
      <div className={s.body}>
        <div className={s.brandline}>
          <strong>{brand}</strong>
          <span className={s.detail}>
            <CalendarDays size={16} />
            {detail}
          </span>
        </div>
        <h3>
          <a {...link}>{title}</a>
        </h3>
        <p>{description}</p>
        <div className={s.bottom}>
          <div className={s.info}>
            {g ? (
              <>
                {g.modes.includes(1)
                  ? "Achat obligatoire"
                  : g.modes.includes(0)
                    ? "Sans obligation d’achat"
                    : g.frequency}
                <button
                  className={s.played}
                  aria-pressed={!!mark?.played}
                  onClick={() => toggle(m.slug, g, true)}
                >
                  <Check size={16} />
                  {mark?.played
                    ? "Décocher « J’ai participé »"
                    : "J’ai participé"}
                </button>
              </>
            ) : x ? (
              x.c.includes(8) ? (
                "Achat préalable"
              ) : (
                x.r || x.p
              )
            ) : kind === "deal" ? (
              <LatestPrice item={item} now={now} />
            ) : null}
            {g?.replay &&
              g.modes.includes(8) &&
              mark?.played &&
              mark.played < parisDay(new Date(now)) &&
              g.end && (
                <button
                  className={s.played}
                  onClick={() => toggle(m.slug, g, true, true)}
                >
                  J’ai rejoué aujourd’hui
                </button>
              )}
          </div>
          <a className={s.cta} {...link}>
            {button}
            <ArrowRight size={17} />
          </a>
        </div>
      </div>
    </article>
  );
}

export type Item = {
  end?: string;
  homeTest?: import("./homeTestCard").HomeTestCard;
  meta: Pick<
    Article["meta"],
    | "contest"
    | "campaign"
    | "productHeading"
    | "deal"
    | "slug"
    | "category"
    | "title"
    | "description"
    | "image"
    | "imageAlt"
    | "date"
    | "updated"
    | "amazonAsin"
    | "merchant"
    | "price"
    | "affiliateAlias"
    | "hideReferencePriceInTitle"
    | "referenceLabel"
    | "expired"
  >;
  presentation?: "selection" | "comparatif";
  originalPrice?: string;
  terms: string;
  review?: PriceReview;
  reviewEnd?: string;
  datedPrice: boolean;
  liveOnly: boolean;
  directMerchantCta: boolean;
};

function activeCard({ meta: m }: Item, now: number) {
  const x = m.contest || m.campaign;
  if (!x) return true;
  if (x.closed) return false;
  if (m.contest?.local && x.end)
    return new Intl.DateTimeFormat("sv-SE").format(now) <= x.end;
  return !offerHasEnded(x.end, new Date(now));
}
export default function LatestOffers({
  items,
  currentPage,
  initialTime,
}: {
  items: Item[];
  currentPage: number;
  initialTime: number;
}) {
  const [now, setNow] = useState(initialTime);
  useEffect(() => {
    const update = () => setNow(Date.now());
    update();
    const timer = window.setInterval(update, 60000);
    return () => window.clearInterval(timer);
  }, []);
  const { marks, toggle, blocked } = useLatestMarks();

  const [filter, setFilter] = useState("");
  const [limit, setLimit] = useState(40);
  // Une offre peut arriver à échéance après la génération de la page.
  const filtered = items.filter(
    (i) =>
      (!filter ||
        (filter === "fav" ? marks[i.meta.slug]?.fav : kindOf(i) === filter)) &&
      activeCard(i, now) &&
      (!i.review ||
        priceState(i.review, i.meta.merchant || "", now, i.reviewEnd).current),
  );
  const deals = !filter
    ? filtered.slice((currentPage - 1) * 40, currentPage * 40)
    : filtered.slice(0, limit);
  return (
    <section className={s.section} id="selection">
      <div className={s.inner}>
        <div className={s.row}>
          <h2>
            Dernières <i>offres</i>
          </h2>
          <Link href="/bons-plans-en-cours">
            Voir toutes les offres <ArrowUpRight size={15} />
          </Link>
        </div>
        <div
          className={s.filters}
          role="group"
          aria-label="Filtrer les publications"
        >
          {["", ...Object.keys(kinds), "fav"].map((k) => (
            <button
              key={k}
              aria-pressed={filter === k}
              onClick={() => {
                setFilter(k);
                setLimit(40);
              }}
            >
              {k === "fav" ? (
                <>
                  <Heart size={18} />
                  Favoris
                </>
              ) : k ? (
                kinds[k as Kind][0]
              ) : (
                "Tout"
              )}
            </button>
          ))}
        </div>
        {blocked && (
          <p>Stockage bloqué. Vos favoris restent sur cette page seulement.</p>
        )}
        {!deals.length && (
          <p>
            {filter === "fav"
              ? "Touchez le cœur d’une offre pour la retrouver ici."
              : "Aucune offre dans cette catégorie pour le moment."}
          </p>
        )}
        <div className={s.cards} data-latest-offers>
          {deals.map((article, index) => {
            // Finir la paire avant l’encart, tout en conservant chaque tranche de cinq.
            const position = index + 1;
            const ad =
              position % 10 === 6
                ? position - 1
                : position % 10 === 0 ||
                    (position === deals.length && position % 10 === 5)
                  ? position
                  : 0;
            return (
              <Fragment key={article.meta.slug}>
                <LatestCard
                  item={article}
                  index={index}
                  now={now}
                  marks={marks}
                  toggle={toggle}
                />
                {ad ? (
                  <ListAd
                    afterCard={ad}
                    every={5}
                    force
                    ariaLabel={`Publicité après l'offre ${position}`}
                  />
                ) : null}
                {currentPage === 1 && index === 7 ? (
                  <aside
                    className={styles.carrefourGuide}
                    aria-labelledby="carrefour-guide-title"
                  >
                    <div>
                      <h2 id="carrefour-guide-title">
                        🛒 Vos produits Carrefour 100% gratuits !
                      </h2>
                      <p>
                        Économisez sur vos courses et testez gratuitement de
                        grandes marques en magasin grâce au programme officiel{" "}
                        <em>MonAvisLeRendGratuit</em>. Consultez les produits
                        disponibles et les conditions de participation
                        directement sur Carrefour.
                      </p>
                    </div>
                    <a
                      href="https://communaute.carrefour.fr/app/730/channel/tester-des-produits-2238"
                      target="_blank"
                      rel="noopener"
                      aria-label="Voir les produits à tester sur le site officiel MonAvisLeRendGratuit"
                    >
                      Voir les produits à tester <ArrowUpRight size={16} />
                    </a>
                  </aside>
                ) : null}
              </Fragment>
            );
          })}
        </div>
        {!filter ? (
          <nav className={styles.pagination} aria-label="Pages des bons plans">
            {[1, 2, 3].map((pageNumber) => (
              <Link
                key={pageNumber}
                href={
                  pageNumber === 1
                    ? "/#selection"
                    : `/page/${pageNumber}#selection`
                }
                className={
                  pageNumber === currentPage ? styles.paginationActive : ""
                }
                aria-current={pageNumber === currentPage ? "page" : undefined}
              >
                {pageNumber}
              </Link>
            ))}
          </nav>
        ) : (
          filtered.length > limit && (
            <div className={styles.moreOffers}>
              <button type="button" onClick={() => setLimit((n) => n + 40)}>
                Voir plus d’offres ({filtered.length - limit})
              </button>
            </div>
          )
        )}
      </div>
    </section>
  );
}
