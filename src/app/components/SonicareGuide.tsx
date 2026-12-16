import Image from "next/image";
import styles from "./SonicareGuide.module.css";

const models = [
  { series: "3100", ref: "HX3671/14", color: "noire", title: "3100 pour faire simple", pack: "1 brossette C1 ProResults et un chargeur ; pas d’étui annoncé dans ce coffret.", modes: "Clean", intensity: 1, heads: "1 C1 ProResults", refill: "C1 : 19,99 € les 4, soit environ 5 € par brossette", refillRef: "HX6014/87, blanc", refillAlias: "guide-sonicare-recharges-c1", image: "3100-hx3671-14.jpg", alias: "guide-sonicare-3100-amazon", advice: "Le choix simple", detail: "Le minuteur de deux minutes et l’alerte de pression sont déjà présents. Easy-Start augmente progressivement la puissance pendant les premières utilisations : ce n’est pas un sélecteur d’intensité." },
  { series: "5300", ref: "HX7101/01", color: "noire", title: "5300 pour régler l’intensité au quotidien", pack: "1 brossette W2 Optimal White et un chargeur ; ce pack /01 n’annonce pas d’étui.", modes: "Clean", intensity: 2, heads: "1 W2 Optimal White", refill: "W2 : 14,01 € les 2, soit environ 7 € par brossette", refillRef: "HX6062/87, blanc", refillAlias: "guide-sonicare-recharges-w2", image: "5300-hx7101-01.jpg", alias: "guide-sonicare-5300-amazon", advice: "Le réglage utile", detail: "Son intérêt est le réglage de l’intensité, sans multiplier les programmes. Attention au suffixe : les accessoires d’une HX7101/03 ou /04 ne doivent pas être attribués à cette HX7101/01." },
  { series: "6100", ref: "HX7403/01", color: "bleu marine", title: "6100 pour un mode doux dédié", pack: "3 brossettes S2 Sensitive, un chargeur et un étui de voyage ; adaptateur secteur non fourni.", modes: "Clean et Sensitive", intensity: 3, heads: "3 S2 Sensitive", refill: "S2 : 25,99 € les 4, soit environ 6,50 € par brossette", refillRef: "HX6054/88, noir", refillAlias: "guide-sonicare-recharges-s2", image: "6100-hx7403-01.jpg", alias: "guide-sonicare-6100-amazon", advice: "Le coffret le plus fourni", detail: "Le mode Sensitive et les trois brossettes incluses font ici la différence. L’étui est pratique en déplacement ; vérifiez que la variante sélectionnée indique bien trois têtes de brosse." },
];

function TrackedLink({ alias, children }: { alias: string; children: React.ReactNode }) {
  return <a className={`btn btn-primary ${styles.button}`} href={`/go/${alias}`} target="_blank" rel="nofollow sponsored noopener" data-affiliate-position="sonicare_model" data-affiliate-merchant="Amazon">{children}<span aria-hidden="true"> ↗</span></a>;
}

