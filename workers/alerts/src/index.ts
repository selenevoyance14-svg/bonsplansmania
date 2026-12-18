import {searchArticles,interpret,type Entry} from "../../../src/lib/article-search"
import {snapshot} from "../../../src/lib/deal-model"
import {reviewDue} from "../../../src/lib/gift-freshness"
import { dueMonitoringBatch } from "../../../src/lib/gift-monitoring";
interface Env {
  ALERTS: KVNamespace;
  RESEND_API_KEY: string;
  FROM_EMAIL: string;
  FROM_NAME: string;
  SITE_URL: string;
  AMAZON_MONITORING_TOKEN: string;
}

type AlertKind = "product" | "brand" | "category";
type Frequency = "instant" | "daily";

interface DealAlert {
  id: string;
  email: string;
  query: string;
  normalizedQuery: string;
  kind: AlertKind;
  frequency: Frequency;
  createdAt: string;
  confirmedAt?: string;
  confirmToken: string;
  unsubscribeToken: string;
  source?: string;
  pendingUrls?: string[];
}

interface Article {
  title: string;
  url: string;
  description: string;
  category: string;
  image: string;
  date: string;
}

interface MonitoredLink { reviewHours?: number; slug: string; url: string; merchant: string; amazonAsin?: string; price?: string }
interface LinkCheck { slug: string; ok: boolean; status: number; checkedAt: string; merchant: string; finalUrl?: string; error?: string }
interface AmazonSnapshot { slug: string; asin: string; title?: string; price: number; displayPrice: string; previousPrice?: number; change?: number; changePercent?: number; inStock: boolean; availability?: string; checkedAt: string }

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders });
    const url = new URL(request.url);

    if (request.method === "POST" && url.pathname === "/alerts") {
      try {
        return await createAlert(request, env);
      } catch {
        // Keep CORS and a readable response even when storage or email fails.
        return json({ error: "Le service d’alertes est momentanément indisponible. Réessayez plus tard." }, 503);
      }
    }
    if (url.pathname === "/manage" && ["GET","POST"].includes(request.method)) return manage(request,url,env)
    if (request.method === "GET" && url.pathname === "/confirm") return confirmAlert(url, env);
    if (request.method === "GET" && url.pathname === "/unsubscribe") return unsubscribeAlert(url, env);
    if (request.method === "GET" && url.pathname === "/health") return json({ ok: true, service: "bonsplansmania-alerts", searchVersion: 2 });
    if (request.method === "GET" && url.pathname === "/monitoring/summary") return monitoringSummary(env);
    if (request.method === "GET" && url.pathname === "/monitoring/status") return monitoringStatus(url, env);
    if (request.method === "GET" && url.pathname === "/monitoring/statuses") return monitoringStatuses(url, env);
    if (request.method === "GET" && url.pathname === "/monitoring/amazon-price-drops") return amazonPriceDrops(env);
    return json({ error: "Route introuvable." }, 404);
  },

  async scheduled(controller: ScheduledController, env: Env): Promise<void> {
    await scanArticles(env);
    // Reserve the shared free KV quota for subscriptions: 4 monitoring batches/day,
    // instead of 96 batches writing up to 50 individual results each time.
    const time = new Date(controller.scheduledTime);
    if (time.getUTCMinutes() === 0 && time.getUTCHours() % 6 === 0) {
      await scanMerchantLinks(env);
      await scanAmazonPrices(env);
    }
  },
};

async function monitoringCatalog(env: Env): Promise<MonitoredLink[]> {
  const response = await fetch(`${env.SITE_URL}/monitoring-catalog.json`, { headers: { "User-Agent": "BonsPlansMania-Monitor/1.0" } });
  if (!response.ok) throw new Error(`Catalogue monitoring indisponible (${response.status})`);
  return response.json<MonitoredLink[]>();
}

