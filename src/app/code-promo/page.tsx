import type { Metadata } from "next";
import { Tag } from "lucide-react";
import Header from "@/app/components/Header";
import AdBlock from "@/app/components/AdBlock";
import OfferGrid from "@/app/components/OfferGrid";
import { CODE_PROMO_BRANDS } from "@/lib/code-promo-data";
import { CODE_PROMO_OFFERS } from "@/lib/code-promo-offers";

export const metadata: Metadata = {
  title: "Codes promo et réductions du moment | BonsPlansMania",
  description: "Recherchez une réduction par marchand et comparez les seuils, les dates et les conditions avant de commander.",
  alternates: { canonical: "https://bonsplansmania.fr/code-promo" },
};

export default function CodePromoIndexPage() {
  const now = new Date();
  const referenceDate = now.toLocaleDateString("en-CA", { timeZone: "Europe/Paris" });
  const alphabetizedBrands = [...CODE_PROMO_BRANDS].sort((a, b) =>
    a.name.localeCompare(b.name, "fr", { sensitivity: "base" }),
  );

  return (
    <>
      <Header activePage="/code-promo" />
      <main>
        <OfferGrid offers={CODE_PROMO_OFFERS} referenceDate={referenceDate} referenceTime={now.toISOString()} />
        <section className="container" style={{ padding: "0" }}>
          <AdBlock />
        </section>

        {/* Grid marques : découvrir toutes les marques */}
        <section id="marques" className="section-sm" style={{ background: "#F4F0E8", borderTop: "1px solid #D9D2C8", marginTop: "20px", scrollMarginTop: "90px" }}>
          <div className="container">
            <div style={{ marginBottom: "22px" }}>
              <div style={{ display: "inline-flex", alignItems: "center", gap: "6px", background: "#EFE8D8", color: "#735A24", padding: "6px 12px", borderRadius: "2px", fontSize: "0.72rem", fontWeight: 800, letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: "10px" }}>
                <Tag size={12} aria-hidden /> Trouver une marque
              </div>
              <h2 style={{ margin: 0, fontSize: "clamp(1.4rem, 3.5vw, 1.8rem)", fontWeight: 800, letterSpacing: "-0.01em" }}>
                Trouver un code promo par marque
              </h2>
              <p style={{ margin: "6px 0 0", color: "var(--muted-foreground)", fontSize: "0.95rem" }}>
                Choisis parmi {CODE_PROMO_BRANDS.length} marques pour voir ses codes, ses offres et leurs conditions.
              </p>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))", gap: "10px" }}>
              {alphabetizedBrands.map((brand) => (
                <a
                  key={brand.slug}
                  href={`/code-promo/${brand.slug}`}
                  style={{
                    textDecoration: "none",
                    background: "#FBFAF6",
                    border: "1px solid #D9D2C8",
                    borderRadius: "2px",
                    padding: "14px 14px",
                    display: "flex",
                    alignItems: "center",
                    gap: "12px",
                    transition: "border-color 0.15s, transform 0.15s",
                  }}
                >
                  <span
                    style={{
                      width: "34px",
                      height: "34px",
                      borderRadius: "8px",
                      background: brand.color,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      color: "white",
                      fontWeight: 800,
                      fontSize: "1rem",
                      flexShrink: 0,
                    }}
                  >
                    {brand.name.charAt(0)}
                  </span>
                  <span style={{ color: "var(--foreground)", fontWeight: 700, fontSize: "0.92rem" }}>{brand.name}</span>
                </a>
              ))}
            </div>
          </div>
        </section>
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
