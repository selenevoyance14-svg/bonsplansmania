"use client";
import {useState} from "react";
type Row={date:string;merchant:string;click_location:string;event:"affiliate_click"|"internal_article_click"|"promo_code_copy";count:number};
const events=["affiliate_click","internal_article_click","promo_code_copy"] as const;
export default function PlacementStats(){
  const [rows,setRows]=useState<Row[]>([]);
  const [days,setDays]=useState(7);
  const [error,setError]=useState("");
  async function load(file?:File){
    setRows([]); setError("");
    if(!file)return;
    try{
      if(file.size>5000000)throw Error();
      const input=JSON.parse(await file.text()).rows;
      if(!Array.isArray(input))throw Error();
      setRows(input.map(({date,merchant,click_location,event,count}:Row)=>{
        if(!events.includes(event)||!Number.isSafeInteger(count)||count<0||
          !/^\d{4}-\d\d-\d\d$/.test(date)||new Date(date).toISOString().slice(0,10)!==date||
          ![merchant,click_location].every(x=>typeof x==="string"&&x.length<=100))throw Error();
        return {date,merchant,click_location,event,count};
      }));
    }catch{setError("Export invalide. Vérifiez les champs et les dates.");}
  }
  const today=new Date().toLocaleDateString("sv-SE",{timeZone:"Europe/Paris"});
  const grouped=new Map<string,{merchant:string;location:string;counts:Map<string,number>}>();
  for(const row of rows){
    if(row.date>today||Date.parse(today)-Date.parse(row.date)>=days*86400000)continue;
    const key=JSON.stringify([row.merchant,row.click_location]);
    const entry=grouped.get(key)??{merchant:row.merchant,location:row.click_location,counts:new Map<string,number>()};
    entry.counts.set(row.event,(entry.counts.get(row.event)??0)+row.count);
    grouped.set(key,entry);
  }
  return <section><h2>Clics par marchand et emplacement</h2>
    <p>Import local d’un export JSON agrégé. Chaque ligne de rows contient date (AAAA-MM-JJ), merchant, click_location, event et count.</p>
    <input aria-label="Importer les clics" type="file" accept=".json" onChange={e=>load(e.target.files?.[0])}/>
    <select aria-label="Période des clics" value={days} onChange={e=>setDays(Number(e.target.value))}><option value={7}>7 derniers jours</option><option value={30}>30 derniers jours</option></select>
    {error&&<p role="alert">{error}</p>}
    {grouped.size?<div style={{overflowX:"auto"}}><table><thead><tr><th>Marchand</th><th>Emplacement</th><th>Clics affiliés</th><th>Articles</th><th>Copies</th></tr></thead>
    <tbody>{Array.from(grouped,([key,g])=><tr key={key}><td>{g.merchant||"Non renseigné"}</td><td>{g.location||"Non renseigné"}</td>{events.map(e=><td key={e}>{g.counts.get(e)??"—"}</td>)}</tr>)}</tbody></table></div>:<p>Données indisponibles</p>}
    <p>Taux de clic indisponible sans impressions comparables. Ventes et commissions par emplacement — Données indisponibles.</p>
  </section>;
}
