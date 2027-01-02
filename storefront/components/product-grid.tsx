import type { Product } from "@/lib/types";
import { ProductCard } from "./product-card";

export function ProductGrid({ products, label }: { products: Product[]; label: string }) {
  if (products.length === 0) {
    return <p className="glass rounded-[var(--radius-card)] p-8 text-center text-[var(--color-muted)]">No products match that search yet.</p>;
  }
  return (
    <section aria-label={label} className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
      {products.map((p, i) => (
        <ProductCard key={p.id} product={p} index={i} aspect="1 / 1" />
      ))}
    </section>
  );
}
