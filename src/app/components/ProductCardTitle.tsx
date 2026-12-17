import type { ProductHeading } from "@/lib/product-heading";

export default function ProductCardTitle({ heading, price }: { price?: string; heading: Pick<ProductHeading, "title" | "detail" | "merchant"> }) {
  return <span className="amazon-product-heading">
    {heading.title}{price && <strong className="tech-title-price"> {/^dès /i.test(price) ? price.replace(/^dès /i, "dès ") : `à ${price}`}</strong>}
    <small>{[heading.merchant, heading.detail].filter(Boolean).join(" · ")}</small>
  </span>;
}
