export interface ArticleInfo {
  title: string;
  url: string;
  description: string;
  category: string;
  image: string;
  date?: string;
}
export const NEWSLETTER_CRON = "0 7 * * *";
// Cadence fixe de 48 h, sans remise à zéro au changement de mois.
export function isNewsletterDay(time: number): boolean {
  return Math.floor(time / 86_400_000) % 2 === 0;
}
export function selectNewsletterArticles(data: ArticleInfo[], previous: string[] = [], time?: number): ArticleInfo[] {
  // Cette sélection de novembre peut être absente des 50 dernières publications.
  if (time !== undefined && new Date(time).toISOString().slice(0, 10) === "2026-12-19") {
    const path = "/article/noel-carrefour-6-jouets-premier-age-moins-50-euros-2026";
    data = [{
      title: "Jouets de Noël chez Carrefour et Market, deux offres jusqu’au 20 décembre",
      url: "https://bonsplansmania.fr" + path,
      image: "/images/articles/noel-carrefour-6-jouets-premier-age-2026.webp",
      category: "bon-plan",
      description: "Du 18 au 20 décembre, présentez votre carte Club ou PASS en un seul passage en caisse, hors Drive et Marketplace. Chez Market, 30 € de jouets éligibles donnent un bon de 10 € hors LEGO, valable du 21 au 27 décembre dans le même Market. En hypermarché, 50 € donnent 20 € en bon, jusqu’à 80 € pour 200 € payés. À utiliser du 21 décembre au 3 janvier dans un hypermarché participant. Vous payez vos jouets aujourd’hui et utilisez le bon plus tard.",
    }, ...data.filter(a => !a.url?.endsWith(path))];
  }
  const seen = new Set(previous);
  const candidates = data.filter(a => {
    if (!a.title || !a.url || !a.image || /\.svg(?:\?|$)/i.test(a.image) || seen.has(a.url)) return false;
    if (!['bon-plan', 'code-promo', 'box-beaute', 'calendrier-avent', 'concours', 'test-gratuit', 'test'].includes(a.category)) return false;
    seen.add(a.url);
    return true;
  });
  const extras = candidates.filter(a => ['concours', 'test-gratuit', 'test'].includes(a.category));
  const offers = candidates.filter(a => !extras.includes(a));
  // Un concours ou une candidature en bonus, seulement si disponible.
  return [...offers.slice(0, extras.length ? 4 : 5), ...extras.slice(0, 1)].slice(0, 5);
}
function esc(s: string): string { return s.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!)); }
function url(value: string, site: string): string {
  const target = new URL(value, site);
  return target.origin === new URL(site).origin ? esc(target.href) : esc(site);
}
function imageUrl(value: string, site: string): string | undefined {
  try {
    const target = new URL(value, site);
    // Merchant-hosted product photos are valid images too. Never replace an
    // external image with the homepage HTML, which breaks email rendering.
    if (target.protocol !== 'https:' || /\.svg(?:$)/i.test(target.pathname)) return undefined;
    return esc(target.href);
  } catch {
    return undefined;
  }
}
export function newsletterSubject(articles: ArticleInfo[]): string {
  const title = articles[0]?.title.replace(/\s+/g, ' ').trim() || 'Vos nouvelles trouvailles Bons Plans Mania';
  return title + (articles.length > 1 ? ` + ${articles.length - 1} trouvailles à découvrir` : '');
}
export function buildNewsletterHTML(articles: ArticleInfo[], site: string): string {
  const cards = articles.map((a, i) => {
    const image = imageUrl(a.image, site);
    return `<tr><td style="padding:0 24px 28px">
    <p style="margin:0 0 10px;color:#b63050;font-size:13px;font-weight:bold">${i === 0 ? 'LE COUP DE CŒUR DE LA SÉLECTION' : a.category === 'concours' ? 'LE COIN CONCOURS' : ['test','test-gratuit'].includes(a.category) ? 'UNE CANDIDATURE À DÉCOUVRIR' : 'À DÉCOUVRIR AUSSI'}</p>
    ${image ? `<a href="${url(a.url,site)}"><img src="${image}" alt="${esc(a.title)}" width="552" style="display:block;width:100%;max-width:552px;height:auto;border:0;border-radius:12px"></a>` : ''}
    <h2 style="font-size:${i===0?24:20}px;line-height:1.3;margin:16px 0 10px"><a href="${url(a.url,site)}" style="color:#153d3d;text-decoration:none">${esc(a.title)}</a></h2>
    <p style="font-size:16px;line-height:1.6;color:#455454;margin:0 0 16px">${esc(a.description)}</p>
    <table role="presentation" cellspacing="0" cellpadding="0"><tr><td bgcolor="#137b75" style="border-radius:8px"><a href="${url(a.url,site)}" style="display:inline-block;padding:14px 20px;color:white;text-decoration:none;font-weight:bold">${a.category==='concours'?'Voir les lots et les conditions': ['test','test-gratuit'].includes(a.category)?'Découvrir le test et candidater':'Je découvre le bon plan'} →</a></td></tr></table>
    </td></tr>`;
  }).join('');
  return `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Les trouvailles de Nathalie — Bons Plans Mania</title></head>
  <body style="margin:0;background:#f4f7f6;font-family:Arial,Helvetica,sans-serif">
  <div style="display:none;max-height:0;overflow:hidden">${esc(articles[0]?.description || '')}</div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center" style="padding:20px 8px">
  <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="width:100%;max-width:600px;background:white">
  <tr><td bgcolor="#153d3d" style="padding:28px 24px;color:white"><p style="margin:0;font-size:24px;font-weight:bold">Bons Plans <span style="color:#ff91aa">Mania</span></p><p style="margin:10px 0 0;font-size:17px">Les trouvailles de Nathalie 💕</p></td></tr>
  <tr><td style="padding:26px 24px;color:#344747;font-size:16px;line-height:1.7"><p style="margin:0 0 12px">Coucou 👋</p><p style="margin:0">Voici une petite sélection à découvrir aujourd’hui. Ouvrez les offres qui vous plaisent pour retrouver les prix actuels et toutes les conditions. J’espère que vous y trouverez votre bonheur !</p></td></tr>
  ${cards}
  <tr><td style="padding:8px 24px 28px;color:#344747;font-size:16px;line-height:1.7"><p>À très vite,<br><strong>Nathalie</strong><br>Bons Plans Mania</p><a href="${esc(site)}/bons-plans-en-cours" style="color:#137b75">Voir toutes les offres en cours →</a></td></tr>
  <tr><td bgcolor="#edf3f1" style="padding:22px 24px;font-size:12px;line-height:1.6;color:#536663"><p>Une sélection tous les deux jours, lorsqu’il y a de nouvelles offres. Les prix et les stocks peuvent évoluer. Les tests produits sont soumis aux conditions de sélection des organisateurs.</p><p>Certains liens sont affiliés : Bons Plans Mania peut percevoir une commission sans coût supplémentaire pour vous.</p><p>Vous recevez cet e-mail après votre inscription à Bons Plans Mania. <a href="{{UNSUB_URL}}" style="color:#536663">Se désabonner</a></p></td></tr>
  </table></td></tr></table></body></html>`;
}