async function scanMerchantLinks(env: Env): Promise<void> {
  const links = await monitoringCatalog(env);
  const observations = await env.ALERTS.get<Record<string,number>>("monitor:review-schedule", "json") || {};
  const batch = dueMonitoringBatch(links, observations, Date.now());
  const results: LinkCheck[] = [];
  for (const link of batch) {
    try {
      const checked = await fetch(link.url, { method: "GET", redirect: "follow", headers: { "User-Agent": "Mozilla/5.0 (compatible; BonsPlansManiaMonitor/1.0; +https://bonsplansmania.fr)" } });
      results.push({ slug: link.slug, ok: checked.status < 400, status: checked.status, checkedAt: new Date().toISOString(), merchant: link.merchant, finalUrl: checked.url });
      await checked.body?.cancel();
    } catch (error) {
      results.push({ slug: link.slug, ok: false, status: 0, checkedAt: new Date().toISOString(), merchant: link.merchant, error: error instanceof Error ? error.message : "Erreur réseau" });
    }
  }
  await Promise.all(results.map((result) => env.ALERTS.put(`monitor:result:${result.slug}`, JSON.stringify(result), { expirationTtl: 60 * 60 * 24 * 30 })));
  const retained = new Set(links.map(link=>link.slug));
  for (const slug of Object.keys(observations)) if(!retained.has(slug))delete observations[slug];
  for (const result of results) observations[result.slug] = Date.parse(result.checkedAt);
  await env.ALERTS.put("monitor:review-schedule", JSON.stringify(observations));
  await env.ALERTS.put("monitor:last-run", JSON.stringify({ checkedAt: new Date().toISOString(), checked: results.length, errors: results.filter((item) => !item.ok).length }));
}

async function scanAmazonPrices(env: Env): Promise<void> {
  if (!env.AMAZON_MONITORING_TOKEN) return;
  const catalog = (await monitoringCatalog(env)).filter((item): item is MonitoredLink & { amazonAsin: string } => Boolean(item.amazonAsin));
  if (!catalog.length) return;
  const start = Number(await env.ALERTS.get("amazon:cursor") || "0") % catalog.length;
  const batch = Array.from({ length: Math.min(20, catalog.length) }, (_, index) => catalog[(start + index) % catalog.length]);
  type AmazonItem = { asin?: string; title?: string; price?: string; priceAmount?: number; inStock?: boolean; availability?: string; checkedAt?: string };
  const chunks = [batch.slice(0, 10), batch.slice(10, 20)].filter((chunk) => chunk.length);
  const pages = await Promise.all(chunks.map(async (chunk) => {
    const response = await fetch(`${env.SITE_URL}/api/amazon/batch`, {
      method: "POST",
      headers: { Authorization: `Bearer ${env.AMAZON_MONITORING_TOKEN}`, "Content-Type": "application/json" },
      body: JSON.stringify({ asins: chunk.map((item) => item.amazonAsin) }),
    });
    if (!response.ok) throw new Error(`API Amazon groupée indisponible (${response.status})`);
    return response.json<{ items?: AmazonItem[] }>();
  }));
  const itemsByAsin = new Map(pages.flatMap((page) => page.items || []).flatMap((item) => item.asin ? [[item.asin, item] as const] : []));
  const snapshots: AmazonSnapshot[] = [];
  for (const deal of batch) {
    const item = itemsByAsin.get(deal.amazonAsin);
    if (!item || typeof item.priceAmount !== "number" || !item.price) continue;
    const previous = await env.ALERTS.get<AmazonSnapshot>(`amazon:price:${deal.slug}`, "json");
    const change = previous ? item.priceAmount - previous.price : undefined;
    const changePercent = previous && previous.price > 0 ? Math.round((change! / previous.price) * 100) : undefined;
    const snapshot: AmazonSnapshot = {
      slug: deal.slug,
      asin: deal.amazonAsin,
      title: item.title,
      price: item.priceAmount,
      displayPrice: item.price,
      previousPrice: previous?.price,
      change,
      changePercent,
      inStock: item.inStock !== false,
      availability: item.availability,
      checkedAt: item.checkedAt || new Date().toISOString(),
    };
    await env.ALERTS.put(`amazon:price:${deal.slug}`, JSON.stringify(snapshot), { expirationTtl: 60 * 60 * 24 * 90 });
    snapshots.push(snapshot);
  }
  await env.ALERTS.put("amazon:cursor", String(start + batch.length));
  await env.ALERTS.put("amazon:last-run", JSON.stringify({ checkedAt: new Date().toISOString(), checked: snapshots.length, cursor: start + batch.length, total: catalog.length }));
}

