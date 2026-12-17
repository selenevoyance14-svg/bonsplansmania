import type { ProductHeading } from "@/lib/product-heading";

export default function ProductCardTitle({ heading }: { heading: Pick<ProductHeading, "title" | "detail" | "merchant"> }) {
  return <span className="amazon-product-heading">
    {heading.title}
    <small>{[heading.merchant, heading.detail].filter(Boolean).join(" · ")}</small>
  </span>;
}
