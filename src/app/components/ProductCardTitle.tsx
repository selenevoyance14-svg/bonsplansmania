import { titlePriceParts } from "@/lib/price";
import type { ProductHeading } from "@/lib/product-heading";

export default function ProductCardTitle({ heading, price }: { price?: string; heading: Pick<ProductHeading, "title" | "detail" | "merchant"> }) {
  const parts = !heading.title.includes("€") && titlePriceParts(price);
  return <span className="amazon-product-heading">
    {heading.title}{parts && <><strong className="tech-title-price"> {parts[1] ? "dès" : "à"} {parts[2]}</strong>{parts[3]}</>}
    <small>{[heading.merchant, heading.detail].filter(Boolean).join(" · ")}</small>
  </span>;
}
