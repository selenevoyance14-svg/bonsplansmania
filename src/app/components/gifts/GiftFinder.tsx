'use client';
import { giftShortcut } from '@/lib/gift-shortcuts';
import Image from 'next/image';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Baby, Blocks, BookOpen, Check, ChevronRight, CircleUserRound, Coffee, Flower2, Gamepad2, Gift as Present, Heart, LayoutGrid, ListChecks, Search, Sparkles, Users } from 'lucide-react';
import { giftReason, emptyProfile, euro, INTERESTS, OCCASIONS, RECIPIENTS, recommend, savings, type Gift, type GiftPerson, type GiftProfile } from '@/lib/gift-engine';
import { ageLabel, giftLabel, productName } from '@/lib/gift-details';
import { normalizedTerm } from '@/lib/gift-relevance';
import { counted, diverseGifts } from '@/lib/gift-diversity';
import { searchGifts, shoppingCollections, similarCollections } from '@/lib/gift-shopping';
import { searchFacets, trackGift } from '@/lib/gift-metrics';
import { offerHasEnded, parisDay } from '@/lib/deal-archive';
import GiftDiscovery from './GiftDiscovery';
import styles from './gifts.module.css';

export type Guide = {rows?:Gift[]; title:string; image:string; href:string; date:string; ends?:string};
type Props = {
  gifts:Gift[]; guides:Guide[]; now:number; defaultOccasion:string;
  standalone:boolean; people:GiftPerson[]; ready:boolean; onAdd:(g:Gift,budget?:string)=>void;
};
const whoIcons = [Flower2,CircleUserRound,Baby,Blocks,Gamepad2,Heart,Coffee,Users,Heart,Sparkles,Coffee,Present];
const steps = ['La personne','Ses envies','Le budget','Vos idées'];
const titles = ['Pour qui cherchez-vous un cadeau ?', 'Qu’est-ce qui lui plaît ?', 'Pour quelle occasion et quel budget ?', 'Vos idées cadeaux'];
const toggle = (a:string[],v:string)=>a.includes(v)?a.filter(x=>x!==v):[...a,v];
const child = ['Bébé','Enfant','Adolescent'];
const date = (d:string)=>new Date(d+'T12:00:00').toLocaleDateString('fr-FR',{day:'numeric', month:'long',year:'numeric'});
const clean = (p:GiftProfile)=>({...p, audience:'', allowChildToys:false,allowPractical:false});
const limitFor = (cap:number)=>((cap*100-1)/100).toFixed(2);

