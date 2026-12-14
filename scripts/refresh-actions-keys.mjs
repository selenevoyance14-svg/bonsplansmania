// Bundle a short-lived copy of GitHub's PUBLIC signing keys on Cloudflare Pages.
// Never read a workflow token or send any credentials during the build.
import { writeFile } from "node:fs/promises";
import { createPublicKey } from "node:crypto";

if (process.env.CF_PAGES === "1") {
  try {
    const response = await fetch("https://token.actions.githubusercontent.com/.well-known/jwks", {
      headers: { Accept: "application/json", "User-Agent": "BonsPlansMania/1.0" },
      redirect: "error", signal: AbortSignal.timeout(8000)
    });
    if (!response.ok) throw new Error();
    const { keys } = await response.json();
    const published = keys.filter(k => k.kty === "RSA" && k.use === "sig" && k.alg === "RS256")
      .map(({ kid, kty, alg, use, n, e }) => {
        if (!kid || !n || !e || createPublicKey({key: {kty,n,e}, format:"jwk"}).asymmetricKeyDetails.modulusLength < 2048) throw new Error();
        return { kid, kty, alg, use, n, e };
      });
    if (!published.length) throw new Error();
    await writeFile(new URL("../functions/lib/actions-jwks.json", import.meta.url),
      JSON.stringify({ fetchedAt: Date.now(), keys: published }, null, 2) + "\n");
    console.log("Clés publiques de vérification du relevé actualisées.");
  } catch {
    console.warn("Clés publiques indisponibles pendant la compilation. Vérification en ligne maintenue.");
  }
}
