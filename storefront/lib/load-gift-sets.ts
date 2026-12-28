import { getProductOrNull } from "@/lib/catalog";
import { GIFT_SETS } from "@/lib/gift-sets";
import { defaultVariant } from "@/lib/variant";

/** Curated sets with live products. Items that are archived or out of stock drop out; a set needs at least two. */
export async function loadGiftSets(guide?: string) {
  const out = [];
  for (const set of GIFT_SETS.filter((s) => !guide || s.guide === guide)) {
    const found = await Promise.all(set.slugs.map((slug) => getProductOrNull(slug)));
    const items = found.flatMap((p, i) => {
      if (!p) return [];
      const wanted = set.options?.[set.slugs[i]!];
      const picked = wanted ? p.variants.find((v) => v.stock > 0 && Object.values(v.attributes).includes(wanted)) : undefined;
      const v = picked ?? defaultVariant(p);
      return p.images.length > 0 && v && v.stock > 0 ? [{ product: p, variant: v, image: p.images[set.photos?.[p.slug] ?? 0] ?? p.images[0]! }] : [];
    });
    if (items.length >= 2) out.push({ id: set.id, name: set.name, blurb: set.blurb, items });
  }
  return out;
}
