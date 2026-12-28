"use client";
import {loadAmazonOffer} from "@/lib/amazon-offer-client";
import {snapshot} from "@/lib/deal-model";
import {useEffect,useRef,useState, type ReactNode} from "react";
import s from "./refonte.module.css";

type Candidate = { asin?: string; due?: number };

export default function TodayRail({children,candidates}:{children:ReactNode[];candidates:Candidate[]}) {
  const [valid,setValid] = useState<Set<string>>(new Set());
  const [now,setNow] = useState(0);
  useEffect(() => {
    let active = true;
    const refresh = () => {
      setNow(Date.now());
      for (const {asin} of candidates) {
        if (!asin) continue;
        loadAmazonOffer(asin).then(live => {
          if (!active) return;
          const available = snapshot(asin,live)?.available === true;
          setValid(previous => {
            if (previous.has(asin) === available) return previous;
            const next = new Set(previous);
            if (available) next.add(asin);
            else next.delete(asin);
            return next;
          });
        });
      }
    };
    refresh();
    const timer = setInterval(refresh,300000);
    return () => {active = false; clearInterval(timer);};
  },[candidates]);
  const cards = children.filter((_,i) => {
    const {asin,due} = candidates[i];
    return (due === undefined || due > now) && (!asin || valid.has(asin));
  }).slice(0,6);
  const count = cards.length;
  const rail=useRef<HTMLDivElement>(null);
  const [index,setIndex]=useState(0);
  const [list,setList]=useState(false);
  useEffect(() => { if (index >= count) setIndex(Math.max(0,count-1)); },[index,count]);
  function go(i:number) {
    const row=rail.current;
    if(!row || i<0 || i>=count)return;
    const card=row.children[i] as HTMLElement;
    row.scrollLeft=card.offsetLeft;
    setIndex(i);
  }
  function toggle(){
    setList(!list);
    requestAnimationFrame(()=>{if(list)go(index);});
  }
  return <div className={list?s.todayList:undefined}>
    {count>1 && <div className={s.todayNav}>
      <button onClick={toggle} aria-controls="today-rail" aria-expanded={list}>{list?"Une carte à la fois":"Voir les "+count+" cartes"}</button>
      {!list && <><button aria-label="Offre précédente" disabled={!index} onClick={()=>go(index-1)}>←</button>
      <span aria-live="polite" aria-atomic="true">{index+1} / {count}</span>
      <button aria-label="Offre suivante" disabled={index===count-1} onClick={()=>go(index+1)}>→</button></>}
    </div>}
    <div id="today-rail" className={s.todayGrid} ref={rail}
      onScroll={e=>{
        const row=e.currentTarget;
        if(list||row.scrollWidth<=row.clientWidth)return;
        const step=(row.children[1] as HTMLElement)?.offsetLeft;
        if(step)setIndex(Math.min(count-1,Math.max(0,Math.round(row.scrollLeft/step))));
      }}
      onKeyDown={e=>{
        if(list||e.currentTarget.scrollWidth<=e.currentTarget.clientWidth)return;
        if(e.key==="ArrowLeft"||e.key==="ArrowRight"){
          e.preventDefault();
          const row=e.currentTarget;
          const active=Array.from(row.children).findIndex(card=>card.contains(e.target as Node));
          const next=(active<0?index:active)+(e.key==="ArrowLeft"?-1:1);
          go(next);
          row.children[next]?.querySelector<HTMLAnchorElement>("h2 a")?.focus({preventScroll:true});
        }
      }}>{cards}</div>
    {!list && count>1 && <div className={s.todayDots}>{Array.from({length:count},(_,i)=>
      <button key={i} aria-current={index===i} aria-label={`Afficher l’offre ${i+1} sur ${count}`} onClick={()=>go(i)}/>)}</div>}
  </div>
}
