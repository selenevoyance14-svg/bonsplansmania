import Header from "@/app/components/Header";
import OfferGrid from "@/app/components/OfferGrid";
import { CODE_PROMO_OFFERS, getActiveOffers } from "@/lib/code-promo-offers";
import { route, size } from "@/lib/promo-rules";
export function generateStaticParams() {
  return Array.from(
    { length: Math.max(0, Math.ceil(getActiveOffers().length / size) - 1) },
    (_, i) => ({ numero: String(i + 2) }),
  );
}
type Props = { params: Promise<{ numero: string }> };
export async function generateMetadata({ params }: Props) {
  const n = Number((await params).numero);
  return {
    title: "Codes promo et réductions – page " + n,
    alternates: { canonical: "https://bonsplansmania.fr" + route(n) },
  };
}
export default async function Page({ params }: Props) {
  return (
    <>
      <Header activePage="/code-promo" />
      <main>
        <OfferGrid
          offers={CODE_PROMO_OFFERS}
          page={Number((await params).numero)}
        />
      </main>
    </>
  );
}
