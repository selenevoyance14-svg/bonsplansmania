import Image from "next/image";
import { adoptMiniCheckedAt, adoptMiniPerfumes } from "@/lib/adopt-mini-guide";
import styles from "./AdoptMiniGuide.module.css";

export default function AdoptMiniGuide() {
  return <div className={styles.guide}>
    <aside className={styles.cost} aria-label="Le prix avec livraison">
      <p className={styles.eyebrow}>Le vrai budget pour un seul mini</p>
      <p><strong>5,95 € le flacon de 10 ml</strong>, soit <strong>9,85 € livré en relais</strong> ou <strong>10,85 € à domicile</strong>.</p>
      <p className={styles.small}>Tarifs standard en France métropolitaine : 3,90 € en relais, 4,90 € à domicile. Vérifiés le <time dateTime={adoptMiniCheckedAt}>6 décembre 2026</time> sur la <a href="https://www.adopt.com/fr/livraison-retours">page livraison Adopt</a>, hors avantage particulier. À revérifier au panier.</p>
    </aside>
    <p>Plutôt solaire, poudré, musqué, boisé ou gourmand ? Choisissez les notes qui vous attirent parmi ces cinq 10 ml disponibles au relevé.</p>
    <p className={styles.small}>Repères d’après les notes Adopt, sans test personnel.</p>
    <p className={styles.disclosure}>Lien affilié : Bons Plans Mania peut percevoir une commission sur les achats effectués via ces liens.</p>
    <div className={styles.cards} aria-label="Choisir un mini-parfum Adopt selon ses goûts">
      {adoptMiniPerfumes.map((perfume, index) => <section className={styles.card} key={perfume.id} aria-labelledby={`adopt-mini-${perfume.id}`}>
        <Image src={`/images/articles/adopt-minis/${perfume.image}`} alt={`Flacon Adopt ${perfume.name} ${perfume.glitter ? "pailleté " : ""}10 ml`} width={300} height={300} sizes="(max-width: 700px) 110px, 140px" className={styles.photo} priority={index === 0} />
        <div className={styles.details}>
          <p className={styles.eyebrow}>{perfume.profile}</p>
          <h2 id={`adopt-mini-${perfume.id}`}>{perfume.name}</h2>
          <p className={styles.variant}>10 ml · {perfume.glitter ? "Version pailletée" : "Non pailleté"}</p>
          <p className={styles.notes}><strong>Deux notes à retenir</strong><span>{perfume.notes.join(" · ")}</span></p>
          <p className={styles.price}><strong>5,95 €</strong><span>Prix et disponibilité relevés le <time dateTime={adoptMiniCheckedAt}>6 décembre 2026</time> · hors livraison</span></p>
        </div>
        <a className={`btn btn-primary ${styles.button}`} href={`/go/guide-adopt-mini-${perfume.id}`} target="_blank" rel="nofollow sponsored noopener" data-affiliate-position="adopt_mini_card" data-affiliate-merchant="Adopt" data-affiliate-offer={`${perfume.name} 10 ml`}>Voir {perfume.name} en 10 ml <span aria-hidden="true">↗</span></a>
      </section>)}
    </div>
    <section className={styles.after}>
      <h2>Choisir la senteur avant le grand format</h2>
      <p>Commencez par votre famille préférée : Monoï des îles pour les accords de vacances, Cocon blanc pour le poudré, Musc Blanc pour le musqué. Patchouly ouvre une piste boisée ; Lady Glitter Gold Edition s’adresse aux amateurs de notes gourmandes et de <strong>parfum pailleté</strong>.</p>
      <p>Le format mini limite la quantité achetée, mais les frais de port pèsent sur une commande d’un seul flacon. Adopt annonce la livraison standard offerte dès 35 € en relais et 38 € à domicile. Comparez le total de votre panier sans ajouter des parfums dont vous n’avez pas envie.</p>
      <p>Pour aller plus loin : <a href="/article/adopt-parfums-avis-test-eaux-de-parfum-pas-cher-2026">notre guide des parfums et formats Adopt</a>.</p>
    </section>
    <section className={styles.sources}>
      <h2>Ce qui a été vérifié</h2>
      <p>Prix publics hors livraison, contenance 10 ml, version pailletée ou non et disponibilité sur chaque fiche officielle, le 6 décembre 2026. Aucun code, remise de bienvenue ou ancien pourcentage n’est appliqué. Les stocks et tarifs peuvent évoluer ; vérifiez la variante avant de payer. Photos officielles des flacons 10 ml ; Adopt précise que le visuel Lady Glitter est non contractuel.</p>
      <ul>{adoptMiniPerfumes.map((perfume) => <li key={perfume.id}>{perfume.name} 10 ml — réf. {perfume.sku}</li>)}</ul>
    </section>
  </div>;
}
