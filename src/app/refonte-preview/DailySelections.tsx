"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { dailyPicks } from "@/lib/home-selections";
import type { Article } from "@/lib/articles";
import styles from "./refonte.module.css";

type Card = Pick<Article["meta"], "slug" | "date" | "endDate" | "title" | "image">;

export default function DailySelections({pool, initialTime}: {pool: Card[]; initialTime: number}) {
  const [time, setTime] = useState(initialTime);
  useEffect(() => {
    const refresh = () => setTime(Date.now());
    refresh();
    const timer = window.setInterval(refresh, 60000);
    return () => window.clearInterval(timer);
  }, []);
  const {cards, intro} = dailyPicks(pool, new Date(time));
  if (!cards.length) return null;
    return <section className={styles.conversionSection} aria-labelledby="picks-title">
      <div className={styles.conversionHeading}>
        <div>
          <h2 id="picks-title">Les sélections de Nathalie</h2>
          <p>{intro}</p>
        </div>
      </div>
      <div className={styles.pickGrid}>
        {cards.map((meta) => <Link key={meta.slug} href={`/article/${meta.slug}`} data-affiliate-position="home_selection" className={styles.pickCard}>
          <Image src={meta.image} alt="" width={360} height={260} loading="lazy" />
          <div><h3>{meta.title}</h3><span>Lire la sélection <span aria-hidden="true">→</span></span></div>
        </Link>)}
      </div>
    </section>;
}
