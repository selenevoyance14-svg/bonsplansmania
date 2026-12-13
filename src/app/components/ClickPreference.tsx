"use client";
import {useEffect,useState} from "react";
import {CLICK_KEY,measurementAllowed} from "@/lib/gift-metrics";
export default function ClickPreference(){
  const [enabled,setEnabled]=useState(false);
  useEffect(()=>setEnabled(measurementAllowed()),[]);
  return <label><input type="checkbox" checked={enabled} onChange={event=>{
    try{localStorage.setItem(CLICK_KEY,event.target.checked?"yes":"no");}catch{}
    setEnabled(measurementAllowed());
  }}/> Autoriser la mesure des clics et copies de codes sur le site avec Google Analytics</label>;
}
