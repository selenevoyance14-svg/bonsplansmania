import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';

// Read-only audit. Export GSC Search results > Pages over the stated periods, without filters.
const args = process.argv.slice(2);
const value = (flag) => args[args.indexOf(flag) + 1];
const date = args.includes('--date') ? value('--date') : new Intl.DateTimeFormat('en-CA', {timeZone:'Europe/Paris'}).format(new Date());
if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error('Date attendue : YYYY-MM-DD');
function parse(text) {
  const delimiter = text.split('\n')[0].includes('\t') ? '\t' : ',';
  const rows = []; let row = [], cell = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '"') { if (quoted && text[i+1] === '"') {cell += '"';i++;} else quoted = !quoted; }
    else if (!quoted && c === delimiter) {row.push(cell);cell='';}
    else if (!quoted && c === '\n') {row.push(cell.replace(/\r$/, ''));rows.push(row);row=[];cell='';}
    else cell += c;
  }
  if (cell || row.length) {row.push(cell.replace(/\r$/, ''));rows.push(row);}
  return rows;
}
function readGsc(flag) {
  if (!args.includes(flag)) return null;
  const [header,...rows] = parse(fs.readFileSync(value(flag),'utf8').replace(/^\uFEFF/,''));
  const normalized = header.map(s=>s.trim().toLowerCase());
  const page = normalized.findIndex(s=>['top pages','pages les plus populaires','page','pages','url'].includes(s));
  const clicks = normalized.findIndex(s=>['clicks','clics'].includes(s));
  const impressions = normalized.indexOf('impressions');
  if ([page,clicks,impressions].some(n=>n<0)) throw new Error(`Colonnes GSC introuvables dans ${flag}`);
  const result = new Map();
  for (const row of rows) {
    if (!row[page]) continue;
    const url = new URL(row[page]);
    if (url.hostname !== 'bonsplansmania.fr' && url.hostname !== 'www.bonsplansmania.fr') continue;
    const key = url.pathname.replace(/\/$/,'');
    const number = s => Number((s||'').replace(/[\s\u00a0,]/g,''));
    const clickCount=number(row[clicks]), impressionCount=number(row[impressions]);
    if (!Number.isFinite(clickCount)||!Number.isFinite(impressionCount)) throw new Error('Mesure GSC invalide');
    if (result.has(key)) throw new Error(`Plusieurs lignes pour ${key} : exporter par page uniquement`);
    result.set(key,{clicks:clickCount,impressions:impressionCount});
  }
  return result;
}
const gsc90=readGsc('--gsc-90'),gsc16=readGsc('--gsc-16');
const complete90=args.includes('--complete-90');
if(complete90&&!gsc90) throw new Error('--complete-90 exige --gsc-90');
const header=['url','publication','mise_a_jour','categorie','expiration_confirmee','fin','indexation_actuelle_frontmatter','clics_90j','impressions_90j','clics_16mois','impressions_16mois','decision_proposee'];
const rows=[];
for(const filename of fs.readdirSync('content').filter(s=>s.endsWith('.mdx'))) {
  const {data}=matter(fs.readFileSync(path.join('content',filename),'utf8'));
  if(data.published===false) continue;
  const slug=filename.replace(/\.mdx$/,'');
  if(!['bon-plan','bon-plan-beaute','code-promo','box-beaute','calendrier-avent'].includes(data.category)) continue;
  const key=`/article/${slug}`;
  const expired=data.expired===true || (typeof data.endDate==='string'&&data.endDate<date);
  const stats90=gsc90?.get(key) || (complete90?{clicks:0,impressions:0}:null);
  const stats16=gsc16?.get(key);
  const decision=!expired?'Conserver ; disponibilité à vérifier si offre datée':data.evergreen?'Revoir la contradiction permanent/expiré':stats90===null||stats90===undefined?'Attendre export GSC 90 jours':stats90.clicks>0?'Conserver indexée ; bandeau terminé et alternatives':'Proposer noindex,follow et retrait sitemap après revue';
  rows.push([`https://bonsplansmania.fr${key}`,data.date||'',data.updated||'',data.category,expired?'oui':'non',data.endDate||'',data.noindex?'noindex explicite':'règle du site',stats90?.clicks??'',stats90?.impressions??'',stats16?.clicks??'',stats16?.impressions??'',decision]);
}
const output=`reports/seo-2026-12-08/inventaire-offres-${date}.tsv`;
fs.mkdirSync(path.dirname(output),{recursive:true});
fs.writeFileSync(output,[header,...rows].map(row=>row.map(cell=>String(cell).replace(/[\t\r\n]/g,' ')).join('\t')).join('\n')+'\n');
console.log(JSON.stringify({output,articles:rows.length,expired:rows.filter(r=>r[4]==='oui').length,gsc90:Boolean(gsc90),gsc16:Boolean(gsc16),sourceModified:false}));
