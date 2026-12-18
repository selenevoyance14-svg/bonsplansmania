import type { Metadata } from 'next';
import Link from 'next/link';
import Header from '@/app/components/Header';
import { giftGuides } from '@/lib/gift-guides';
import GiftAssistant from '@/app/components/gifts/GiftAssistant';
import { getGiftCatalog } from '@/lib/gift-catalog';
export const metadata: Metadata = { title: 'La Fabrique à Cadeaux : idées personnalisées et liste de famille', description: 'Trouvez un cadeau selon ses goûts, votre budget et vos marques préférées. Préparez la liste de toute la famille sans inscription avec Bons Plans Mania.', alternates: { canonical: 'https://bonsplansmania.fr/idees-cadeaux' } };
export default function GiftPage() {
  const { gifts, pending, latest, asOf } = getGiftCatalog();
  return <>
    <Header activePage="/idees-cadeaux" />
    <main>
      <GiftAssistant gifts={gifts} pendingOffers={pending} latest={latest} guides={giftGuides(new Date(asOf))} asOf={asOf} standalone />
      <section className="container" style={{ padding: '25px 20px 55px' }}>
        <h2>Des idées au fil des saisons</h2>
        <p>Pour les fêtes, retrouvez aussi notre <Link href="/idees-cadeaux-noel-2026">guide cadeaux de Noël 2026</Link>, les <Link href="/bons-plans-jouets">bons plans jouets</Link> et les <Link href="/meilleures-box-beaute">box beauté</Link>.</p>
      </section>
    </main>
  </>;
}