export default function GiftFinder({gifts,guides,now,defaultOccasion,standalone,people,ready,onAdd}:Props) {
  const initial = {...emptyProfile,ageMonths:'',occasion:defaultOccasion};
  const Heading = standalone?'h1':'h2';
  const [profile,setProfile] = useState<GiftProfile>(initial);
  const [step,setStep] = useState(0);
  const [view,setView] = useState<'finder'|'browse'>('finder');
  const [text,setText] = useState('');
  const [query,setQuery] = useState('');
  const [brandFilter,setBrandFilter] = useState('');
  const [limit,setLimit] = useState(12);
  const [surprise,setSurprise] = useState<string[]>([]);
  const [allReads,setAllReads] = useState(false);
  const [focus,setFocus] = useState(0);
  const area=useRef<HTMLDivElement>(null);
  const input=useRef<HTMLInputElement>(null);
  const count=people.reduce((sum,p)=>sum+p.items.length,0);
  const live=useMemo(()=>recommend(gifts,emptyProfile,now),[gifts,now]);
  const photos=useMemo(()=>diverseGifts(live,3),[live]);
  const today=parisDay(new Date(now));
  const reads=useMemo(()=>guides.filter(g=>!offerHasEnded(g.ends,new Date(now)) && g.date<=today && Date.parse(today)-Date.parse(g.date)<=30*86400000 &&
    (!/noel|secret-santa/.test(g.href)||/-(11-\d\d|12-(0\d|1\d|2[0-5]))$/.test(today))),[guides,now,today]);
  const ideas=useMemo(()=>recommend(reads.flatMap(g=>g.rows ?? []),emptyProfile,now),[reads,now]);
  const brands=useMemo(()=>[...new Set([...live,...ideas].map(g=>g.brand))].filter(b=>b!=='Autres marques').sort((a,b)=>a.localeCompare(b,'fr')),[live,ideas]);
  const all=useMemo(()=>[...gifts,...ideas],[gifts,ideas]);
  const search=useMemo(()=>query?searchGifts(all,query,now):null,[all,query,now]);
  const found=useMemo(()=>search?.results.filter(g=>g.href!==g.go) ?? gifts,[search,gifts]);
  const nearby=useMemo(()=>query && search && !search.results.length ? similarCollections(shoppingCollections(gifts,now),query,gifts,now) : [],[query,search,gifts,now]);
  const matches=useMemo(()=>{
    const ordered=recommend(found,profile,now);
    if (!surprise.length) {
      if(profile.sort!=='pertinence') return ordered;
      const favorites=ordered.filter(g=>g.choice==='favorite');
      return [...diverseGifts(favorites),...diverseGifts(ordered.filter(g=>g.choice!=='favorite'))];
    }
    return surprise.flatMap(id=>ordered.filter(g=>g.id===id));
  },[found,profile,now,surprise]);
  const guideMatches=useMemo(()=>recommend(search?.results.filter(g=>g.href===g.go) ?? ideas,profile,now),[search,ideas,profile,now]);
  const noBudgetQuery=query.replace(/(?:à\s+)?(?:moins de|maximum|max|budget|sous|jusqu[’']à|pour)?\s*\d+(?:[.,]\d{1,2})?\s*(?:€|euros?\b|e\b)/giu,' ').trim();
  const guidesWithoutPrice=useMemo(()=>{
    if (!profile.budget || guideMatches.length) return [];
    const candidates=noBudgetQuery?searchGifts(ideas,noBudgetQuery,now).results:ideas;
    return recommend(candidates,{...profile,budget:''},now).filter(g=>g.price===null);
  },[guideMatches,profile,ideas,noBudgetQuery,now]);
  const [allIdeas,setAllIdeas]=useState(false);
  const invalidAge = !!profile.age && (!Number.isInteger(Number(profile.age)) || Number(profile.age)<0 || Number(profile.age)>120);
  const invalidMonths=!!profile.ageMonths && (!Number.isInteger(Number(profile.ageMonths)) || Number(profile.ageMonths)<0 || Number(profile.ageMonths)>35);
  const invalidBudget = !!profile.budget && profile.budget!=='100+' && (!/^\d+(?:\.\d{1,2})?$/.test(profile.budget) || Number(profile.budget)<=0 || Number(profile.budget)>1000000);
  const error = invalidMonths?'Indiquez un âge compris entre 0 et 35 mois.':invalidAge?'Indiquez un âge en années entières entre 0 et 120 ans.':invalidBudget?'Indiquez un budget positif, avec deux décimales au maximum.':'';
  const hasAge = profile.age!=='' || child.includes(profile.recipient);
  const readingOrder=reads.slice().sort((a,b)=>{
    const keywords=normalizedTerm([query,profile.recipient,...profile.interests,...profile.brands].join(' ')).split(' ').filter(w=>w.length>2);
    const score=(g:Guide)=>normalizedTerm([g.title,g.href].join(' ')).split(' ').filter(w=>keywords.includes(w)).length;
    return score(b)-score(a);
  });
  const facets = [profile.recipient, profile.ageMonths ? profile.ageMonths+' mois' : profile.age ? profile.age+(profile.age==='1'?' an':' ans'):'', ...profile.interests,...profile.brands,
    profile.budget==='100+'?'Plus de 100 €':profile.budget?'Maximum '+euro(Number(profile.budget)):'Budget libre', profile.occasion===emptyProfile.occasion?'':profile.occasion].filter(Boolean);

  function jump(next:number) {
    setAllIdeas(false);setStep(next); setView('finder'); setFocus(n=>n+1); setLimit(12);
  }
  function browse(){setView('browse');setFocus(n=>n+1);}
  function edit(changes:Partial<GiftProfile>) {
    setQuery(''); setSurprise([]); setLimit(12); setText('');
    setProfile(p=>({...clean(p), ...changes}));
  }
  function reset(){
    edit(initial); setBrandFilter(''); jump(0);
    const url=new URL(window.location.href);
    ['age','pour','moins','univers','theme','public','marque','max'].forEach(k=>url.searchParams.delete(k));
    if (url.protocol==='http:' || url.protocol==='https:') history.replaceState(history.state,'',url);
  }
  function lookFor(value:string){
    const q=value.trim();
    if (!q) {input.current?.focus();return;}
    const r=searchGifts(all,q,now);
    setBrandFilter('');setText(q);setQuery(q);setProfile({...r.profile,occasion:r.profile.occasion===emptyProfile.occasion?defaultOccasion:r.profile.occasion}); setSurprise([]);jump(3);
    const details=searchFacets(r.profile,r.results.length,r.criteria.some(c=>c.startsWith('Mot')));
    trackGift('search',details);
    if (!r.results.length) trackGift('search_empty',details);
  }
  function shuffle(){
    const pool=recommend(found,profile,now).filter(g=>g.price!==null);
    for(let i=pool.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]];}
    setSurprise(diverseGifts(pool,6).map(g=>g.id));jump(3);
  }
  useEffect(()=>{
    // Use the same public parameters as the homepage, without storing a name or search.
    const params=new URLSearchParams(location.search);
    const recipient=RECIPIENTS.find(r=>r===params.get('pour')) || '';
    const age=params.get('age') || '';
    const filters=new URLSearchParams(params); filters.delete('univers');
    const shortcut=giftShortcut(filters);
    const interest=INTERESTS.find(i=>i===params.get('univers'));
    const years=/^(?:[0-9]|1[0-7])$/.test(age)?age:'';
    if (!recipient && !years && !shortcut && !interest) return;
    const frame=requestAnimationFrame(()=>{
      setProfile(p=>({...p,...shortcut,recipient,age:recipient==='Bébé'?'':years,ageMonths:recipient==='Bébé'&&years?String(Number(years)*12):'',interests:interest?[interest]:shortcut?.interests ?? []}));
      setStep(3);setFocus(n=>n+1);
    });
    return ()=>cancelAnimationFrame(frame);
  },[]);
  useEffect(()=>{
    if (!focus) return;
    const box=area.current;
    box?.focus({preventScroll:true});box?.scrollIntoView({block:'start'});
  },[focus]);
  const moreWithoutTaste = !matches.length && !guideMatches.length && (profile.interests.length || profile.brands.length || query) ?
    recommend(all,{...clean(profile),brands:[],interests:[]},now).length : 0;
  const filteredBrands = brands.filter(b=>normalizedTerm(b).includes(normalizedTerm(brandFilter)));

  return <>
    <div className={styles.mast}>
      <div className={styles.heroCopy}>
        <p className={styles.eyebrow}><Present size={17} aria-hidden/> Bons Plans Mania</p>
        <Heading>La Fabrique <em>à Cadeaux</em></Heading>
        <p>Partez de ses goûts, d’une marque ou de votre budget.</p>
        <form role="search" className={styles.lookup} onSubmit={e=>{e.preventDefault();lookFor(text);}}>
          <Search size={20} aria-hidden/>
          <input ref={input} id="gift-natural-search" type="search" aria-label="Nouvelle recherche de cadeaux" maxLength={200} required pattern=".*\S.*" placeholder="Ex. beauté à moins de 20 €" value={text} onChange={e=>setText(e.target.value)}/>
          <button type="submit" className={styles.primary} aria-label="Trouver des idées"><span>Rechercher</span><ArrowRight size={19}/></button>
        </form>
        <div className={styles.caps} aria-label="Idées par prix hors livraison">
          <span>Moins de</span>{[10,20,30,50].map(n=><button key={n} aria-label={'Moins de '+n+' €'} aria-pressed={profile.budget===limitFor(n)} onClick={()=>{edit({budget:limitFor(n)});jump(3);}}>{n} €</button>)}
        </div>
      </div>
      <div className={styles.photos}>
        {photos.map(g=><a key={g.id} href={g.href} aria-label={productName(g.title)}>
          <Image src={g.image} alt="" width={210} height={180} sizes="(max-width:760px) 25vw, 170px"/><span>{g.brand}</span>
        </a>)}
      </div>
    </div>
    <div ref={area} tabIndex={-1} id="gift-finder" className={styles.finder}>
      <nav className={styles.modes} aria-label="La Fabrique à Cadeaux">
        <button aria-pressed={view==='finder'} onClick={()=>jump(step)}><Sparkles size={18}/><span>Mes idées</span></button>
        <button aria-pressed={view==='browse'} onClick={browse}><LayoutGrid size={18}/>Collections</button>
        <a href="#gift-list"><ListChecks size={19}/>Ma liste <b>{count}</b></a>
      </nav>
      {view==='browse' ? <GiftDiscovery gifts={live} now={now} onAdd={g=>onAdd(g)} onExplore={f=>{
        edit({...(f.brand?{brands:[f.brand]}:{}), ...(f.interest?{interests:[f.interest]}:{}), ...(f.age?{age:f.age,ageMonths:''}:{}), ...(f.recipient?{recipient:f.recipient,ageMonths:'',age:''}:{}), ...(f.occasion?{occasion:f.occasion}:{}), ...(f.budget?{budget:f.budget}:{})});jump(3);
      }}/> :
      <section className={styles.workspace} aria-label="Assistant cadeaux">
        <nav className={styles.steps} aria-label="Étapes du choix">{steps.map((s,i)=><button key={s} aria-current={step===i?'step':undefined} onClick={()=>jump(i)}><b>{i+1}</b>{s}</button>)}</nav>
        <div className={styles.panel}>
          <div className={styles.lineTitle}><h3>{query && step===3?'Résultats pour « '+query+' »':titles[step]}</h3>
            {(step!==0||profile.recipient||profile.age||profile.interests.length>0||profile.brands.length>0||profile.budget) && <button className={styles.linkButton} onClick={reset}>Tout réinitialiser</button>}</div>
          {query && step<3 && <p className={styles.help}>Modifier un critère remplace la recherche « {query} » par les filtres choisis.</p>}
          {step===0 && <>
            <div className={styles.people}>{RECIPIENTS.map((r,i)=>{
              const Icon=whoIcons[i]||Present;
              return <button key={r} aria-pressed={profile.recipient===r} onClick={()=>edit({recipient:profile.recipient===r?'':r,age:'',ageMonths:''})}>
                <Icon size={21} aria-hidden/>{i===11?'Tout le monde':r}{profile.recipient===r && <Check size={16}/>}</button>;
            })}</div>
            <div className={styles.whoExtra}>{(profile.recipient==='Bébé'||!!profile.ageMonths)?<label>Âge en mois <span>(facultatif)</span><input type="number" min="0" max="35" step="1" value={profile.ageMonths||''} onChange={e=>edit({ageMonths:e.target.value,age:''})} placeholder="Ex. 6"/></label>:<label>Âge en années <span>(facultatif)</span><input type="number" min="0" max="120" step="1" value={profile.age} onChange={e=>edit({age:e.target.value})} placeholder="Ex. 8"/></label>}
            <p className={styles.help}>{hasAge?'Nous tenons compte de l’âge minimum indiqué pour chaque jouet. Pour un bébé sans âge précisé, seules les idées dès la naissance sont retenues.':'Tous les critères sont facultatifs.'}</p></div>
          </>}
          {step===1 && <>
            <div className={styles.chips}>{INTERESTS.map(i=><button key={i} aria-pressed={profile.interests.includes(i)} onClick={()=>edit({interests:toggle(profile.interests,i)})}>{i}</button>)}</div>
            <label className={styles.field}>Rechercher une marque<input type="search" placeholder="Toutes les marques" value={brandFilter} onChange={e=>setBrandFilter(e.target.value)}/></label>
            <div className={styles.chips}>{filteredBrands.map(b=><button key={b} aria-pressed={profile.brands.includes(b)} onClick={()=>{edit({brands:toggle(profile.brands,b)});trackGift('brand_filter',{brand:b});}}>{b}</button>)}</div>
            {!filteredBrands.length && <p role="status">Aucune marque de ce nom dans le catalogue récent.</p>}
            {profile.brands.length>0 && <button className={styles.linkButton} onClick={()=>{edit({brands:[]});setBrandFilter('');}}>Effacer les marques · {profile.brands.join(', ')}</button>}
            <p className={styles.help}>Plusieurs choix possibles. Une idée peut correspondre à un seul des goûts choisis. Les marques et le budget s’appliquent en plus.</p>
          </>}
          {step===2 && <>
            <label className={styles.field}>L’occasion<select value={profile.occasion} onChange={e=>edit({occasion:e.target.value})}>{OCCASIONS.map(o=><option key={o}>{o}</option>)}</select></label>
            <div className={styles.chips}>{[5,10,15,20,30,50,100,150].map(n=><button key={n} aria-pressed={profile.budget===String(n)} onClick={()=>edit({budget:String(n)})}>Jusqu’à {n} €</button>)}
              <button aria-pressed={profile.budget==='100+'} onClick={()=>edit({budget:'100+'})}>Plus de 100 €</button><button aria-pressed={!profile.budget} onClick={()=>edit({budget:''})}>Budget libre</button>
            </div>
            <label className={styles.field}>Votre budget maximum, hors livraison<input type="number" min="0.01" max="1000000" step="0.01" placeholder="Libre" value={profile.budget==='100+'?'':profile.budget} onChange={e=>edit({budget:e.target.value})}/></label>
            <p className={styles.help}>Le plafond s’applique à chaque cadeau. Les prix inconnus ou soumis à un code à confirmer sont exclus. L’occasion sert à classer vos idées.</p>
          </>}
          {error && <p role="alert">{error}</p>}
          {step!==3 && !error && <p role="status" className={styles.liveCount}>{counted(matches.length,'fiche produit','fiches produits')} · {counted(guideMatches.length,'idée dans les guides','idées dans les guides')}</p>}
          {step===3 && <>
            <div className={styles.filterSummary}>{(search?.criteria.length?search.criteria:facets).map((s,i)=><span key={s+i}>{s}</span>)}</div>
            <div className={styles.resultToolbar}><p role="status"><strong>{counted(matches.length,'fiche produit','fiches produits')}</strong>{!surprise.length && guideMatches.length>0 && <> · <a href="#guide-results">{counted(guideMatches.length,'idée issue des guides','idées issues des guides')}</a></>} · hors livraison</p>
              <label>Trier <select aria-label="Trier les cadeaux" value={profile.sort} onChange={e=>{setProfile({...profile,sort:e.target.value});setLimit(12);setSurprise([]);}}>
                <option value="pertinence">Pertinence</option><option value="prix">Prix croissant</option><option value="remise">Économies documentées</option><option value="nouveautes">Nouveautés</option>
              </select></label>
              <button className={styles.linkButton} onClick={()=>jump(1)}>Modifier les filtres</button>
              {surprise.length>0 && <button className={styles.linkButton} onClick={()=>setSurprise([])}>Revoir toutes les idées</button>}
            </div>
            {!matches.length && guideMatches.length ? null : !matches.length ? <div className={styles.empty}>
              <h4>Pas de correspondance assez fiable pour le moment.</h4>
              <p>{hasAge?'Nous gardons les critères d’âge et le budget sélectionnés.':'Essayez un autre mot ou ajustez vos critères.'}</p>
              {!!moreWithoutTaste && <button onClick={()=>{edit({brands:[],interests:[]});jump(3);}}>Garder la personne et le budget · {counted(moreWithoutTaste,'idée')}</button>}
              {guidesWithoutPrice.length>0 && <button onClick={()=>{
                if (noBudgetQuery) lookFor(noBudgetQuery);
                else {edit({budget:''});jump(3);}
              }}>Passer en budget libre · {counted(guidesWithoutPrice.length,'idée sans prix','idées sans prix')}</button>}
              <button onClick={()=>jump(2)}>Revoir le budget</button>
              {nearby.length>0 && <p className={styles.help}>Autres pistes pour le même âge et le même budget · {nearby.map(c=>c.title).join(' · ')}</p>}
            </div> : <>
              <div className={styles.cards}>{matches.slice(0,limit).map(g=><article key={g.id} className={styles.card}>
                <a href={g.href} aria-label={productName(g.title)} onClick={()=>trackGift('article',{product:g.id})}><div className={styles.productImage}><Image src={g.image} width={320} height={260} alt={g.alt}/></div></a>
                <div className={styles.cardBody}>
                  <p className={styles.brand}>{g.choice==='favorite'?'★ Coup de cœur · ':null}{giftLabel(g)}</p>
                  <h4><a href={g.href}>{productName(g.title)}</a></h4>
                  <p className={styles.help}>{giftReason(g,profile)}</p>
                  {g.minAge!==null && <p className={styles.help}>{ageLabel(g.minAge)}</p>}
                  <div className={styles.price}>{g.price===null?'Prix à confirmer':euro(g.price)}
                    {g.reference!==null && savings(g,now)>0 && <><del>{euro(g.reference)}</del><small>{g.referenceKind} · −{Math.round(savings(g,now)/g.reference*100)} %</small></>}
                  </div>
                  <p className={styles.checked}>{g.price===null?'Conditions à vérifier': 'Prix relevé le '+date(g.checked!)} · stock à confirmer</p>
                  <a className={styles.offer} href={g.price===null?g.href:g.go} rel={g.price===null?undefined:'nofollow sponsored noopener'} target={g.price===null?undefined:'_blank'} onClick={()=>trackGift(g.price===null?'article':'merchant',{product:g.id})}>{g.price===null?'Vérifier sur la fiche →':g.merchant==='Marchand dans l’article'?'Voir l’offre ↗':'Voir chez '+g.merchant+' ↗'}</a>
                  <button disabled={!ready} className={styles.saveButton} onClick={()=>onAdd(g,profile.budget)}>{people.some(p=>p.items.some(i=>i.giftId===g.id))?'✓ Enregistré · autre proche':'+ Ajouter à ma liste'}</button>
                  {g.price!==null && <a className={styles.articleLink} href={g.href}>Lire les détails et conditions</a>}
                </div>
              </article>)}</div>
              {matches.length>limit && <button className={styles.more} onClick={()=>setLimit(n=>n+12)}>Afficher {counted(Math.min(12,matches.length-limit),'autre idée','autres idées')}</button>}
            </>}
            {guideMatches.length>0 && !surprise.length && <section id="guide-results" className={styles.guideIdeas} aria-label="Idées des guides">
              <h4>{counted(guideMatches.length,'idée repérée','idées repérées')} dans les guides</h4>
              <p>Montants indicatifs relevés dans nos articles, hors livraison. Les prix et les disponibilités restent à vérifier.</p>
              {guideMatches.slice(0,allIdeas?guideMatches.length:6).map(g=><div key={g.id}>
                <div><a href={g.href}>{g.title} <ArrowRight size={15}/></a>
                  <small>{g.minAge!==null?ageLabel(g.minAge)+' · ':''}{g.merchant} · Guide du {date(g.published)}</small>
                </div>
                <strong>{g.price===null?'Prix à consulter':euro(g.price)}</strong>
                <button className={styles.saveButton} disabled={!ready} onClick={()=>onAdd(g,profile.budget)}>{people.some(p=>p.items.some(i=>i.giftId===g.id))?'✓ Enregistré · autre proche':'+ Ajouter à ma liste'}</button>
              </div>)}
              {guideMatches.length>6 && <button className={styles.more} onClick={()=>setAllIdeas(!allIdeas)}>{allIdeas?'Réduire les idées des guides':'Voir les '+guideMatches.length+' idées des guides'}</button>}
            </section>}
          </>}
          <div className={styles.navigation}>
            {step>0 && <button onClick={()=>jump(step-1)}>← Retour</button>}
            {step===0 && <button onClick={()=>jump(3)}>Voir les idées</button>}
            {step<3 && <button className={styles.primary} disabled={!!error} onClick={()=>jump(step+1)}>{step===2?'Découvrir mes idées':'Continuer'} <ArrowRight size={17}/></button>}
            {step===3 && matches.some(g=>g.price!==null) && <button className={styles.primary} onClick={shuffle}>Me surprendre <Sparkles size={16}/></button>}
          </div>
        </div>
      </section>}
    </div>
    {!!reads.length && <section className={styles.guides} aria-label="Sélections éditoriales">
      <p className={styles.eyebrow}><BookOpen size={16}/> À lire</p><h2>Les sélections de Nathalie</h2>
      <p>Des idées à comparer, indépendantes de vos filtres. Vérifiez le prix et l’âge conseillé dans chaque article.</p>
      <div>{readingOrder.slice(0,allReads?12:4).map(g=><a key={g.href} href={g.href}>{g.image?<Image src={g.image} alt="" width={106} height={106}/>:<span><BookOpen size={23}/></span>}<strong>{g.title}</strong><ChevronRight size={19}/></a>)}</div>
      {reads.length>4 && <button className={styles.more} onClick={()=>setAllReads(!allReads)}>{allReads?'Réduire les sélections':'Voir les '+reads.length+' sélections'}</button>}
    </section>}
  </>;
}