async function amazonPriceDrops(env: Env): Promise<Response> {
  const drops: AmazonSnapshot[] = [];
  let cursor: string | undefined;
  do {
    const page = await env.ALERTS.list({ prefix: "amazon:price:", cursor, limit: 1000 });
    const values = await Promise.all(page.keys.map((key) => env.ALERTS.get<AmazonSnapshot>(key.name, "json")));
    drops.push(...values.filter((value): value is AmazonSnapshot => Boolean(value && typeof value.change === "number" && value.change < 0)));
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor);
  drops.sort((a, b) => (a.changePercent || 0) - (b.changePercent || 0));
  return json({ drops, lastRun: await env.ALERTS.get("amazon:last-run", "json") });
}

async function monitoringSummary(env: Env): Promise<Response> {
  return json(await env.ALERTS.get("monitor:last-run", "json") || { checked: 0, errors: 0, checkedAt: null });
}

async function monitoringStatus(url: URL, env: Env): Promise<Response> {
  const slug = (url.searchParams.get("slug") || "").replace(/[^a-z0-9-]/gi, "");
  if (!slug) return json({ error: "Slug requis" }, 400);
  return json(await env.ALERTS.get(`monitor:result:${slug}`, "json") || { checkedAt: null });
}

async function monitoringStatuses(url: URL, env: Env): Promise<Response> {
  const slugs = (url.searchParams.get("slugs") || "")
    .split(",")
    .map((slug) => slug.replace(/[^a-z0-9-]/gi, ""))
    .filter(Boolean)
    .slice(0, 100);
  if (!slugs.length) return json({ results: {} });
  const entries = await Promise.all(slugs.map(async (slug) => [slug, await env.ALERTS.get<LinkCheck>(`monitor:result:${slug}`, "json")] as const));
  return json({ results: Object.fromEntries(entries.filter((entry) => Boolean(entry[1]))) });
}

async function createAlert(request: Request, env: Env): Promise<Response> {
  const body = await request.json<Record<string, unknown>>().catch(() => null);
  if (!body) return json({ error: "Demande invalide." }, 400);
  if (body.website) return json({ ok: true });

  const email = String(body.email || "").trim().toLowerCase();
  const query = String(body.query || "").trim().replace(/\s+/g, " ");
  const kind = String(body.kind || "product") as AlertKind;
  const frequency = String(body.frequency || "instant") as Frequency;
  const source = String(body.source || "").slice(0, 300);

  if (!/^\S+@\S+\.\S+$/.test(email) || email.length > 160) return json({ error: "Adresse e-mail invalide." }, 400);
  if (query.length < 2 || query.length > 80) return json({ error: "La recherche doit contenir entre 2 et 80 caractères." }, 400);
  if (!["product", "brand", "category"].includes(kind)) return json({ error: "Type d’alerte invalide." }, 400);
  if (!["instant", "daily"].includes(frequency)) return json({ error: "Fréquence invalide." }, 400);

  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  const rateKey = `rate:${await shortHash(ip)}`;
  const currentRate = Number(await env.ALERTS.get(rateKey) || "0");
  if (currentRate >= 8) return json({ error: "Trop de demandes. Réessayez dans une heure." }, 429);
  await env.ALERTS.put(rateKey, String(currentRate + 1), { expirationTtl: 3600 });

  const duplicate = await findDuplicate(env, email, query, kind);
  if (duplicate?.confirmedAt) return json({ ok: true, alreadyExists: true });

  const id = duplicate?.id || crypto.randomUUID();
  const alert: DealAlert = {
    id,
    email,
    query,
    normalizedQuery: normalize(query),
    kind,
    frequency,
    createdAt: duplicate?.createdAt || new Date().toISOString(),
    confirmToken: crypto.randomUUID() + crypto.randomUUID(),
    unsubscribeToken: duplicate?.unsubscribeToken || crypto.randomUUID() + crypto.randomUUID(),
    source,
  };
  await env.ALERTS.put(`alert:${id}`, JSON.stringify(alert));
  try {
    await sendConfirmation(alert, env);
  } catch (error) {
    // Do not leave a new pending subscription after a failed confirmation.
    if (duplicate) await env.ALERTS.put(`alert:${id}`, JSON.stringify(duplicate));
    else await env.ALERTS.delete(`alert:${id}`);
    throw error;
  }
  return json({ ok: true });
}

