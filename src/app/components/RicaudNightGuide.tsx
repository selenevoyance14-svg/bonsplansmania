import Image from "next/image";
import { ricaudNightProducts, ricaudNightCheckedAt } from "@/lib/ricaud-night-guide";
import styles from "./RicaudNightGuide.module.css";

export default function RicaudNightGuide() {
  return <div className={styles.guide}>
    <aside className={styles.start} aria-labelledby="ricaud-start">
      <h2 id="ricaud-start">Par quoi commencer sans tout racheter ?</h2>
      <p><strong>Garde ton démaquillant s’il te convient.</strong> Si tu cherches une crème de nuit, commence par comparer ce soin seul.</p>
      <p>Le sérum, le contour des yeux et la lotion sont des <strong>options</strong>, pas une liste de cinq achats à faire.</p>
    </aside>
    <p>Cette sélection repose sur les fiches de la marque, <strong>sans test personnel des produits</strong>. Choisis selon ce qui te manque, plutôt que de remplacer une routine qui te convient.</p>
    <p className={styles.note}>Formats et prix vérifiés le <time dateTime={ricaudNightCheckedAt}>6 décembre 2026</time>, hors livraison. Les tarifs « offre de bienvenue » ne sont pas garantis pour toutes les clientes ; les prix fidélité peuvent différer après connexion.</p>
    <p className={styles.disclosure}>Liens affiliés : Bons Plans Mania peut percevoir une commission sur les achats effectués via ces liens.</p>
    <div className={styles.cards}>
      {ricaudNightProducts.map(product => <section key={product.id} className={styles.card} aria-labelledby={`ricaud-${product.id}`}>
        <Image src={`/images/articles/products/${product.image}`} alt={product.name} width={600} height={600} sizes="(max-width: 600px) 100px, 130px" className={styles.photo} />
        <div className={styles.heading}>
          <p className={styles.role}>{product.role}</p>
          <h2 id={`ricaud-${product.id}`}>{product.name}</h2>
          <p className={styles.format}>{product.format}</p>
        </div>
        <div className={styles.body}>
          <p>{product.text}</p>
          {"warning" in product && <aside className={styles.warning}><strong>{product.warning}</strong></aside>}
          <p className={styles.price}><strong>{product.price}</strong><span>{product.welcome ? "Offre de bienvenue" : "Prix public affiché"}</span></p>
          <p className={styles.note}>Relevé le <time dateTime={ricaudNightCheckedAt}>6 décembre 2026</time> · hors livraison.{"catalog" in product && <> Tarif catalogue affiché : {product.catalog}.</>}</p>
        </div>
        <a href={`/go/${product.alias}`} target="_blank" rel="nofollow sponsored noopener" className={`btn btn-primary ${styles.button}`} data-affiliate-position="ricaud_night_card" data-affiliate-merchant="Dr Pierre Ricaud" data-affiliate-offer={product.name}>{product.button} <span aria-hidden="true">↗</span></a>
      </section>)}
    </div>
    <section className={styles.after}>
      <h2>Le prix livré, sans achat inutile</h2>
      <p>La marque annonce la livraison offerte dès 35 € d’achat. Sous ce seuil, les frais restent à vérifier au panier. N’ajoute pas un produit dont tu n’as pas besoin pour atteindre ce montant. Aucun code ni cumul supplémentaire n’est appliqué aux prix de ce guide.</p>
      <h2>Pour continuer à comparer</h2>
      <ul>
        <li><a href="/article/routine-matin-dr-pierre-ricaud-soins-visage-promo-mai-2026">La routine du matin Dr Pierre Ricaud</a></li>
        <li><a href="/article/code-promo-dr-pierre-ricaud">Les offres et codes Dr Pierre Ricaud</a></li>
        <li><a href="/bons-plans-beaute">Les bons plans beauté</a></li>
      </ul>
    </section>
  </div>;
}
