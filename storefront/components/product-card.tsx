"use client";

import Link from "next/link";
import { useState } from "react";
import { Check, Plus } from "lucide-react";
import { useCart } from "@/context/cart-context";
import { formatMoney, stockState } from "@/lib/money";
import type { Product } from "@/lib/types";
import { defaultVariant, variantLabel } from "@/lib/variant";
import { ProductArt } from "./product-art";

/** One product in a grid. One option: add straight to the cart. Several: go and choose, so nobody buys the wrong one. */
export function ProductCard({ product, aspect, index }: { product: Product; aspect: string; index: number }) {
  const { add } = useCart();
  const [added, setAdded] = useState(false);
  const variant = defaultVariant(product);
  if (!variant) return null;
  const href = `/product/${product.slug}`;
  const state = stockState(variant.stock);
  const choices = product.variants.length;
  const available = product.variants.filter((v) => v.stock > 0);
  const prices = (available.length ? available : product.variants).map((v) => v.priceCents);
  const low = Math.min(...prices);
  const varies = Math.max(...prices) > low;

  const onAdd = () => {
    add({
      variantId: variant.id, productSlug: product.slug, title: product.title, variantLabel: variantLabel(variant),
      unitPriceCents: variant.priceCents, compareAtCents: variant.compareAtCents, stock: variant.stock,
    });
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1400);
  };
  const button = "btn-brutal mt-auto flex h-10 w-full items-center justify-center gap-1 text-sm";

  return (
    <article
      className="group glass flex min-w-0 flex-col overflow-hidden rounded-[var(--radius-card)] shadow-[var(--shadow-glass)] transition hover:-translate-y-1 hover:border-black/25"
      aria-labelledby={`p-${product.id}-title`}
      itemScope
      itemType="https://schema.org/Product"
    >
      <Link href={href} tabIndex={-1} aria-hidden>
        <ProductArt src={product.images[0]} alt={product.title} seed={product.id} label={product.category || "Rizzova"} aspect={aspect} isSample={product.isSample} eager={index < 4} />
      </Link>
      <div className="flex flex-1 flex-col gap-2 p-3 sm:p-4">
        <h3 id={`p-${product.id}-title`} className="text-sm font-semibold leading-snug sm:text-[15px]" itemProp="name">
          <Link href={href} className="line-clamp-3 hover:text-[var(--color-accent)]">{product.title}</Link>
        </h3>
        <div className="flex flex-wrap items-baseline gap-x-2" itemProp="offers" itemScope itemType="https://schema.org/Offer">
          <meta itemProp="priceCurrency" content={product.currency} />
          <meta itemProp="price" content={(low / 100).toFixed(2)} />
          <link itemProp="availability" href={state === "out" ? "https://schema.org/OutOfStock" : "https://schema.org/InStock"} />
          <span className="font-[family-name:var(--font-mono)] text-lg">
            {varies && <span className="text-sm text-[var(--color-muted)]">From </span>}{formatMoney(low, product.currency)}
          </span>
        </div>
        {state === "out" ? <p className="text-xs text-[var(--color-danger)]">Sold out</p>
          : choices > 1 ? <p className="text-xs text-[var(--color-muted)]">{choices} options</p>
          : state === "low" ? <p className="text-xs text-[var(--color-warn)]">Only {variant.stock} left</p> : null}
        {choices > 1 ? (
          <Link href={href} className={button} aria-label={`Choose options for ${product.title}`}>Choose</Link>
        ) : (
          <button type="button" onClick={onAdd} disabled={state === "out"} className={button} aria-label={`Add ${product.title} to cart`}>
            {added ? <><Check className="size-4" aria-hidden /> Added</> : <><Plus className="size-4" aria-hidden /> Add to cart</>}
          </button>
        )}
        <span className="sr-only" aria-live="polite">{added ? `${product.title} added to cart` : ""}</span>
      </div>
    </article>
  );
}