async function confirmAlert(url: URL, env: Env): Promise<Response> {
  const token = url.searchParams.get("token") || "";
  const alert = await findByToken(env, token, "confirmToken");
  if (!alert) return htmlPage("Lien invalide", "Ce lien de confirmation est invalide ou a expiré.", env.SITE_URL, 404);
  alert.confirmedAt = new Date().toISOString();
  await env.ALERTS.put(`alert:${alert.id}`, JSON.stringify(alert));
  return htmlPage("Alerte activée !", `Nous surveillons maintenant « ${escapeHtml(alert.query)} » pour vous.`, `${env.SITE_URL}/recherche?q=${encodeURIComponent(alert.query)}`);
}

async function unsubscribeAlert(url: URL, env: Env): Promise<Response> {
  const token = url.searchParams.get("token") || "";
  const alert = await findByToken(env, token, "unsubscribeToken");
  if (!alert) return htmlPage("Alerte introuvable", "Cette alerte est déjà supprimée ou le lien est invalide.", env.SITE_URL, 404);
  await env.ALERTS.delete(`alert:${alert.id}`);
  return htmlPage("Alerte supprimée", `Vous ne recevrez plus d’alerte pour « ${escapeHtml(alert.query)} ».`, env.SITE_URL);
}

async function manage(request:Request,url:URL,env:Env){
 const token=url.searchParams.get("token")||""
 const alert=await findByToken(env,token,"unsubscribeToken")
 const headers={"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store","Referrer-Policy":"no-referrer","Content-Security-Policy":"default-src 'none'; form-action 'self'; frame-ancestors 'none'"}
 if(!alert?.confirmedAt)return new Response("Lien invalide",{status:404,headers})
 if(request.method==="POST"){
 if(request.headers.get("Origin")!==url.origin)return new Response(null,{status:403})
 const form=await request.formData(),query=String(form.get("query")||"").trim(),frequency=form.get("frequency")
 if(query.length<2||query.length>80||!(frequency==="instant"||frequency==="daily"))return new Response("Critères incorrects",{status:400,headers})
 const duplicate=await findDuplicate(env,alert.email,query,alert.kind)
 if(duplicate&&duplicate.id!==alert.id)return new Response("Cette alerte existe déjà.",{status:409,headers})
 await env.ALERTS.put("alert:"+alert.id,JSON.stringify({...alert,query,normalizedQuery:normalize(query),frequency,pendingUrls:[]}))
 return new Response("Alerte mise à jour.",{headers})
 }
 return new Response(`<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Mon alerte</title><h1>Modifier mon alerte</h1><form method="post"><label>Recherche <input required minlength="2" maxlength="80" name="query" value="${escapeHtml(alert.query)}"></label><label> Fréquence <select name="frequency"><option value="instant">À chaque nouveauté</option><option value="daily" ${alert.frequency==="daily"?"selected":""}>Chaque jour</option></select></label><button>Enregistrer</button></form><a href="/unsubscribe?token=${encodeURIComponent(token)}">Supprimer cette alerte</a></html>`,{headers})
}

