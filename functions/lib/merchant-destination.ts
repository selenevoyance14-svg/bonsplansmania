// Resolve the product page without visiting a tracking link or issuing an affiliate click.
const approved = new Set([
  "www.e.leclerc", "www.carrefour.fr", "www.cdiscount.com", "www.yesstyle.com",
  "www.darty.com", "www.greenweez.com", "www.beautysuccess.fr", "www.parfumsmoinschers.com",
  "www.mademoiselle-bio.com", "www.leanature.com", "fr.loccitane.com", "www.lookfantastic.fr",
  "www.adopt.com", "www.electrodepot.fr", "seasonly.fr", "baija.com", "miin-cosmetics.fr",
  "www.musculation.com", "www.zooplus.fr", "www.sport-outlet.fr", "www.adidas.fr", "blissim.fr", "production.blissim.fr",
  "www.sharkninja.fr", "www.footlocker.fr", "pranarom.fr", "mybeautyfactory.fr", "www.francoisesaget.com",
  "www.atida.fr", "www.boulanger.com", "www.ricaud.com", "www.caroll.com", "www.isinwheel.fr",
  "www.lidl.fr", "www.micromania.fr", "www.beaba.com", "www.cartenoire.fr", "www.clarins.fr",
  "demainbeauty.com", "www.jdsports.fr", "lollipops.fr", "www.rougier-ple.fr", "grainesdepelerins.com",
  "www.prescriptionlab.com", "scribblesnacks.com", "topartparis.com",
]);

const networks = new Map([
  ["www.awin1.com", "ued"], ["track.effiliation.com", "url"], ["lb.affilae.com", "lp"],
  ...["action.metaffiliation.com", "zmk.parfumsmoinschers.com", "ryt.leanature.com", "irb.baija.com",
    "shd.musculation.com", "aye.francoisesaget.com", "nwq.atida.fr", "xht.micromania.fr", "oam.beaba.com",
    "fou.lollipops.fr", "afi.rougier-ple.fr", "xiu.prescriptionlab.com"].map(host => [host, "redir"] as const),
]);

export function merchantDestination(value: string): URL | undefined {
  try {
    let url = new URL(value);
    const key = networks.get(url.hostname);
    if (key) url = new URL(url.searchParams.get(key) || "");
    if (url.protocol !== "https:" || url.port || url.username || url.password) return;
    if (url.hostname === "www.prozis.com") {
      if (!/^\/fr\/fr\/prozis\/[a-z0-9-]+\/?$/.test(url.pathname) || url.search || url.hash) return;
      return url;
    }
    if (!approved.has(url.hostname)) return;
    if (url.pathname === "/" || /\/(login|cart|checkout|panier|account|search|recherche|redirect)(\/|$)/i.test(url.pathname)) return;
    // Keep seller, store, shade, size and other variant selectors.
    for (const name of Array.from(url.searchParams.keys())) {
      if (/^(utm_|eaf-|eseg-|sv_|at_|ae$|rco$|msclkid$|cm_mmc$|sca_ref$|sv1$)/i.test(name)) url.searchParams.delete(name);
    }
    url.hash = "";
    return url;
  } catch { return; }
}
