import type { Metadata } from "next";
import Link from "next/link";
import { ProductCard } from "@/components/product-card";
import { ProductGrid } from "@/components/product-grid";
import { GiftSetCard } from "@/components/gift-set-card";
import { getProductOrNull, listProducts, previewSource } from "@/lib/catalog";
import { GIFT_SETS } from "@/lib/gift-sets";
import { defaultVariant } from "@/lib/variant";
import { departmentBySlug, NAV_DEPARTMENTS } from "@/lib/departments";
import type { Product } from "@/lib/types";

async function loadGiftSets() {
  const out = [];
  for (const set of GIFT_SETS) {
    const found = await Promise.all(set.slugs.map((slug) => getProductOrNull(slug)));
    const items = found.flatMap((p) => {
      const v = p ? defaultVariant(p) : undefined;
      return p && p.images.length > 0 && v && v.stock > 0 ? [{ product: p, variant: v }] : [];
    });
    if (items.length >= 2) out.push({ id: set.id, name: set.name, blurb: set.blurb, items });
  }
  return out;
}
const withImage = (p: Product) => p.images.length > 0 && p.variants.some((v) => v.stock > 0);


type HomeSearch = Promise<{ q?: string | string[]; dept?: string | string[] }>;

/** The plain home page is the canonical one; search results are not indexed, and department views point at themselves. */
export async function generateMetadata({ searchParams }: { searchParams: HomeSearch }): Promise<Metadata> {
  const { q, dept } = await searchParams;
  if (typeof q === "string" && q) return { alternates: { canonical: "/" }, robots: { index: false, follow: true } };
  const d = typeof dept === "string" ? departmentBySlug(dept) : undefined;
  if (d) return { title: d.name, alternates: { canonical: d.href } };
  return { alternates: { canonical: "/" } };
}