async function scanArticles(env: Env): Promise<{ seeded?: number; newArticles?: number; emails?: number }> {
  const response = await fetch(`${env.SITE_URL}/articles.json`, { headers: { "User-Agent": "BonsPlansMania-Alerts/1.0" } });
  if (!response.ok) throw new Error(`Catalogue indisponible (${response.status})`);
  const articles = await response.json<Article[]>();
  const parisDate = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Europe/Paris",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
  const eligibleArticles = articles.filter((article) => !article.date || article.date <= parisDate);
  const currentUrls = eligibleArticles.map((article) => article.url);
  const seen = await env.ALERTS.get<string[]>("state:seen-urls", "json");
  if (!seen) {
    await env.ALERTS.put("state:seen-urls", JSON.stringify(currentUrls));
    return { seeded: currentUrls.length };
  }

  const seenSet = new Set(seen);
  const newArticles = eligibleArticles.filter((article) => !seenSet.has(article.url));

  const alerts = await listAlerts(env);
  let emails = 0;
  const parisHour = Number(new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", hour: "2-digit", hour12: false }).format(new Date()));

  const subscribed=alerts.filter(a=>a.confirmedAt)
  const pending=new Set(subscribed.flatMap(a=>parisHour===8?a.pendingUrls||[]:[]))
  const candidates=eligibleArticles.filter(a=>pending.has(a.url)||!seenSet.has(a.url))
  const lookup=new Map<string,Entry>()
  if(subscribed.length&&candidates.length){
    const res=await fetch(env.SITE_URL+"/search-index.json")
    if(!res.ok)throw Error("Index de recherche indisponible")
    const entries=(await res.json<{rows:Entry[]}>()).rows
    const wanted=new Set(candidates.map(a=>a.url.split("/article/").pop()))
    const rows=entries.filter(a=>wanted.has(a.slug))
    const priceAlerts=subscribed.filter(a=>{const i=interpret(a.query);return i.off||i.min||isFinite(i.max)||i.terms.includes("promo")})
    for(const a of rows){
      if(a.checked&&reviewDue(a.checked,a.merchant||"")<Date.now()){delete a.price;delete a.off}
      if(a.amazonAsin&&!a.multipleOffers&&priceAlerts.some(s=>searchArticles([a],s.query,true).length)){
        const res=await fetch(env.SITE_URL+"/api/amazon/"+a.amazonAsin+"?v=2")
        const obs=res.ok?snapshot(a.amazonAsin,await res.json<import("../../../src/lib/amazon-offer-client").LiveAmazonOffer>(),Date.now(),(a as Entry&{deal?:import("../../../src/lib/deal-model").Deal}).deal?.showObservedPrice):undefined
        a.amount=obs?.price
        a.available=obs?.available
        a.off=obs?.price&&obs.before&&obs.before>obs.price?100*(obs.before-obs.price)/obs.before:undefined
      }
      lookup.set(a.slug,a)
    }
  }
  function articleMatches(article:Article,alert:DealAlert){
    const a=lookup.get(article.url.split("/article/").pop()||"")
    return !!a&&searchArticles([a],alert.query).length>0
  }
  for (const alert of subscribed) {
    const matches = newArticles.filter((article) => articleMatches(article, alert));
    if (!matches.length) continue;
    if (alert.frequency === "instant") {
      await sendDeals(alert, matches, env);
      emails += 1;
    } else {
      alert.pendingUrls = [...new Set([...(alert.pendingUrls || []), ...matches.map((article) => article.url)])];
      await env.ALERTS.put(`alert:${alert.id}`, JSON.stringify(alert));
    }
  }

  if (parisHour === 8) {
    for (const alert of alerts.filter((item) => item.confirmedAt && item.frequency === "daily" && item.pendingUrls?.length)) {
      const matches = eligibleArticles.filter((article) => alert.pendingUrls?.includes(article.url)&&articleMatches(article,alert));
      if (matches.length) {
        await sendDeals(alert, matches, env);
        emails += 1;
      }
      alert.pendingUrls = [];
      await env.ALERTS.put(`alert:${alert.id}`, JSON.stringify(alert));
    }
  }

  if (JSON.stringify(seen) !== JSON.stringify(currentUrls)) {
    await env.ALERTS.put("state:seen-urls", JSON.stringify(currentUrls));
  }
  return { newArticles: newArticles.length, emails };
}

async function sendConfirmation(alert: DealAlert, env: Env) {
  const workerBase = "https://bonsplansmania-alerts.selenevoyance14.workers.dev";
  const confirmUrl = `${workerBase}/confirm?token=${encodeURIComponent(alert.confirmToken)}`;
  const unsubscribeUrl = `${workerBase}/unsubscribe?token=${encodeURIComponent(alert.unsubscribeToken)}`;
  await sendEmail(env, {
    to: alert.email,
    subject: `Confirmez votre alerte « ${alert.query} »`,
    html: emailShell(`
      <p style="margin:0 0 10px;color:#96344e;font-weight:700">ALERTE ${kindLabel(alert.kind).toUpperCase()}</p>
      <h1 style="margin:0 0 18px;font:700 30px Georgia,serif;color:#291d20">Confirmez votre alerte</h1>
      <p style="color:#5f5551;line-height:1.7">Vous souhaitez être prévenu(e) des nouveaux bons plans correspondant à <strong>« ${escapeHtml(alert.query)} »</strong>.</p>
      <p style="margin:28px 0"><a href="${confirmUrl}" style="display:inline-block;padding:14px 22px;border-radius:8px;background:#96344e;color:#fff;text-decoration:none;font-weight:700">Activer mon alerte</a></p>
      <p style="font-size:12px;color:#827772"><a href="${workerBase}/manage?token=${encodeURIComponent(alert.unsubscribeToken)}">Modifier après confirmation</a> · <a href="${unsubscribeUrl}">Supprimer cette alerte</a>. Si vous n’êtes pas à l’origine de cette demande, ignorez ce message.</p>`),
  });
}

async function sendDeals(alert: DealAlert, articles: Article[], env: Env) {
  const workerBase = "https://bonsplansmania-alerts.selenevoyance14.workers.dev";
  const cards = articles.slice(0, 8).map((article) => `<div style="padding:18px 0;border-bottom:1px solid #eadfd9"><p style="margin:0 0 6px;color:#96344e;font-size:12px;font-weight:700;text-transform:uppercase">${escapeHtml(article.category)}</p><h2 style="margin:0 0 8px;font:700 21px Georgia,serif"><a href="${article.url}?utm_source=alerte&utm_medium=email&utm_campaign=${encodeURIComponent(alert.kind)}" style="color:#291d20;text-decoration:none">${escapeHtml(article.title)}</a></h2><p style="margin:0 0 12px;color:#665b56;line-height:1.55">${escapeHtml(article.description)}</p><a href="${article.url}?utm_source=alerte&utm_medium=email&utm_campaign=${encodeURIComponent(alert.kind)}" style="color:#96344e;font-weight:700">Voir le bon plan →</a></div>`).join("");
  await sendEmail(env, {
    to: alert.email,
    subject: articles.length === 1 ? `Nouveau bon plan pour « ${alert.query} »` : `${articles.length} nouveaux bons plans pour « ${alert.query} »`,
    html: emailShell(`<p style="margin:0 0 10px;color:#96344e;font-weight:700">VOTRE ALERTE « ${escapeHtml(alert.query).toUpperCase()} »</p><h1 style="margin:0 0 16px;font:700 30px Georgia,serif;color:#291d20">${articles.length === 1 ? "Une nouvelle offre vient de paraître" : `${articles.length} nouvelles offres viennent de paraître`}</h1>${cards}<p style="margin-top:24px;font-size:12px;color:#827772">Cette alerte est indépendante de la newsletter. <a href="${workerBase}/manage?token=${encodeURIComponent(alert.unsubscribeToken)}">Modifier cette alerte</a> · <a href="${workerBase}/unsubscribe?token=${encodeURIComponent(alert.unsubscribeToken)}">Supprimer cette alerte</a>.</p>`),
  });
}

async function sendEmail(env: Env, message: { to: string; subject: string; html: string }) {
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: `${env.FROM_NAME} <${env.FROM_EMAIL}>`, ...message }),
  });
  if (!response.ok) throw new Error(`Échec Resend (${response.status})`);
}

