export type AmazonHeading = { title: string; detail: string; intro: string }

export function amazonHeading(title: string, description: string, asin: string,
  display?: Partial<AmazonHeading>, variant?: string, reference?: string): AmazonHeading {
  const clean = (text = '') => (typeof text === 'string' ? text : '').split(asin).join('').replace(/\bASIN\b\s*:?/gi, '')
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
    const color = name.match(/\s+(noire?|blanc|blanche|bleue?|rose|rouge|verte?|argentée?)$/i)
    if (color && name.length - color[0].length >= 10) {
      name = name.slice(0, -color[0].length)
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
