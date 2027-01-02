import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { DepartmentCircles } from "@/components/retail/department-circles";
import { PromoBanners } from "@/components/retail/promo-banners";
import { GiftGuides } from "@/components/retail/gift-guides";
import { GiftFinderPromo } from "@/components/retail/gift-finder-promo";
import { ProductRow } from "@/components/retail/product-row";
import { ProductGrid } from "@/components/product-grid";
import { getCollectionProducts, getProductOrNull, listProducts, previewSource } from "@/lib/catalog";
import { MOVED_DEPARTMENTS, departmentBySlug } from "@/lib/departments";
import homePicks from "@/lib/home-picks.json";
import departmentPhotos from "@/lib/department-photos.json";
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
  const moved = !query && typeof dept === "string" && Object.hasOwn(MOVED_DEPARTMENTS, dept) ? MOVED_DEPARTMENTS[dept] : undefined;
  if (moved) redirect(moved);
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

  const shown = products.filter(withImage);
  // Chosen home-page picks (lib/home-picks.json), in that order; sold-out or removed ones drop out.
  const picks = (await Promise.all((homePicks as string[]).map((slug) => getProductOrNull(slug)))).filter((p): p is Product => !!p && withImage(p));
  const first = picks.length >= 4 ? picks : shown.slice(0, 8);
  const pickedIds = new Set(first.map((p) => p.id));
  // Owner/Claude-chosen photo per department circle (lib/department-photos.json), so every circle has a product.
  const photoEntries = await Promise.all(Object.entries(departmentPhotos as Record<string, string>).map(async ([name, slug]) => [name, (await getProductOrNull(slug))?.images[0]] as const));
  const photos = Object.fromEntries(photoEntries.filter((e): e is readonly [string, string] => !!e[1]));

  const valentine = (await getCollectionProducts("valentines-gifts")).find(withImage)?.images[0];

  return (
    <div>
      <h1 className="sr-only">Rizzova: unique gifts for her, dad and kids, with free delivery across Australia</h1>
      {banner}
      <DepartmentCircles products={shown} photos={photos} />
      <GiftFinderPromo />
      <PromoBanners products={first} valentine={valentine} />
      <ProductRow id="gifts" title="✨ Gifts people love right now" products={first} />
      <GiftGuides />
      <ProductRow id="new" title="New arrivals" products={shown.filter((p) => !pickedIds.has(p.id)).slice(0, 12)} />
      <p className="container-x pt-8 text-center"><Link href="/catalogue" className="font-semibold underline underline-offset-4 hover:text-[var(--color-accent)]">Browse all products</Link></p>
    </div>
  );
}
