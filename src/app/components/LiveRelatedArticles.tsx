"use client";

import { ContestCard } from "@/app/components/Contests";
import { TestCard } from "@/app/components/TestCampaign";
import { priceInRelatedTitle } from "@/lib/price";
import ProductCardTitle from "@/app/components/ProductCardTitle";
import Image from "next/image";
import { useEffect, useState } from "react";
import type { RelatedArticle } from "@/lib/related-articles";

type Card = Pick<RelatedArticle, "slug" | "title" | "category" | "image" | "imageAlt" | "price" | "contest"|"campaign" | "productHeading">;
type Props = { sourceSlug: string; initialSlugs: string[]; excludedSlugs: string[]; categories: Record<string, { emoji: string; label: string }> };
export default function LiveRelatedArticles({ sourceSlug, initialSlugs, excludedSlugs, categories }: Props) {
  const [articles, setArticles] = useState<Card[] | null>(null);
  const slots = initialSlugs.join(","), exclude = excludedSlugs.join(",");
  useEffect(() => {
    let controller: AbortController | undefined;
    async function refresh() {
      if (document.visibilityState === "hidden") return;
      controller?.abort();
      controller = new AbortController();
      const current = controller;
      setArticles(null);
      try {
        const params = new URLSearchParams({ slug: sourceSlug, slots, exclude });
        const response = await fetch(`/api/related-articles?${params}`, { cache: "no-store", signal: current.signal });
        if (!response.ok) throw new Error("État des articles indisponible");
        const result = await response.json() as { articles?: Card[] };
        if (!current.signal.aborted) setArticles(Array.isArray(result.articles) ? result.articles : []);
      } catch {
        if (!current.signal.aborted) setArticles([]);
      }
    }
    void refresh();
    const onVisible = () => { void refresh(); };
    window.addEventListener("focus", onVisible);
    window.addEventListener("pageshow", onVisible);
    document.addEventListener("visibilitychange", onVisible);
    return () => { controller?.abort(); window.removeEventListener("focus", onVisible); window.removeEventListener("pageshow", onVisible); document.removeEventListener("visibilitychange", onVisible); };
  }, [sourceSlug, slots, exclude]);
  // No static fallback: a card whose status is unknown must not advertise an ended offer.
  if (!articles?.length) return null;
  return <section className="related-articles" data-related-live="true" style={{ margin: "32px 0" }}>
    <h2 style={{ fontSize: "1.4rem", marginBottom: "6px" }}>À lire aussi</h2>
    <p style={{ margin: "0 0 16px", color: "var(--text-muted, #6b7280)", fontSize: "0.88rem" }}>Des articles proches pour comparer, vérifier les conditions et trouver la meilleure offre.</p>
    <div className="articles-grid related-articles-grid">
      {articles.map(article => article.contest?<ContestCard key={article.slug} x={article.contest}/> : article.campaign?<TestCard key={article.slug} x={article.campaign}/> : <a key={article.slug} href={`/article/${article.slug}`} className="card" style={{ textDecoration: "none" }}>
        <div style={{ position: "relative", height: "140px", overflow: "hidden" }}>
          <Image src={article.image.toLowerCase().endsWith(".svg") ? "/images/articles/_placeholder-bonsplansmania-beige.png" : article.image} alt={article.imageAlt} fill style={{ objectFit: "cover" }} sizes="(max-width: 700px) 100vw, 25vw" />
        </div>
        <div className="card-body" style={{ padding: "12px" }}>
          <span style={{ fontSize: "0.7rem", fontWeight: 600, color: "var(--primary)", textTransform: "uppercase", letterSpacing: "0.5px" }}>{categories[article.category]?.emoji} {categories[article.category]?.label}</span>
          <h3 className="card-title" style={{ fontSize: "0.92rem", lineHeight: 1.3, margin: "6px 0 0" }}>{article.productHeading ? <ProductCardTitle heading={article.productHeading} price={article.category === "bon-plan" ? article.price : undefined} /> : article.title}</h3>
          {article.price && !priceInRelatedTitle(article) && <span style={{ display: "inline-block", marginTop: "8px", fontWeight: 800, fontSize: "0.86rem", color: "var(--foreground)" }}>{article.price}</span>}
        </div>
      </a>)}
    </div>
  </section>;
}