export default function SonicareGuide() {
  return <div className={styles.guide}>
    <p className={styles.intro}>Vous hésitez entre la 5300 et la 6100 ? Pour baisser la puissance du brossage, la <strong>5300</strong> suffit. La <strong>6100</strong> ajoute un programme Sensitive, un étui et deux brossettes supplémentaires. Si vous préférez garder le même réglage tous les jours, commencez par regarder la <strong>3100</strong>.</p>
    <h2>Comparatif Philips Sonicare 3100, 5300 et 6100</h2>
    <p>Un mode change le programme de brossage. L’intensité règle sa puissance. Cliquez sur un modèle pour voir le prix du coffret sur Amazon.</p>
    <table className={styles.matrix}>
      <thead><tr><th>Modèle</th><th>Réglages</th><th>Brossettes</th></tr></thead>
      <tbody>{models.map(m => <tr key={m.series}><th scope="row"><a href={`/go/${m.alias}`} target="_blank" rel="nofollow sponsored noopener">{m.series}</a></th><td>{m.modes}<br />{m.intensity} intensité{m.intensity > 1 ? "s" : ""}</td><td>{m.heads}</td></tr>)}</tbody>
    </table>
    <div className={styles.choices} aria-label="Choisir sa Philips Sonicare">
      {models.map((model) => <section id={`sonicare-${model.series}`} className={styles.choice} key={model.series} aria-labelledby={`choice-${model.series}`}>
        <p className={styles.kicker}>{model.advice}</p>
        <a className={styles.visual} href={`/go/${model.alias}`} target="_blank" rel="nofollow sponsored noopener">
        <Image src={`/images/articles/sonicare-guide/${model.image}`} alt={`Philips Sonicare ${model.series} ${model.ref} ${model.color}, avec les accessoires du coffret`} width={300} height={300} sizes="(max-width: 700px) 140px, 220px" className={styles.photo} priority={model.series === "3100"} />
        </a>
        <div>
        <h2 id={`choice-${model.series}`}>{model.title}</h2>
        <p className={styles.reference}>{model.ref} · {model.color}</p>
        <p>{model.detail}</p>
        <p className={styles.pack}><strong>Dans la boîte.</strong> {model.pack}</p>
        <TrackedLink alias={model.alias}>Voir le prix de la {model.series}</TrackedLink>
        </div>
      </section>)}
    </div>
    <section>
      <h2>Combien coûtent les brossettes Sonicare ?</h2>
      <p>Le lot le moins cher à la caisse peut revenir plus cher à l’unité. Dans notre relevé du 6 décembre 2026, les deux W2 coûtaient 5,98 € de moins que les quatre C1, mais chaque W2 revenait à environ 2 € de plus.</p>
      <ul>{models.map(m => <li key={m.series}><a href={`/go/${m.refillAlias}`} target="_blank" rel="nofollow sponsored noopener">{m.refillRef}</a> — {m.refill}</li>)}</ul>
      <p className={styles.note}>Repères historiques en achat ponctuel sur Amazon.fr, hors livraison. Les tarifs peuvent évoluer. Vérifiez la compatibilité des recharges avec votre manche.</p>
      <h3>Comment comparer deux coffrets au même niveau d’équipement ?</h3>
      <p>Pour partir avec trois brossettes, ajoutez le prix du lot de deux W2 à celui de la 5300. Comparez ce total au prix de la 6100, qui inclut déjà trois S2. Si vous voyagez souvent, pensez aussi à l’étui. Vérifiez le suffixe de la référence HX avant de valider votre panier.</p>
    </section>
    <section>
      <h2>Le connecté vaut-il le surcoût ?</h2>
      <p>Il peut avoir un intérêt si vous comptez consulter les conseils et les rapports dans l’application Philips Sonicare. Si vous voulez simplement choisir une intensité puis vous brosser les dents sans téléphone, les trois modèles ci-dessus restent plus directs à utiliser.</p>
      <div className={styles.connected}>
        <section className={styles.specs}><h3>DiamondClean 9000</h3><p className={styles.reference}>HX9911/09 · noire</p><p>Quatre modes et trois intensités, avec conseils et rapports de progression dans l’application. Ce coffret comprend une brossette C3 Premium Plaque Defense, un verre de charge et un étui de voyage avec chargeur USB.</p><TrackedLink alias="guide-sonicare-diamondclean-amazon">Voir la DiamondClean 9000</TrackedLink></section>
        <section className={styles.specs}><h3>Prestige 9900</h3><p className={styles.reference}>HX9992/11 · perle</p><p>SenseIQ détecte notamment la pression et les mouvements, et adapte l’intensité en cas de pression excessive. Le coffret vérifié contient une brossette A3, un boîtier de charge USB de voyage, une base, un adaptateur secteur et un câble USB.</p><TrackedLink alias="guide-sonicare-prestige-amazon">Voir la Prestige 9900</TrackedLink></section>
      </div>
      <p>Ces fonctions ajoutent du suivi et des accessoires ; elles ne suffisent pas à faire de ces brosses le meilleur choix pour tout le monde. Ce guide compare les équipements et ne repose pas sur un essai personnel.</p>
    </section>
    <section>
      <h2>Retrouver les trois coffrets</h2>

      <nav className={styles.shortcuts} aria-label="Retrouver un modèle Sonicare">{models.map((model) => <a key={model.series} href={`#sonicare-${model.series}`}>Sonicare {model.series} · {model.ref}<span>{model.advice} ↑</span></a>)}</nav>
    </section>
    <section className={styles.sources}>
      <h2>Références et vérification</h2>
      <p>Caractéristiques recoupées avec les fiches Philips : <a href="https://www.philips.fr/c-p/HX3671_14/sonicare-3100-series-brosse-a-dents-electrique">3100 HX3671/14</a>, <a href="https://www.philips.fr/c-p/HX7101_01/5300-rechargeable-sonic-toothbrush">5300 HX7101/01</a> et <a href="https://www.philips.fr/c-p/HX7403_01/6100-rechargeable-sonic-toothbrush">6100 HX7403/01</a>. Pour un besoin lié à des douleurs ou à votre santé bucco-dentaire, demandez conseil à votre dentiste.</p>
    </section>
    <p className={styles.disclosure}>Lien affilié : Bons Plans Mania peut percevoir une commission sur les achats effectués via ces liens.</p>
  </div>;
}
