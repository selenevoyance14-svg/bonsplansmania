import type { Metadata } from 'next';
import { getGiftCatalog } from '@/lib/gift-catalog';
import { giftPilot } from '@/lib/gift-pilot';
import GiftChoices from './GiftChoices';
import GiftCockpit from './GiftCockpit';
export const metadata: Metadata = { title: 'Pilotage des collections cadeaux', robots: { index: false, follow: false, noarchive: true } };
const now = Date.now();
export default function GiftAdministration() { const {gifts,pending}=getGiftCatalog(now,true);
  return <GiftCockpit report={giftPilot(gifts,now)}><GiftChoices items={[...gifts,...pending].map(({id,brand,title,merchant})=>({id,brand,title,merchant}))}/></GiftCockpit>; }
