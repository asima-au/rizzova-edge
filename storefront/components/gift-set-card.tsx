"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { useCart } from "@/context/cart-context";
import { newBundleId, quoteBundle } from "@/lib/bundle";
import { formatMoney } from "@/lib/money";
import type { Product, Variant } from "@/lib/types";
import { variantLabel } from "@/lib/variant";

interface Item { product: Product; variant: Variant; image: string }

/** One curated gift set: item thumbnails, bundle price, one button that adds the whole set as a bundle. */
export function GiftSetCard({ name, blurb, items }: { name: string; blurb: string; items: Item[] }) {
  const { addMany } = useCart();
  const [done, setDone] = useState(false);
  const quote = quoteBundle(items.map((i) => i.variant.priceCents));
  const currency = items[0]!.product.currency;

  const add = () => {
    const bundleId = newBundleId();
    addMany(items.map(({ product, variant }) => ({
      variantId: variant.id, productSlug: product.slug, title: product.title, variantLabel: variantLabel(variant),
      unitPriceCents: variant.priceCents, compareAtCents: variant.compareAtCents, stock: variant.stock, bundleId, quantity: 1,
    })));
    setDone(true);
    window.setTimeout(() => setDone(false), 1800);
  };

  return (
    <article className="flex min-w-0 flex-col gap-4 rounded-[28px] border border-black/10 bg-white p-5">
      <div className={`grid gap-2 ${items.length === 3 ? "grid-cols-3" : "grid-cols-4"}`}>
        {items.map(({ product, image }) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={product.id} src={image} alt={product.title} loading="lazy" className="aspect-square w-full rounded-xl object-cover" />
        ))}
      </div>
      <div>
        <h2 className="text-xl font-semibold">{name}</h2>
        <p className="mt-1 text-sm text-neutral-600">{blurb}</p>
        <ul className="mt-3 space-y-1 text-sm text-neutral-700">
          {items.map(({ product }) => <li key={product.id} className="truncate">· {product.title}</li>)}
        </ul>
      </div>
      <div className="mt-auto flex flex-wrap items-end justify-between gap-3">
        <div>
          {quote.discountCents > 0 && <s className="block text-xs text-neutral-500">{formatMoney(quote.fullCents, currency)}</s>}
          <span className="text-2xl font-semibold">{formatMoney(quote.totalCents, currency)}</span>
          {quote.discountCents > 0 && <span className="ml-2 text-sm text-green-700">Save {formatMoney(quote.discountCents, currency)}</span>}
        </div>
        <button type="button" onClick={add} className="btn-brutal flex h-11 items-center gap-2 px-5 text-sm">
          {done ? <><Check className="size-4" aria-hidden /> Set added</> : `Add set to cart`}
        </button>
      </div>
    </article>
  );
}
