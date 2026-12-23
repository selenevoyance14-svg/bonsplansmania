"use client";
import { useEffect, useState } from "react";
import {priceDate} from "@/lib/brand-price";
import Image from "next/image";
import PartnerCode from "./PartnerCode";
import ArticleDateLabel from "./ArticleDateLabel";
import s from "./prozis.module.css";
import css from "./CarrefourBrand.module.css";
import {
  live,
  selectRows,
  marketFoieGrasActive,
  departments,
  benefits,
  type Campaign,
  type Row,
} from "@/lib/carrefour-brand";

const money = new Intl.NumberFormat("fr-FR", {
  style: "currency",
  currency: "EUR",
});
const batch = 12;
const initial = { department: "", perk: "", sort: "", limit: batch };
export default function CarrefourBrand({
  rows,
  campaign,
  buildTime,
}: {
  rows: Row[];
  campaign: Campaign | null;
  buildTime: number;
}) {
  const [now, setTime] = useState(buildTime);
  const [ready, setReady] = useState(false);
  const [state, set] = useState(initial);
  useEffect(() => {
    if (history.state?.carrefour) set(history.state.carrefour);
    let timer: number;
    function refresh() {
      clearTimeout(timer);
      const t = Date.now();
      setTime(t);
      setReady(true);
      const changes = campaign
        ? [Date.parse(campaign.starts), Date.parse(campaign.expires) + 1000]
        : [];
      timer = window.setTimeout(
        refresh,
        Math.min(30000, ...changes.filter((x) => x > t).map((x) => x - t)),
      );
    }
    refresh();
    window.addEventListener("pageshow", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("pageshow", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [campaign]);
  const c = ready ? live(campaign, now) : null;
  const { department, perk, sort, limit } = state;
  const all = selectRows(rows, now);
  const list = selectRows(rows, now, department, perk, sort);
  function change(patch: Partial<typeof initial>) {
    const next = { ...state, limit: batch, ...patch };
    set(next);
    history.replaceState({ ...history.state, carrefour: next }, "");
  }
  return (
    <>
      <div className={s.wrap}>
        <section className={s.hero}>
          <div>
            <b className={s.kicker}>CARREFOUR · PARTENAIRE</b>
            <h2>{c?.title ?? "Les bons plans Carrefour de Nathalie"}</h2>
            {c ? (
              <>
                <p>{c.terms}</p>
                <small>
                  Jusqu’au{" "}
                  {new Date(c.expires).toLocaleDateString("fr-FR", {
                    dateStyle: "long",
                    timeZone: "Europe/Paris",
                  })}{" "}
                  inclus{c.code ? " · Code non testé au panier" : ""}.
                </small>
                <small>
                  Lien affilié · Bons Plans Mania peut percevoir une commission
                  sur vos achats.
                </small>
              </>
            ) : (
              <p>
                Retrouvez mes sélections pour les courses, la maison et les
                jouets.
              </p>
            )}
          </div>
          <div className={s.actions}>
            {c?.code && (
              <PartnerCode
                key={c.id}
                code={c.code}
                id={c.id}
                merchant="Carrefour"
                place="carrefour_brand"
              />
            )}
            {c ? (
              <a
                href={c.href}
                target="_blank"
                rel="nofollow sponsored noopener"
                data-affiliate-merchant="Carrefour"
                data-affiliate-position="carrefour_brand"
                data-campaign-id={c.id}
              >
                Voir l’offre chez Carrefour →
              </a>
            ) : (
              all.length > 0 && <a href="#rayons">Parcourir les offres ↓</a>
            )}
          </div>
        </section>
      </div>
      {ready && marketFoieGrasActive(now) && (
        <section className="container" aria-labelledby="market-foie-gras">
          <div className={css.market}>
            <strong>Carrefour Market · 23 et 24 décembre 2026 · En magasin</strong>
            <h2 id="market-foie-gras">Foie gras : 10 € en bon d’achat dès 30 €</h2>
            <p>Présentez votre carte Club ou PASS dans un Market participant. Pour chaque tranche de
              30 € de foie gras payée après remises en un seul passage en caisse, vous recevez un bon
              de 10 € pour vos prochaines courses. Offre distincte de la boucherie, hors Drive et Marketplace.</p>
            <ul>
              <li><b>30 € payés</b>Un bon de 10 € à utiliser du 26 décembre au 3 janvier.</li>
              <li><b>60 € payés</b>Un deuxième bon de 10 € à utiliser du 4 au 10 janvier.</li>
            </ul>
            <p>Chaque bon se dépense en une fois dans le Market qui l’a émis, dès 10 € d’achats éligibles.
              Retrouvez-le sur papier en caisse ou dans l’application Carrefour.</p>
            <details>
              <summary>Plafond, exclusions et troisième bon</summary>
              <p>Une participation par personne et par foyer, dans la limite de trois bons.
                Au-delà de 90 € de foie gras, le troisième bon de 10 € s’utilise du 11 au 17 janvier 2027.
                Pour 90 € exactement, demandez confirmation en caisse. Les tickets ne s’additionnent pas.</p>
              <p>Les bons excluent le Drive, le carburant et les services, notamment les cartes cadeaux,
                la parapharmacie et la bijouterie.</p>
            </details>
            <p>Parmi les magasins participants figurent Lens Maës, Lens Zola et Avion.</p>
            <a href="https://www.carrefour.fr/offres-du-moment/bons-achat/courses-alimentaires">Voir les conditions et les Market participants →</a>
          </div>
        </section>
      )}
      {all.length > 0 && (
        <section className={"container " + s.filters} id="rayons">
          <div className={css.controls}>
            <label>
              Rayon
              <select
                value={department}
                onChange={(e) => change({ department: e.target.value })}
              >
                <option value="">Tous les rayons</option>
                {departments
                  .filter((d) => all.some((r) => r.department === d))
                  .map((d) => (
                    <option key={d}>{d}</option>
                  ))}
              </select>
            </label>
            <label>
              Avantage
              <select
                value={perk}
                onChange={(e) => change({ perk: e.target.value })}
              >
                <option value="">Tous</option>
                {benefits
                  .filter((b) => all.some((r) => r.perks.includes(b)))
                  .map((b) => (
                    <option key={b}>{b}</option>
                  ))}
              </select>
            </label>
            <label>
              Tri
              <select
                value={sort}
                onChange={(e) => change({ sort: e.target.value })}
              >
                <option value="">Plus récents</option>
                {all.some((r) => r.paid != null) && (
                  <>
                    <option value="asc">Prix croissant</option>
                    <option value="desc">Prix décroissant</option>
                  </>
                )}
                {all.some((r) => r.rate) && (
                  <option value="discount">
                    Plus forte remise immédiate vérifiée
                  </option>
                )}
              </select>
            </label>
            <div>
              <strong aria-live="polite">
                {list.length} résultat{list.length !== 1 ? "s" : ""}
              </strong>
              <button onClick={() => change(initial)}>
                Effacer les filtres
              </button>
            </div>
          </div>
          {!list.length && <p>Aucun article pour cette combinaison.</p>}
          <div className="bpm-card-h-grid">
            {list.slice(0, limit).map((r) => {
              const url = "/article/" + r.slug;
              const amount = r.paid ?? r.recorded;
              const amountInTitle = Array.from(r.title.matchAll(/(\d+(?:[ \u00a0\u202f]\d{3})*(?:[.,]\d{1,2})?)\s*€/g))
                .some(([, value]) => Math.round(Number(value.replace(/\s/g, "").replace(",", ".")) * 100) === amount);
              const old =
                !r.evergreen &&
                now - Date.parse(r.updated || r.date) > 21 * 86400000;
              return (
                <article
                  className="bpm-card-h bpm-card-h-bon-plan"
                  key={r.slug}
                >
                  <a
                    className="bpm-card-h-main-link"
                    href={url}
                    aria-label={r.title}
                  />
                  <div className="bpm-card-h-image">
                    <Image
                      fill
                      src={r.image}
                      alt={r.alt}
                      style={{ objectFit: "contain", padding: 8 }}
                      sizes="(max-width:768px) 120px,200px"
                    />
                  </div>
                  <div className="bpm-card-h-body">
                    <div className="bpm-card-h-meta">
                      <span className="bpm-card-h-pill bpm-pill-bon-plan">
                        {r.department}
                      </span>
                      <ArticleDateLabel
                        className="bpm-card-h-date"
                        date={r.date}
                        updated={r.updated}
                      />
                    </div>
                    <h2 className="bpm-card-h-title">{r.title}
                      {!r.selection && amount != null && !amountInTitle &&
                        <strong className="tech-title-price">{r.title.includes("€") ? " · " : " à "}{money.format(amount / 100)}{r.paid != null ? " à payer" : ""}</strong>}
                    </h2>
                    {old && (
                      <small>
                        Article de plus de 3 semaines · Offre à vérifier
                      </small>
                    )}
                    {r.perks.length > 0 && <small>{r.perks.join(" · ")}</small>}
                    {amount != null && r.checked && <small>Prix relevé le {priceDate(r.checked)}</small>}
                    <div className="bpm-card-h-footer">
                      <div>
                        {amount != null && (
                          <div className="bpm-card-h-price">
                            {r.selection && <strong className="bpm-card-h-price-now">
                              {money.format(amount / 100)}{r.paid != null ? " à payer" : ""}
                            </strong>}
                            {r.before && r.before > amount && <>
                              <del className="bpm-card-h-price-was">{money.format(r.before / 100)}</del>
                              <span className="bpm-card-h-chip">−{Math.round(100 * (1 - amount / r.before))} %</span>
                            </>}
                          </div>
                        )}
                        {r.extras.map((x) => (
                          <div key={x}>{x}</div>
                        ))}
                      </div>
                      <a className="bpm-card-h-cta bpm-cta-bon-plan" href={url}>
                        {r.selection
                          ? "Lire la sélection"
                          : "Voir les conditions"}{" "}
                        →
                      </a>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
          {limit < list.length && (
            <button
              className={css.more}
              onClick={() => change({ limit: limit + batch })}
            >
              Voir plus d’articles ({list.length - limit})
            </button>
          )}
        </section>
      )}
    </>
  );
}
