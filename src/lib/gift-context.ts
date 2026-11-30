import { normalizedTerm } from './gift-relevance';
/** Lightweight metadata-only links: do not load the whole gift catalogue on every article. */
export function giftContext(meta: { category: string; title: string; description: string; tags: string[] }, expired: boolean) {
  if (expired || !['bon-plan','box-beaute','calendrier-avent','guide'].includes(meta.category)) return null;
  const text = normalizedTerm([meta.title,meta.description,...meta.tags].join(' '));
  if (/lessive|detergent|aspirateur|robot piscine|tondeuse|croquettes|litiere|imprimante|couches|rembourse|concours/.test(text)) return null;
  const univers = /coffret|parfum|beaute|clarins|nuxe|rituals|blissim|medicube|cosrx/.test(text) ? 'Beauté' : /lego|vtech|playmobil|jouet|peluche|barbie/.test(text) ? 'Jouets' : /bijou|montre|swarovski|chausson/.test(text) ? 'Mode' : /chocolat|gourmand|miel/.test(text) ? 'Gourmandises' : /puzzle|aquarelle|dessin/.test(text) ? 'Loisirs créatifs' : null;
  return univers ? { href: '/idees-cadeaux?univers='+encodeURIComponent(univers), label: 'Comparer d’autres idées cadeaux '+univers.toLocaleLowerCase('fr-FR') } : null;
}
