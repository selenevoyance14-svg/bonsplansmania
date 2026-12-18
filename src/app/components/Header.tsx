"use client";

import dynamic from "next/dynamic"
import Link from "next/link";
import { Search } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import styles from "./EditorialHeader.module.css";

const SearchPanel=dynamic(()=>import("../recherche/SearchPanel"))
const menus = [
  {
    label: "Catégories",
    active: ["/bon-plan", "/bons-plans-"],
    links: [
      ["Air Fryer & Ninja", "/bons-plans-ninja"],
      ["Bons plans en cours", "/bons-plans-en-cours"],
      ["Cagnotté / remboursé", "/offres-du-jour"],
      ["Bons plans Prozis", "/marque/prozis"],
      ["Coin Bébé", "/bons-plans-bebe"],
      ["Coin Jouets", "/bons-plans-jouets"],
      ["Coin Maison", "/bons-plans-maison"],
      ["Coin Mode", "/bons-plans-mode"],
      ["Coin Rentrée", "/bons-plans-rentree"],
      ["Coin Tech", "/bons-plans-tech"],
      ["Jardin & animaux", "/bons-plans-jardin"],
      ["Réductions toute l’année", "/codes-promo-permanents"],
    ],
  },
  {
    label: "Tests Produits",
    active: ["/test-", "/comparatif"],
    links: [
      ["Échantillons gratuits", "/echantillons-gratuits"],
      ["Tests gratuits", "/categorie/test-gratuit"],
      ["Tests & avis", "/categorie/test-avis"],
      ["Comparatifs", "/categorie/comparatif"],
    ],
  },
  {
    label: "Beauté",
    active: ["/beaute", "/box-beaute", "/meilleures-box-beaute", "/avis-prix-beaute", "/calendrier"],
    links: [["Bons plans beauté", "/bons-plans-beaute"], ["Comparatif box beauté", "/meilleures-box-beaute"], ["Toutes les box beauté", "/categorie/box-beaute"], ["Comparatif calendriers de l’Avent 2026", "/calendriers-de-l-avent-2026"], ["Tous les calendriers de l’Avent", "/categorie/calendrier-avent"], ["Guides & tests", "/categorie/beaute"], ["Guide des solaires", "/guide-solaires-2026"], ["Avis et prix beauté", "/avis-prix-beaute"]],
  },
] as const;

export default function Header({ activePage = "" }: { activePage?: string }) {
  const [showSearch,toggleSearch]=useState(false)
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const close = (event: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(event.target as Node)) setOpenMenu(null);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  return (
    <header className={styles.header} ref={headerRef}>
      <div className={styles.inner}>
        <Link href="/" className={styles.logo} aria-label="Bons Plans Mania, accueil">Bons Plans <em>Mania</em></Link>
        <a className={styles.today} href="mailto:bonsplansmania@gmail.com?subject=Proposition%20de%20partenariat">Partenariats</a>
      </div>
      <div className={styles.navBar}>
        <nav className={styles.desktopNav} aria-label="Navigation principale">
          <Link href="/" className={activePage === "/" ? styles.active : ""}>Accueil</Link>
          {menus.slice(0, 2).map((menu) => (
            <div className={styles.dropdown} key={menu.label}>
              <button type="button" aria-expanded={openMenu === menu.label} onClick={() => setOpenMenu(openMenu === menu.label ? null : menu.label)} className={menu.active.some((path) => activePage.includes(path)) ? styles.active : ""}>{menu.label}<span>⌄</span></button>
              {openMenu === menu.label && <div className={`${styles.dropdownPanel} ${menu.label === "Catégories" ? styles.dropdownPanelWide : ""}`}>{menu.links.map(([label, href]) => <Link key={href} href={href}>{label}</Link>)}</div>}
            </div>
          ))}
          <Link href="/code-promo" className={activePage === "/code-promo" ? styles.active : ""}>Codes promo</Link>
          <Link href="/categorie/concours" className={activePage.includes("concours") ? styles.active : ""}>Concours</Link>
          {menus.slice(2).map((menu) => (
            <div className={styles.dropdown} key={menu.label}>
              <button type="button" aria-expanded={openMenu === menu.label} onClick={() => setOpenMenu(openMenu === menu.label ? null : menu.label)} className={menu.active.some((path) => activePage.includes(path)) ? styles.active : ""}>{menu.label}<span>⌄</span></button>
              {openMenu === menu.label && <div className={styles.dropdownPanel}>{menu.links.map(([label, href]) => <Link key={href} href={href}>{label}</Link>)}</div>}
            </div>
          ))}
          <Link href="/recherche" onClick={e=>{if(!e.metaKey&&!e.ctrlKey&&!e.shiftKey){e.preventDefault();toggleSearch(true)}}} className={styles.searchLink} aria-label="Rechercher sur Bons Plans Mania" title="Rechercher">
            <Search size={17} aria-hidden="true" />
          </Link>
        </nav>
        <Link href="/recherche" onClick={e=>{if(!e.metaKey&&!e.ctrlKey&&!e.shiftKey){e.preventDefault();toggleSearch(true)}}} className={styles.mobileQuick}><Search size={17} aria-hidden="true" /> Rechercher</Link>
        <button type="button" className={styles.burger} aria-expanded={mobileOpen} aria-label={mobileOpen ? "Fermer le menu" : "Ouvrir le menu"} onClick={() => setMobileOpen(!mobileOpen)}><span /><span /><span /></button>
      </div>
      {showSearch&&<SearchPanel close={()=>toggleSearch(false)}/>}
      {mobileOpen && (
        <nav className={styles.mobilePanel} aria-label="Navigation mobile">
          <Link href="/">Accueil</Link>
          {menus.map((menu) => <div key={menu.label}><strong>{menu.label}</strong>{menu.links.map(([label, href]) => <Link key={href} href={href}>{label}</Link>)}</div>)}
          <Link href="/code-promo">Codes promo</Link><Link href="/categorie/concours">Concours</Link><Link href="/recherche">Rechercher</Link><a href="mailto:bonsplansmania@gmail.com?subject=Proposition%20de%20partenariat">Partenariats</a>
        </nav>
      )}
    </header>
  );
}
