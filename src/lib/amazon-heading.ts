export type AmazonHeading = { title: string; detail: string; intro: string }

export function amazonHeading(title: string, description: string, asin: string,
  display?: Partial<AmazonHeading>, variant?: string, reference?: string): AmazonHeading {
  const clean = (text = '') => (typeof text === 'string' ? text : '').replace(asin || '\u0000', '').replace(/\bASIN\b\s*:?/gi, '')
    .replace(/\bB0[A-Z0-9]{8}\b/g, '').replace(/^[\s·:–-]+|[\s·:–-]+$/g, '').trim()
  let name = clean(display?.title || title)
  const details: string[] = []
  if (!display?.title) {
    // Keep retail model names intact. Only move clearly delimited specifications.
    const parts = name.split(/\s+[–—]\s+/)
    if (parts.length === 2 && parts[0].length >= 10 && !/€|%/.test(parts[1])
      && /^(?:\d|noir|blanc|bleu|rose|rouge|français|clavier français|avec |sans )/i.test(parts[1])) {
      name = parts[0]
      details.push(parts[1])
    }
    const size = name.match(/,?\s+taille (\d{1,3}|XS|S|M|L|XL|XXL)$/i)
    if (size && name.length - size[0].length >= 10) {
      name = name.slice(0, -size[0].length)
      details.unshift("Taille "+size[1])
    }
    const color = !/\b(?:citron|thé|chocolat|poivre|café|vin|points?|lèvres|bougie|jarre|parfum|savon)\b/i.test(name)
      ? name.match(/\s+((?:noire?|blanc|blanche|bleue?|rose|rouge|verte?|argentée?)s?)(?: (XS|S|M|L|XL|XXL))?$/i)
      : null
    if (color && name.length - color[0].length >= 10) {
      name = name.slice(0, -color[0].length)
      if (color[2]) details.unshift("Taille "+color[2])
      details.unshift(color[1][0].toUpperCase()+color[1].slice(1))
    }
  }
  if (display?.detail) details.push(clean(display.detail))
  else {
    for (const value of [clean(variant), ...clean(reference).split(/\s*·\s*/)]) {
      if (value && ![name,...details].join(' ').toLowerCase().includes(value.toLowerCase()))
        details.push(/^(?=.*\d)[A-Z][A-Z0-9-]{4,}$/.test(value) ? 'Réf. '+value : value)
    }
  }
  const intro = clean(display?.intro || description)
  return {title:name || 'Offre Amazon', detail:details.filter(Boolean).join(' · '),
    intro:intro === name ? '' : intro}
}

// Presentation only. Never infer a product from an Amazon tag or secondary link.
export function individualAmazon(meta: import('./articles').ArticleMeta, content: string) {
  if (meta.category !== 'bon-plan' || meta.guide || meta.merchantTip ||
      /^(?:selection-|bons-plans-|meilleurs-bons-plans-|guide-)|-comparatif-|^bon-plan-amazon-philips-sonicare-ventes-flash-/.test(meta.slug)) return
  const url = meta.affiliateUrl || ''
  const short = /^https?:\/\/(?:amzn\.to|amzn\.eu|link\.amazon)\//i.test(url)
  const direct = /^https?:\/\/(?:www\.)?amazon\.fr\/(?:[^?#]*\/)?(?:dp|gp\/product|gp\/aw\/d)\/([A-Z0-9]{10})\b/i.exec(url)
  if (!direct && !short) return
  if (new Set(Array.from(content.matchAll(/amazon\.fr\/(?:[^\s?#)]*?\/)?(?:dp|gp\/product|gp\/aw\/d)\/([A-Z0-9]{10})\b/gi),m=>m[1].toUpperCase())).size>1) return
  const id = meta.amazonAsin || direct?.[1] || ''
  // The card and hero have their own price area. Retain all commercial terms in the body.
  const title = meta.title.replace(/^Bon plan Amazon\s*:?\s+/i, '').replace(/\s*(?:à partir de|à|dès|pour|au prix de|passe à|:)\s+\d[\d .,  ]*€.*$/i,'')
    .replace(/\s+(?:chez|sur) Amazon(?:\.fr)?[.!]?$/i,'').trim()
  const intro = meta.description.split(/(?<=[.!?])\s+/).filter(sentence =>
    !sentence.includes("€") || /coupon|code promo|dès|abonnement|livraison|rembours/i.test(sentence)).join(" ")
  return amazonHeading(title || meta.title, intro, id, meta.amazonDisplay, meta.variant, meta.deal?.reference)
}
