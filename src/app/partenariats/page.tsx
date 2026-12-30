import Header from "@/app/components/Header";
import type { Metadata } from "next";
import styles from "./page.module.css";

const introduction =
  "Bons Plans Mania accompagne les marques à travers des contenus authentiques et utiles à ses lecteurs.";

export const metadata: Metadata = {
  title: "Partenariats marques | Bons Plans Mania",
  description: introduction,
  alternates: { canonical: "https://bonsplansmania.fr/partenariats" },
};

export default function Partenariats() {
  return (
    <>
      <Header activePage="/partenariats" />
      <main className={styles.main}>
        <h1>Collaborons ensemble</h1>
        <p className={styles.lead}>{introduction}</p>
        <section id="formats" className={styles.formats}>
          <h2>Nos collaborations</h2>
          <ul>
            <li>Articles sponsorisés.</li>
            <li>Tests produits avec photos originales.</li>
            <li>Publications Instagram.</li>
            <li>Mise en avant temporaire en page d’accueil.</li>
          </ul>
        </section>
        <p>Prestations sur devis, adaptées à votre projet et à votre budget.</p>
        <a
          className={styles.button}
          href="mailto:bonsplansmania@gmail.com?subject=Demande%20de%20devis%20%E2%80%93%20Bons%20Plans%20Mania"
        >
          Demander un devis
        </a>
        <p className={styles.note}>
          Nous signalons clairement chaque collaboration commerciale à nos lecteurs.
        </p>
      </main>
    </>
  );
}
