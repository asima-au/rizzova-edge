import type { Metadata } from "next";
import Link from "next/link";
import { ProductRow } from "@/components/retail/product-row";
import { ProductGrid } from "@/components/product-grid";
import { listProducts, previewSource } from "@/lib/catalog";
import { departmentBySlug, NAV_DEPARTMENTS } from "@/lib/departments";
import type { Product } from "@/lib/types";

const withImage = (p: Product) => p.images.length > 0 && p.variants.some((v) => v.stock > 0);


type HomeSearch = Promise<{ q?: string | string[]; dept?: string | string[] }>;

/** The plain home page is the canonical one; search results are not indexed, and department views point at themselves. */
export async function generateMetadata({ searchParams }: { searchParams: HomeSearch }): Promise<Metadata> {
  const { q, dept } = await searchParams;
  if (typeof q === "string" && q) return { alternates: { canonical: "/" }, robots: { index: false, follow: true } };
  const d = typeof dept === "string" ? departmentBySlug(dept) : undefined;
  if (d) return { title: `${d.name} Gifts`, alternates: { canonical: d.href } };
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
  const rituals = NAV_DEPARTMENTS.map((d) => ({ d, hero: shown.find((p) => p.categoryId === d.id) }));
  const bundle = products.filter((p) => p.categoryId === 11).slice(0, 2);

  return (
    <div>
      <h1 className="sr-only">Rizzova: vanity organisers, travel beauty storage and sleep and spa essentials with free delivery across Australia</h1>
      {banner}
      <section className="container-x grid items-center gap-8 py-14 md:grid-cols-2 md:py-20">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-[var(--color-muted)]">The vanity edit</p>
          <h2 className="mt-3 text-5xl leading-tight sm:text-6xl">Small rituals.<br />Quietly beautiful.</h2>
          <p className="mt-5 max-w-md text-[var(--color-muted)]">Considered organisers, travel beauty storage and sleep and spa essentials for a calmer daily routine.</p>
          <Link href="/?dept=vanity-storage" className="btn-brutal mt-8 inline-block px-8 py-4">Shop the edit</Link>
        </div>
        {rituals[0]?.hero?.images[0] && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={rituals[0].hero.images[0]} alt={rituals[0].hero.title} className="aspect-[4/5] w-full rounded-[var(--radius-card)] object-cover" />
        )}
      </section>
      <section aria-label="Shop by ritual" className="container-x pb-14">
        <h2 className="mb-6 text-3xl">Shop by ritual</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          {rituals.map(({ d, hero }) => (
            <Link key={d.name} href={d.href} className="group block overflow-hidden rounded-[var(--radius-card)] bg-[var(--color-ink-2)]">
              {hero?.images[0] && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={hero.images[0]} alt="" className="aspect-[4/5] w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" loading="lazy" />
              )}
              <span className="block p-4 text-center font-[family-name:var(--font-display)] text-2xl">{d.name}</span>
            </Link>
          ))}
        </div>
      </section>
      {bundle.length > 0 && <ProductRow id="daily-glow" title="The Daily Glow set: sleep & spa" products={bundle} />}
      <ProductRow id="new" title="New in the edit" products={shown.slice(0, 8)} />
      <section aria-label="Why Rizzova" className="container-x grid gap-6 py-16 text-center sm:grid-cols-3">
        {[["Considered edit", "A small, curated range. No clutter."], ["Free delivery in Australia", "Tracked delivery, 2–3 weeks."], ["Secure checkout", "Pay safely by card."]].map(([t, b]) => (
          <div key={t}><h3 className="text-2xl">{t}</h3><p className="mt-1 text-sm text-[var(--color-muted)]">{b}</p></div>
        ))}
      </section>
      <p className="container-x pb-8 text-center"><Link href="/catalogue" className="text-sm underline underline-offset-4">Browse all products</Link></p>
    </div>
  );
}