export default async function HomePage({ searchParams }: { searchParams: Promise<{ q?: string | string[]; dept?: string | string[] }> }) {
  const { q, dept } = await searchParams;
  const query = typeof q === "string" ? q.slice(0, 80) : undefined;
  const department = !query && typeof dept === "string" ? departmentBySlug(dept) : undefined;
  const [products, source] = await Promise.all([listProducts(query, department?.id), previewSource()]);

  const banner = source && (
    <p role="status" className="container-x pt-4">
      <span className="block rounded-[var(--radius-control)] border-2 border-dashed border-[var(--color-warn)]/60 px-4 py-2.5 text-sm text-[var(--color-warn)]">
        {source === "rizzova.com"
          ? "Preview: products shown from the current rizzova.com catalogue. Checkout here is a demo and takes no payment."
          : "Preview: sample products. Checkout here is a demo and takes no payment."}
      </span>
    </p>
  );

  if (department?.id === 17) {
    const sets = await loadGiftSets();
    return (
      <>
        {banner}
        <div className="container-x space-y-8 pt-10">
          <h1 className="font-[family-name:var(--font-display)] text-4xl sm:text-5xl">{department.name}</h1>
          <p className="max-w-xl text-neutral-600">Ready-made sets from our shelves. Add a whole set in one tap and save 15% automatically.</p>
          {sets.length ? (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              {sets.map((s) => <GiftSetCard key={s.id} name={s.name} blurb={s.blurb} items={s.items} />)}
            </div>
          ) : <p>New gift sets are on the way. Check back soon.</p>}
        </div>
      </>
    );
  }

  if (department) {
    return (
      <>
        {banner}
        <div className="container-x space-y-8 pt-10">
          <h1 className="font-[family-name:var(--font-display)] text-4xl sm:text-5xl">{department.name}</h1>
          <ProductGrid products={products.filter((p) => p.categoryId === department.id)} label={department.name} />
        </div>
      </>
    );
  }

  if (query) {
    return (
      <>
        {banner}
        <div className="container-x space-y-8 pt-10">
          <h1 className="font-[family-name:var(--font-poster)] text-5xl uppercase sm:text-7xl">“{query}”</h1>
          <ProductGrid products={products} label={`Search results for ${query}`} />
        </div>
      </>
    );
  }

  const shown = products.filter(withImage).filter((p) => (p.categoryId ?? 0) >= 9);
  const tiles = NAV_DEPARTMENTS.map((d) => ({ d, hero: shown.find((p) => p.categoryId === d.id) ?? products.find((p) => p.categoryId === d.id) }));
  const badge = (i: number) => (i < 3 ? "New in" : i % 2 ? "Free AU delivery" : "Bestseller pick");

  return (
    <div>
      <h1 className="sr-only">Rizzova: vanity organisers, travel beauty storage and sleep and spa essentials with free delivery across Australia</h1>
      {banner}
      <section className="relative isolate overflow-hidden text-[#231F20]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/hero-vanity.jpg" alt="" className="absolute inset-0 -z-10 size-full object-cover object-right" />
        <div className="mx-auto flex min-h-[460px] max-w-7xl flex-col items-start justify-center px-6 py-20 sm:px-10">
          <h2 className="max-w-xl text-5xl font-semibold leading-[1.05] sm:text-7xl">Your vanity,<br />beautifully organised</h2>
          <p className="mt-5 max-w-md text-lg">Considered organisers, travel beauty storage and sleep and spa essentials for a calmer daily routine.</p>
          <Link href="/?dept=vanity-storage" className="mt-8 bg-black px-10 py-4 font-semibold text-white hover:bg-neutral-800">Shop now</Link>
        </div>
      </section>

      <section aria-label="Featured" className="container-x grid items-center gap-8 pt-16 lg:grid-cols-[minmax(0,1fr)_2fr]">
        <div>
          <h2 className="text-4xl sm:text-5xl">Make their<br />routine sing</h2>
          <p className="mt-4 text-lg">Little luxuries to organise, carry and unwind.</p>
          <Link href="/catalogue" className="mt-5 inline-block font-semibold underline underline-offset-4">Shop now</Link>
        </div>
        <div className="-mr-4 flex snap-x gap-4 overflow-x-auto pb-4 pr-4">
          {shown.slice(0, 8).map((p, i) => (
            <div key={p.id} className="relative w-[250px] shrink-0 snap-start">
              <span className="absolute left-3 top-3 z-10 border border-black bg-white px-2 py-1 text-[11px] font-semibold uppercase tracking-wide">{badge(i)}</span>
              <ProductCard product={p} index={i} aspect="1 / 1" />
            </div>
          ))}
        </div>
      </section>

      <section aria-label="Shop by category" className="container-x pt-16">
        <h2 className="mb-6 text-4xl">Shop by category</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          {tiles.map(({ d, hero }) => (
            <Link key={d.name} href={d.href} className="group relative block aspect-[3/4] overflow-hidden bg-neutral-100">
              {hero?.images[0] && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={hero.images[0]} alt="" className="size-full object-contain p-6 pb-20 transition-transform duration-500 group-hover:scale-[1.03]" loading="lazy" />
              )}
              <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-5 text-2xl font-semibold text-white">{d.name}</span>
            </Link>
          ))}
        </div>
      </section>

      <section aria-label="Why Rizzova" className="container-x grid gap-6 py-16 text-center sm:grid-cols-3">
        {[["Considered edit", "A small, curated range. No clutter."], ["Free delivery in Australia", "Tracked delivery, 2–3 weeks."], ["Secure checkout", "Pay safely by card."]].map(([t, b]) => (
          <div key={t}><h3 className="text-xl">{t}</h3><p className="mt-1 text-sm text-[var(--color-muted)]">{b}</p></div>
        ))}
      </section>
      <p className="container-x pb-8 text-center"><Link href="/catalogue" className="text-sm underline underline-offset-4">Browse all products</Link></p>
    </div>
  );
}
