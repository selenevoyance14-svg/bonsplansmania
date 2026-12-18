const fs=require('node:fs')
const pilot=require('./guide-pilot.json')
module.exports=function render({today,total,active,rows}){
 const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
 const tally=k=>rows.filter(r=>r.status===k).length
 const todo=tally('Avis requis')+tally('Prêt à étudier')
 const cards=rows.map(r=>{
 const idx=pilot.findIndex(p=>r.url.endsWith('/'+p.slug))
 const n=idx<0?0:idx+1
 return {n,html:`<article data-state="${esc(r.status)}" data-n="${n}"><small>${n?'Lot 1 · '+n+' / 10 · ':''}${esc(r.status)} · ${r.status==='Personnalisé'?'Sur mesure':r.model==='selection'?'Sélection':r.model==='guide'?'Guide':'Comparatif'} · ${esc(r.count)} réf.</small><h2><a href="${esc(r.url)}" target="_blank" rel="noopener">${esc(r.title)}</a></h2>${n?'<p>'+esc(pilot[idx].why)+'</p>':''}<details><summary>Points à contrôler</summary>${esc(r.issues)}</details></article>`}
 }).sort((a,b)=>(a.n||100)-(b.n||100))
 fs.writeFileSync('reports/inventaire.html',`<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Bons Plans Mania · Relecture privée</title>
<style>body{background:#faf6ef;color:#302328;max-width:920px;margin:auto;padding:24px 4%;font:16px/1.5 system-ui}h1,h2{font:normal 2.2rem/1.2 Georgia}h2{font-size:1.35rem;margin:8px 0}a,small,summary,b{color:#81253f}small,b{font-weight:650}article{background:white;border:1px solid #ecdfda;border-radius:16px;padding:20px;margin:12px 0;overflow-wrap:anywhere}summary,select{cursor:pointer}nav{display:flex;flex-wrap:wrap;gap:8px;position:sticky;top:0;padding:14px 0;background:#faf6ef}input,select{max-width:100%;padding:12px;font:inherit;border:1px solid #a87c83;border-radius:10px;flex:auto}output{align-self:center}</style>
<b>BONS PLANS MANIA · RELECTURE PRIVÉE</b><h1>Guides, comparatifs et sélections</h1>
<p>Paris · ${today.split('-').reverse().join('/')} · ${total} fichiers examinés · ${active} articles actifs toutes rubriques confondues.</p>
<p><b>${rows.length} articles repérés · ${todo} à examiner</b><br>${tally('Pilote')} modèles en place dont ${rows.filter(r=>r.status==='Pilote'&&r.issues!=='Validation visuelle').length} avec alertes · ${tally('Personnalisé')} présentations personnalisées · ${tally('Guide informatif')} guides informatifs à préserver.</p>
<p>Le premier lot privilégie les achats qui demandent une comparaison et les cadeaux par budget. Classement éditorial sans données de commissions. Les titres ouvrent les articles actuels. Montants, stocks et livraison restent à vérifier. Les nombres précédés de ≈ sont estimés à partir des liens.</p>
<nav><select aria-label="Statut"><option value="">Tout l’inventaire</option><option value="lot">Premier lot proposé</option>${[...new Set(rows.map(r=>r.status))].map(k=>'<option value="'+esc(k)+'">'+esc(k)+' ('+tally(k)+')</option>').join('')}</select><input type="search" aria-label="Rechercher" placeholder="Chercher un titre, une marque…"><output aria-live="polite"></output></nav>
${cards.map(c=>c.html).join('')}
<script>const s=document.querySelector('select'),q=document.querySelector('input');function show(){let n=0;for(let a of document.querySelectorAll('article')){a.hidden=!!(s.value&&(s.value==='lot'?a.dataset.n==='0':a.dataset.state!==s.value))||!a.textContent.toLowerCase().includes(q.value.toLowerCase());if(!a.hidden)n++}document.querySelector('output').value=n+' / ${rows.length}'}s.onchange=q.oninput=show;show()</script></html>`)
}
