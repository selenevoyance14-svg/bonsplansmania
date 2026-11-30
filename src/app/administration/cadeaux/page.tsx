import type { Metadata } from 'next';
import { getGiftCatalog } from '@/lib/gift-catalog';
import { giftPilot } from '@/lib/gift-pilot';
import GiftCockpit from './GiftCockpit';
export const metadata: Metadata = { title: 'Pilotage des collections cadeaux', robots: { index: false, follow: false, noarchive: true } };
const now = Date.now();
export default function GiftAdministration() { return <GiftCockpit report={giftPilot(getGiftCatalog(now, true).gifts, now)}/>; }
