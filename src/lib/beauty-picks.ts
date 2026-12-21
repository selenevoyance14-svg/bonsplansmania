export const defaultPicks = ["jean-paul-gaultier-la-favorite-eau-de-parfum"];
export async function readBeautyPicks() {
  const response = await fetch("/api/beauty-picks", { cache: "no-store" });
  if (!response.ok) throw Error();
  const data = await response.json();
  if (!Array.isArray(data) || !data.every((s) => typeof s === "string"))
    throw Error();
  return data as string[];
}
