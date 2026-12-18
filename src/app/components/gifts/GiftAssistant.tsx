'use client';
import { useEffect, useMemo, useState } from 'react';
import { euro, fresh, initialList, readList, savings, totals, type Gift, type GiftList, type GiftPerson } from '@/lib/gift-engine';
import styles from './gifts.module.css';
import GiftFinder, { type Guide } from './GiftFinder';
import GiftPicker from './GiftPicker';
import { GIFT_METRICS_KEY, trackGift } from '@/lib/gift-metrics';
const KEY = 'bpm-gift-list-v1';
const event = trackGift;
const date = (s: string | null) => s ? new Date(s + 'T12:00:00').toLocaleDateString('fr-FR') : 'Non renseignée';
import {useGiftOffers} from './useGiftOffers';
const none:Gift[]=[];
export default function GiftAssistant({ gifts,pendingOffers=none, defaultOccasion = 'Pour faire plaisir', latest, guides=[], standalone=false, asOf }: {
    gifts: Gift[]; pendingOffers?:Gift[]; defaultOccasion?: string; latest: string | null; guides?: Guide[]; standalone?: boolean; asOf?: number;
}) {
    const [pending, setPending] = useState<{gift:Gift; budget:string}|null>(null);
    const [list, setList] = useState<GiftList>(initialList);
    const [ready, setReady] = useState(false);
    const [storageError, setStorageError] = useState('');
    const [metricsAllowed, setMetricsAllowed] = useState(false);
    const [notice, setNotice] = useState('');
    const [active, setActive] = useState('');
    const [name, setName] = useState('');
    const [personBudget, setPersonBudget] = useState('30');
    const [now, setNow] = useState(() => asOf ?? Date.now());
    useEffect(() => {
        if (!notice) return;
        const timer = setTimeout(()=>setNotice(''),5500);
        return ()=>clearTimeout(timer);
    },[notice]);
    useEffect(() => {
      const frame = requestAnimationFrame(()=>{ try {
        const loaded = readList(localStorage.getItem(KEY));
        setMetricsAllowed(localStorage.getItem(GIFT_METRICS_KEY) === 'yes');
        setList(loaded);
        setActive(loaded.people[0]?.id || '');
    }
    catch {
        setStorageError('La sauvegarde locale est indisponible. Vous pouvez utiliser la liste puis l’exporter.');
    } setNow(Date.now()); setReady(true); });
      const timer = setInterval(() => setNow(Date.now()), 60000);
      return () => {cancelAnimationFrame(frame);clearInterval(timer);};
    }, []);
    useEffect(() => { if (!ready)
        return; try {
        localStorage.setItem(KEY, JSON.stringify(list));
    }
    catch {
        queueMicrotask(()=>setStorageError('Votre navigateur ne peut pas sauvegarder cette liste. Exportez-la avant de quitter la page.'));
    } }, [list, ready]);
    const catalog = useGiftOffers(gifts,pendingOffers,now);
    const summary = totals(list);

    const lookup = useMemo(() => new Map([...catalog,...guides.flatMap(g=>g.rows || []).filter(g=>fresh(g,now))].map(g => [g.id, g])), [catalog,guides,now]);
    const verifiedSaving = list.people.flatMap(p => p.items).filter(i => i.selected && i.bought && i.spent !== null).reduce((n, i) => { const g = lookup.get(i.giftId); return n + (g && savings(g, now) > 0 && g.reference! > (i.spent ?? Infinity) ? g.reference! - (i.spent ?? 0) : 0); }, 0);
    function addPerson() { if (!name.trim() || !Number.isFinite(Number(personBudget)) || Number(personBudget) < 0)
        return; const id = crypto.randomUUID(); setList(l => ({ ...l, people: [...l.people, { id, name: name.trim().slice(0, 80), budget: Number(personBudget), items: [] }] })); setActive(id); setName(''); setNotice('Destinataire ajouté. Vous pouvez lui réserver des idées.'); }
    function updatePerson(id: string, fn: (p: GiftPerson) => GiftPerson) { setList(l => ({ ...l, people: l.people.map(p => p.id === id ? fn(p) : p) })); }
    function save(id:string, newName:string, budget:number) {
        if (!pending) return;
        const g = pending.gift;
        if (!fresh(g)) { setPending(null); setNotice('Le relevé a expiré. Vérifiez la fiche du cadeau.'); return; }
        const current = list.people.find(p=>p.id===id);
        if (current ? current.items.length >= 50 || current.items.some(i=>i.giftId===g.id) : !newName || list.people.length >= 50) return;
        const person = current || { id: crypto.randomUUID(), name:newName, budget, items:[] };
        const item = { giftId:g.id, title:g.title, image:g.image, href:g.href, estimate:g.price, reference:g.reference, checked:g.checked, selected:false, bought:false, spent:null };
        if (current) updatePerson(id,p=>({...p,items:[...p.items,item]}));
        else setList(l=>({...l,people:[...l.people,{...person,items:[item]}]}));
        setActive(person.id);
        setPending(null);
        setNotice('Idée ajoutée pour ' + person.name + '.');
        event('list_add',{product:g.id});
    }
    function exportList() { const payload = { ...list, exportedAt: new Date().toISOString() }; const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })); a.download = 'ma-liste-cadeaux-bonsplansmania.json'; a.click(); URL.revokeObjectURL(a.href); event('list_export'); }
    return <div className={styles.assistant}>
  <GiftFinder gifts={catalog} guides={guides} standalone={standalone} defaultOccasion={defaultOccasion} now={now} people={list.people} ready={ready} onAdd={(gift,budget='')=>{setNotice('');setPending({gift,budget:budget && budget!=='100+' ? budget : String(gift.price ?? 30)});}}/>
  {pending && <GiftPicker gift={pending.gift} active={active} people={list.people} defaultBudget={pending.budget} onSave={save} onClose={()=>setPending(null)}/>}
  <section id="gift-list" tabIndex={-1} className={styles.list} aria-labelledby="gift-list-title"><p className={styles.eyebrow}>Sur cet appareil · sans inscription</p><h2 id="gift-list-title">Ma liste de cadeaux</h2><a className={styles.textLink} href="#gift-finder">↑ Retrouver les idées</a><p>Ajoutez vos proches, réservez des idées, choisissez le cadeau et notez le montant réellement payé. Les prénoms restent dans ce navigateur.</p><div className={styles.stats}>{[['Budget prévu', euro(summary.budget)], ['Cadeaux choisis', euro(summary.planned) + (summary.unknown ? ' + prix à compléter' : '')], ['Dépensé', euro(summary.spent) + (summary.missingSpent ? ' + montants à saisir' : '')], [summary.budget < summary.spent ? 'Dépassement' : 'Reste sur le budget', summary.missingSpent ? 'À préciser' : euro(Math.abs(summary.budget - summary.spent))], ['À acheter', String(summary.remaining)]].map(([label, value]) => <div key={label}><small>{label}</small><strong>{value}</strong></div>)}</div><p className={styles.help}>Écart entre budget et cadeaux choisis : {euro(summary.budget - summary.planned)}{summary.unknown ? ' (incomplet : prix manquants)' : ''}. Économies documentées sur les achats renseignés : {euro(verifiedSaving)}. Calcul limité aux références encore récentes, hors livraison ; ce n’est pas une comparaison de tous les marchands.</p>
   {storageError && <p role="alert">{storageError}</p>}<form className={styles.personForm} onSubmit={e => { e.preventDefault(); addPerson(); }}><label>Prénom ou surnom<input required maxLength={80} placeholder="Ex. Mamie" value={name} onChange={e => setName(e.target.value)}/></label><label>Budget pour cette personne (€)<input required type="number" min="0" max="1000000" step="0.01" value={personBudget} onChange={e => setPersonBudget(e.target.value)}/></label><button className={styles.primary} disabled={!ready || list.people.length >= 50}>Ajouter une personne</button></form>
   {!!list.people.length && <label className={styles.field}>Les prochaines idées seront ajoutées pour<select value={active} onChange={e => setActive(e.target.value)}>{list.people.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>}
   {!list.people.length && <p className={styles.empty}>Votre liste est encore toute légère. Ajoutez une première personne pour commencer.</p>}
   {list.people.map(p => <div className={styles.person} key={p.id}><div className={styles.personHeader}><label>Destinataire<input aria-label={'Nom de ' + p.name} maxLength={80} value={p.name} onChange={e => updatePerson(p.id, x => ({ ...x, name: e.target.value }))}/></label><label>Budget (€)<input aria-label={'Budget de ' + p.name} type="number" min="0" max="1000000" step="0.01" value={p.budget} onChange={e => updatePerson(p.id, x => ({ ...x, budget: Math.max(0, Math.min(1000000, Number(e.target.value) || 0)) }))}/></label><button onClick={() => { if (p.items.length && !window.confirm('Retirer cette personne et ses idées de votre liste ?')) return; setList(l => ({ ...l, people: l.people.filter(x => x.id !== p.id) })); if (active === p.id)
        setActive(list.people.find(x => x.id !== p.id)?.id || ''); }}>Retirer cette personne</button></div><p className={styles.help}>Total payé pour {p.name || 'ce proche'} · {totals({version:1, people:[p]}).missingSpent ? 'Montant à compléter' : euro(totals({version:1, people:[p]}).spent)} sur {euro(p.budget)}</p>{!p.items.length && <p>Pas encore d’idée. Sélectionnez cette personne, puis ajoutez un cadeau parmi les résultats.</p>}{p.items.map(i => { const current = lookup.get(i.giftId); return <div key={i.giftId} className={styles.savedItem}><a href={i.href}>{i.title}</a><p className={styles.help}>{current ? (current.id.startsWith('guide-')?'Repère du guide · ':'Prix relevé · ') + (current.price === null ? 'à consulter' : euro(current.price)) + ' · ' + date(current.checked) : 'Cette offre n’est plus dans la sélection récente : prix et disponibilité à revérifier.'}</p><div className={styles.itemControls}><label><input type="checkbox" checked={i.selected} disabled={i.bought} onChange={e => updatePerson(p.id, x => ({ ...x, items: x.items.map(a => a.giftId === i.giftId ? { ...a, selected: e.target.checked } : a) }))}/> Cadeau choisi</label><label><input type="checkbox" checked={i.bought} onChange={e => updatePerson(p.id, x => ({ ...x, items: x.items.map(a => a.giftId === i.giftId ? { ...a, bought: e.target.checked, selected: e.target.checked || a.selected } : a) }))}/> Acheté</label><label>Estimation (€)<input type="number" min="0" step="0.01" max="1000000" value={i.estimate ?? ''} onChange={e => updatePerson(p.id, x => ({ ...x, items: x.items.map(a => a.giftId === i.giftId ? { ...a, estimate: e.target.value === '' ? null : Math.max(0, Math.min(1000000, Number(e.target.value) || 0)) } : a) }))}/></label><label>Payé, livraison comprise (€)<input type="number" min="0" step="0.01" max="1000000" value={i.spent ?? ''} onChange={e => updatePerson(p.id, x => ({ ...x, items: x.items.map(a => a.giftId === i.giftId ? { ...a, spent: e.target.value === '' ? null : Math.max(0, Math.min(1000000, Number(e.target.value) || 0)) } : a) }))}/></label><button onClick={() => updatePerson(p.id, x => ({ ...x, items: x.items.filter(a => a.giftId !== i.giftId) }))}>Retirer l’idée</button></div></div>; })}</div>)}
   <div className={styles.listActions}><button disabled={!ready} onClick={exportList}>Exporter ma liste</button><button onClick={() => window.print()}>Imprimer</button><label>Restaurer un export<input type="file" accept="application/json,.json" onChange={async (e) => { const f = e.target.files?.[0]; if (!f)
        return; e.target.value = ''; if (f.size > 2000000) {
        setNotice('Fichier trop volumineux.');
        return;
    } const restored = readList(await f.text().catch(()=>'')); if (!restored.people.length) {
        setNotice('Ce fichier ne contient aucune liste compatible.');
        return;
    } const additions = restored.people.filter(p=>!list.people.some(x=>x.id===p.id));
        if (!additions.length) { setNotice('Ces personnes figurent déjà dans votre liste.'); return; }
        if (list.people.length + additions.length > 50) { setNotice('La limite de 50 personnes serait dépassée. Import annulé.'); return; }
        setList(l=>({...l,people:[...l.people,...additions]})); setActive(a=>a||additions[0].id); setNotice('Export ajouté à votre liste.'); }}/></label></div><p className={styles.help}>Les prix enregistrés sont des estimations, pas des prix garantis au moment d’acheter. La liste peut être perdue si vous effacez les données du navigateur : exportez-la pour la conserver. Nous n’envoyons ni les noms ni le contenu de votre liste aux statistiques.</p>
  </section><p className={styles.notice} role="status" aria-live="polite">{notice}{notice && <a href="#gift-list" onClick={()=>setNotice('')}>Ma liste →</a>}</p>
  <footer className={styles.disclosure}><h3>De vraies idées, des prix à vérifier</h3><p>Nous retenons des relevés explicites selon le rythme du marchand : 24 h pour Amazon, 48 h pour certaines grandes enseignes et 3 à 7 jours pour les autres boutiques. Il s’agit de relevés datés. Le stock et les prix peuvent évoluer. Vérifiez le prix livré et les conditions chez le marchand. Dernier relevé présent : {date(latest)}.</p><p>Les goûts et les destinataires sont classés à partir des fiches. Les prix inconnus restent inconnus, les économies ne sont calculées qu’avec une référence documentée. Les offres sans date de vérification identifiable attendent un nouveau contrôle.</p><p>Liens affiliés : Bons Plans Mania peut percevoir une commission sur les achats effectués via les liens marchands, sans surcoût pour vous.</p><details><summary>Statistiques facultatives de la Fabrique</summary><label><input type="checkbox" checked={metricsAllowed} onChange={e=>{const allowed=e.target.checked;setMetricsAllowed(allowed);try{localStorage.setItem(GIFT_METRICS_KEY,allowed?'yes':'no');}catch{setMetricsAllowed(false);}}}/> Autoriser les statistiques facultatives de la Fabrique à Cadeaux</label><p>Seuls les filtres reconnus, collections et clics sont mesurés. Vos phrases de recherche, prénoms, âges précis et listes ne sont pas envoyés. Le refus ne change pas les fonctionnalités. Les préférences de confidentialité du navigateur restent prioritaires.</p></details></footer>
 </div>;
}
