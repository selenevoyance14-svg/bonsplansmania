import type { Metadata } from "next";
import { Sparkles } from "lucide-react";
import Header from "@/app/components/Header";
import AdBlock from "@/app/components/AdBlock";
import NewsletterInline from "@/app/components/NewsletterInline";
import StickyAdMobile from "@/app/components/StickyAdMobile";
import { getAllPublishedArticles } from "@/lib/articles";

const PAGE_URL = "https://bonsplansmania.fr/calendriers-de-l-avent-concours-2026";

export const metadata: Metadata = {
  title: "Calendriers de l'Avent concours 2026 · archives",
  description:
    "Retrouvez les archives des calendriers de l’Avent 2026 et accédez aux concours en cours.",
  alternates: { canonical: PAGE_URL },
  openGraph: {
    title: "Calendriers de l'Avent concours 2026",
    description:
      "Archives des jeux de Noël 2026 et accès aux concours en cours.",
    type: "website",
    locale: "fr_FR",
    url: PAGE_URL,
  },
};

type Article = ReturnType<typeof getAllPublishedArticles>[number];

function isAdventContest(article: Article): boolean {
  if (article.meta.category !== "concours" || !article.meta.date.startsWith("2026")) return false;

  const haystack = [
    article.meta.title,
    article.meta.description,
    article.meta.slug,
    ...(article.meta.tags || []),
  ]
    .join(" ")
    .toLocaleLowerCase("fr-FR");

  const mentionsCalendar = haystack.includes("calendrier");
  const mentionsChristmas =
    haystack.includes("avent") || haystack.includes("noël") || haystack.includes("noel");

  return mentionsCalendar && mentionsChristmas;
}

export default function CalendriersAventConcours2026Page() {
  const contests = getAllPublishedArticles()
    // Same Kiehl’s campaign as the December article; keep both article URLs.
    .filter((article) => article.meta.slug !== "concours-kiehls-calendriers-avent-novembre-2026")
    .filter(isAdventContest)
    .sort((a, b) => new Date(b.meta.date).getTime() - new Date(a.meta.date).getTime());


  return (
    <>
      <Header />
      <main>
        <section style={{ background: "#fff7eb", padding: "32px 0", textAlign: "center" }}>
          <div className="container">
            <h1 style={{ color: "#731c32", fontSize: "clamp(1.6rem, 4vw, 2.6rem)" }}>Calendriers de l’Avent concours 2026</h1>
            <a href="/categorie/concours" style={{ display: "inline-block", background: "#811b36", color: "white", fontWeight: 700, fontSize: "1.1rem", padding: "16px 24px", borderRadius: 28, margin: "18px 0" }}>
              Voir les concours en cours
            </a>
            <p>La saison de l’Avent 2026 est terminée. Aucune prolongation des participations n’a été confirmée.</p>
          </div>
        </section>
        <AdBlock />
        <section id="concours" className="section">
          <div className="container">
            <h2>Archives des jeux de Noël</h2>
            <p>Consultez les fiches pour retrouver les lots et les modalités des tirages.</p>
            <ul style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 290px), 1fr))", gap: 12, listStyle: "none", padding: 0, margin: "20px 0" }}>
              {contests.map(({ meta }) => (
                <li key={meta.slug} style={timelineCardStyle}>
                  <a href={`/article/${meta.slug}`} style={{ color: "#731c32", fontWeight: 600 }}>{meta.title}</a>
                </li>
              ))}
            </ul>
            <NewsletterInline formLocation="calendriers_avent_concours_2026" />
          </div>
        </section>

        <section className="section">
          <div className="container">
            <div className="section-title">
              <h2><Sparkles size={22} aria-hidden style={{ display: "inline", verticalAlign: "middle", marginRight: "8px", color: "#d6a84b" }} />À découvrir aussi</h2>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))", gap: "14px" }}>
              {[
                { href: "/categorie/concours", title: "Tous les concours", text: "Les jeux gratuits actuellement ouverts" },
                { href: "/noel", title: "Le coin Noël", text: "Calendriers, coffrets et bons plans cadeaux" },
                { href: "/categorie/calendrier-avent", title: "Calendriers de l'Avent 2026", text: "Les calendriers beauté, enfants et gourmands" },
              ].map((item) => (
                <a key={item.href} href={item.href} style={{ ...timelineCardStyle, textDecoration: "none", color: "inherit" }}>
                  <h3 style={{ margin: "0 0 6px", fontSize: "1.02rem", color: "#7f1d1d" }}>{item.title}</h3>
                  <p style={{ margin: 0, color: "#5f5549", fontSize: ".9rem" }}>{item.text}</p>
                </a>
              ))}
            </div>
          </div>
        </section>
      </main>
      <StickyAdMobile />
    </>
  );
}

const timelineCardStyle = {
  padding: "21px",
  border: "1px solid #eadfce",
  borderRadius: "16px",
  background: "white",
} as const;