async function listAlerts(env: Env): Promise<DealAlert[]> {
  const alerts: DealAlert[] = [];
  let cursor: string | undefined;
  do {
    const page = await env.ALERTS.list({ prefix: "alert:", cursor });
    const values = await Promise.all(page.keys.map((key) => env.ALERTS.get<DealAlert>(key.name, "json")));
    alerts.push(...values.filter((value): value is DealAlert => Boolean(value)));
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor);
  return alerts;
}

function signature(q:string){
 const {age,kind,terms,min,max,strict,off}=interpret(q)
 return JSON.stringify([age,kind,terms.sort(),min,max,strict,off])
}
async function findDuplicate(env: Env, email: string, query: string, kind: AlertKind) {
  return (await listAlerts(env)).find((alert) => alert.email === email && signature(alert.query) === signature(query) && alert.kind === kind);
}

async function findByToken(env: Env, token: string, field: "confirmToken" | "unsubscribeToken") {
  if (token.length < 40) return undefined;
  return (await listAlerts(env)).find((alert) => alert[field] === token);
}

function kindLabel(kind: AlertKind) { return kind === "brand" ? "marque" : kind === "category" ? "catégorie" : "produit"; }
function normalize(value: string) { return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim(); }
async function shortHash(value: string) { const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)); return [...new Uint8Array(digest)].slice(0, 8).map((byte) => byte.toString(16).padStart(2, "0")).join(""); }
function escapeHtml(value: string) { return value.replace(/[&<>'"]/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" }[character] || character)); }
function emailShell(content: string) { return `<div style="margin:0;padding:28px 12px;background:#f8f4f1;font-family:Arial,sans-serif"><div style="max-width:620px;margin:auto;padding:32px;background:#fff;border-radius:14px"><p style="margin:0 0 26px;font:700 23px Georgia,serif;color:#291d20">Bons Plans <span style="color:#96344e">Mania</span></p>${content}</div></div>`; }
function htmlPage(title: string, message: string, href: string, status = 200) { return new Response(`<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${title} | Bons Plans Mania</title><body style="margin:0;background:#faf6f3;font-family:Arial,sans-serif;color:#291d20"><main style="max-width:620px;margin:10vh auto;padding:35px;background:#fff;border:1px solid #eadfd9;border-radius:16px;text-align:center"><p style="font:700 23px Georgia,serif">Bons Plans <span style="color:#96344e">Mania</span></p><h1 style="font:700 32px Georgia,serif">${title}</h1><p style="color:#665b56;line-height:1.65">${message}</p><a href="${href}" style="display:inline-block;margin-top:14px;padding:13px 20px;border-radius:8px;background:#96344e;color:#fff;text-decoration:none;font-weight:700">Retour sur Bons Plans Mania</a></main></body></html>`, { status, headers: { "Content-Type": "text/html; charset=utf-8" } }); }
function json(body: unknown, status = 200) { return Response.json(body, { status, headers: corsHeaders }); }
