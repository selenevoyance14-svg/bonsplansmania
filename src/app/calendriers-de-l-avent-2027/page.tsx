import fs from "node:fs";
import Header from "../components/Header";
import { season } from "@/lib/advent-publication";
import Guide from "./Guide";
export const metadata = {
  title: "Quel calendrier de l’Avent choisir en 2027 ?",
  description:
    "Comparez les calendriers de l’Avent par âge, univers et budget, sans dévoiler les surprises.",
  alternates: {
    canonical: "https://bonsplansmania.fr/calendriers-de-l-avent-2027",
  },
  robots: { index: false, follow: true },
};
export default function Page() {
  const demo =
    process.env.NODE_ENV === "development" &&
    process.env.ADVENT_SAMPLE === "yes";
  const data = demo
    ? JSON.parse(fs.readFileSync("../avent.json", "utf8"))
    : season(2027);
  return (
    <>
      <Header />
      <Guide data={data} year={2027} demo={demo} />
    </>
  );
}
