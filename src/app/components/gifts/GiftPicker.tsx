'use client';
import { useEffect, useRef, useState } from 'react';
import { Check, X } from 'lucide-react';
import { euro, type Gift, type GiftPerson } from '@/lib/gift-engine';
import { productName } from '@/lib/gift-details';
import styles from './gifts.module.css';

export default function GiftPicker({ gift, active, people, defaultBudget, onSave, onClose }: {
  gift: Gift; active: string; people: GiftPerson[]; defaultBudget: string;
  onSave: (id: string, name: string, budget: number) => void; onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [id, setId] = useState(active);
  const [name, setName] = useState('');
  const [budget, setBudget] = useState(defaultBudget);
  const person = people.find(p=>p.id === id);
  const duplicate = person?.items.some(i=>i.giftId === gift.id);
  const full = person ? person.items.length >= 50 : people.length >= 50;
  const max = person ? person.budget : budget === '' ? null : Number(budget);
  useEffect(()=>{
    const d = dialog.current!;
    d.showModal();
    return ()=>d.close();
  }, []);
  return <dialog className={styles.picker} ref={dialog} aria-labelledby="gift-save-title" onCancel={onClose}>
    <form onSubmit={e=>{ e.preventDefault(); if (!duplicate && !full && (person || name.trim())) onSave(id,name.trim(),Number(budget)); }}>
      <button type="button" className={styles.close} aria-label="Fermer" onClick={onClose}><X size={20}/></button>
      <p className={styles.eyebrow}>Ma liste de cadeaux</p>
      <h2 id="gift-save-title">Pour qui est ce cadeau ?</h2>
      <p>{productName(gift.title)} · {gift.price===null?'Prix à consulter':euro(gift.price)}</p>
      {!!people.length && <label className={styles.field}>Destinataire
        <select value={id} onChange={e=>setId(e.target.value)}>
          {people.map(p=><option key={p.id} value={p.id}>{p.name} · {euro(p.budget)}</option>)}
          <option value="">+ Nouvelle personne</option>
        </select>
      </label>}
      {!person && <><label className={styles.field}>Prénom ou surnom<input required maxLength={80} value={name} onChange={e=>setName(e.target.value)} placeholder="Ex. Camille"/></label>
        <label className={styles.field}>Budget pour cette personne (€)<input required type="number" step="0.01" min="0" max="1000000" value={budget} onChange={e=>setBudget(e.target.value)}/></label></>}
      {duplicate ? <p role="status">Cette idée est déjà dans sa liste.</p> : full ? <p role="alert">La limite de 50 est atteinte. Retirez un élément avant de continuer.</p> :
        <p className={styles.help}>{max!==null && gift.price!==null && gift.price>max ? 'Cette idée dépasse le budget de cette personne. ' : ''}L’idée sera enregistrée sur cet appareil. Cochez « Cadeau choisi » dans votre liste pour la compter dans le budget.</p>}
      <button type="submit" className={styles.primary} disabled={duplicate || full || (!person && !name.trim())}><Check size={18}/> Enregistrer l’idée</button>
    </form>
  </dialog>;
}
