import type { Metadata } from "next";
import Link from "next/link";
import { productLinks } from "@/lib/catalog";
import { DEPARTMENTS } from "@/lib/departments";

// Built on request so new products appear without a redeploy.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "All products | Shop every Rizzova gift and everyday find",
  description: "Browse every Rizzova product by department: jewellery, hair accessories, vanity storage, travel beauty, scarves, bags and sleep and spa. Free delivery across Australia.",
  alternates: { canonical: "/catalogue" },
};

const money = (cents: number | null) => (cents == null ? "" : ` · from A$${(cents / 100).toFixed(2)}`);

/** Plain, crawlable list of every product, grouped by department, so every product has at least one link pointing at it. */
export default async function CataloguePage() {
  const depts = DEPARTMENTS.filter((d) => d.id);
  const [all, ...perDept] = await Promise.all([productLinks(), ...depts.map((d) => productLinks(d.id))]);
  const placed = new Set<string>();
  const groups = depts.map((d, i) => {
    const items = perDept[i] ?? [];
    items.forEach((p) => placed.add(p.slug));
    return { name: d.name, href: d.href, items };
  });
  const rest = all.filter((p) => !placed.has(p.slug));
  if (rest.length) groups.push({ name: "More finds", href: "/", items: rest });

  return (
    <div className="container-x pt-10">
      <h1 className="font-[family-name:var(--font-display)] text-4xl sm:text-5xl">All products</h1>
      <p className="mt-3 max-w-2xl text-[var(--color-muted)]">
        {all.length} beauty and vanity accessories, with free delivery across Australia (2 to 3 weeks). Prefer to browse by idea? Try the <Link href="/gift-finder" className="underline">Gift Finder</Link> or our <Link href="/gifts/new-year-new-you" className="underline">New Year picks</Link>.
      </p>
      {groups.filter((g) => g.items.length).map((g) => (
        <section key={g.name} className="mt-10" aria-labelledby={`dept-${g.name}`}>
          <h2 id={`dept-${g.name}`} className="text-2xl font-semibold"><Link href={g.href} className="hover:text-[var(--color-accent)]">{g.name}</Link> <span className="text-sm font-normal text-[var(--color-muted)]">({g.items.length})</span></h2>
          <ul className="mt-4 grid gap-x-8 gap-y-2 text-sm sm:grid-cols-2 lg:grid-cols-3">
            {g.items.map((p) => (
              <li key={p.slug}><Link href={`/product/${p.slug}`} className="hover:text-[var(--color-accent)]">{p.title}</Link><span className="text-[var(--color-muted)]">{money(p.priceFrom)}</span></li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
