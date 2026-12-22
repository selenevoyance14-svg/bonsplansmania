"use client";

import PartnerCode from "../components/PartnerCode";
import { shop } from "@/lib/prozis";
import Image from "next/image";
import { reviewDue } from "@/lib/gift-freshness";
import { useClock } from "../components/DealPilot";
import styles from "./refonte.module.css";

const reviewAt = reviewDue("2026-12-22", "Prozis");

export default function ProzisMerchantOffer() {
  const now = useClock();
  const showCampaign = now > 0 && now < reviewAt;
            return showCampaign ? <>
              <div style={{display:"flex",alignItems:"center",gap:12,marginBottom:12}}>
                <Image src="/images/prozis-free-221226.png" width={92} height={80} alt="Offre Prozis avec les codes FREE et BONSMANIA" style={{borderRadius:10,background:"#900"}} />
                <div><strong style={{color:"#822241"}}>−60 % sur une protéine éligible</strong>
                  <div style={{fontSize:14,marginTop:4}}>Une boîte de 12 barres Whey Protein &amp; Oats offerte</div>
                </div>
              </div>
              <PartnerCode code="FREE" merchant="Prozis" id="prozis-free-221226" place="home_merchant" />
              <PartnerCode code="BONSMANIA" merchant="Prozis" id="prozis-free-221226" place="home_merchant" />
              <a className={styles.merchantAll} href={shop} data-affiliate-position="home_merchant"
                data-affiliate-merchant="Prozis" target="_blank" rel="nofollow sponsored noopener">Voir les protéines chez Prozis →</a>
            </> : <>
            <p>Votre code à saisir au panier</p>
            <PartnerCode code="BONSMANIA" merchant="Prozis" id="prozis-boutique" place="home_merchant" />
            <a className={styles.merchantAll} href={shop} data-affiliate-position="home_merchant"
              data-affiliate-merchant="Prozis" target="_blank" rel="nofollow sponsored noopener">Accéder à la boutique Prozis →</a>
            </>;
}
