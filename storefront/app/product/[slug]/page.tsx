import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import legacy from "@/lib/legacy-redirects.json";
import { closestCategory } from "@/lib/legacy-category";
import { SITE_URL } from "@/lib/site";
import { MediaGallery, type MediaItem } from "@/components/pdp/media-gallery";
import { ProductExperience } from "@/components/pdp/product-experience";
import { SpecPanel } from "@/components/pdp/spec-panel";
import Link from "next/link";
import { getComplements, getProduct, listProducts, movedSlug } from "@/lib/catalog";
import { ProductGrid } from "@/components/product-grid";
import { COLLECTIONS } from "@/lib/collections";
import { DEPARTMENTS } from "@/lib/departments";

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const product = await getProduct((await params).slug);
  if (!product) return { title: "Not found", robots: { index: false } };
  // Meta description: the approved one-line summary, else the start of the description as plain text (~155 characters).
  const plain = (product.summary || (product.description ?? "").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
  const base = plain || `Shop ${product.title} at Rizzova. Free delivery to Australia and the US, A$5 to the UAE.`;
  const description = base.length > 155 ? `${base.slice(0, 152).replace(/\s+\S*$/, "")}…` : base;
  const url = `/product/${product.slug}`;
  return {
    title: product.title.length > 60 ? product.title.slice(0, 58).replace(/\s+\S*$/, "") : product.title,
    description: description || undefined,
    alternates: { canonical: url },
    openGraph: { type: "website", url, title: product.title, description: description || undefined, images: product.images.slice(0, 1) },
  };
}

export default async function ProductPage({ params }: { params: Params }) {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) {
    // Old rizzova.com (WooCommerce) product addresses: matched products move permanently, others go to a search.
    // Go straight to the final address (never redirect to a product that is itself gone, which would chain).
    const replaced = await movedSlug(slug);
    if (replaced && (await getProduct(replaced))) permanentRedirect(`/product/${replaced}`);
    const moved = (legacy as Record<string, string>)[slug];
    if (moved && (await getProduct(moved))) permanentRedirect(`/product/${moved}`);
    // A removed product: send shoppers (and Google) to its closest department, or a search as a last resort.
    const category = closestCategory(slug);
    if (category) permanentRedirect(category);
    notFound();
  }
  const [complements, sameDept] = await Promise.all([
    getComplements(product),
    product.categoryId ? listProducts(undefined, product.categoryId, 12) : Promise.resolve([]),
  ]);
  // Internal links for shoppers and crawlers: related products in the same department, plus the gift guides.
  const related = sameDept.filter((p) => p.slug !== product.slug).slice(0, 8);
  const department = DEPARTMENTS.find((d) => d.id && d.id === product.categoryId);
  const media: MediaItem[] = product.images.map((src, i) => ({ kind: "image", src, alt: `${product.title}, image ${i + 1}` }));

  // Structured data so search engines and AI shopping agents can read price and stock without scraping the UI.
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.title,
    description: (product.summary || (product.description ?? "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 500)) || undefined,
    url: `${SITE_URL}/product/${product.slug}`,
    brand: { "@type": "Brand", name: "Rizzova" },
    sku: product.variants[0]?.sku,
    mpn: product.variants[0]?.sku,
    // One Offer per variant (merchant listings need a real price, not a price range), each with the fields Merchant Center checks.
    offers: product.variants.map((v) => ({
      "@type": "Offer",
      url: `${SITE_URL}/product/${product.slug}`,
      sku: v.sku,
      price: (v.priceCents / 100).toFixed(2),
      priceCurrency: product.currency,
      priceValidUntil: "2027-12-31",
      itemCondition: "https://schema.org/NewCondition",
      availability: v.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      seller: { "@type": "Organization", name: "Rizzova", url: SITE_URL },
      // Matches lib/shipping.ts and the refunds policy: free to AU/US, A$5 to the UAE, 2–3 weeks; no change-of-mind returns.
      shippingDetails: (["AU", "US", "AE"] as const).map((country) => ({
        "@type": "OfferShippingDetails",
        shippingDestination: { "@type": "DefinedRegion", addressCountry: country },
        shippingRate: { "@type": "MonetaryAmount", value: country === "AE" ? 5 : 0, currency: "AUD" },
        deliveryTime: {
          "@type": "ShippingDeliveryTime",
          handlingTime: { "@type": "QuantitativeValue", minValue: 1, maxValue: 3, unitCode: "DAY" },
          transitTime: { "@type": "QuantitativeValue", minValue: 14, maxValue: 21, unitCode: "DAY" },
        },
      })),
      hasMerchantReturnPolicy: {
        "@type": "MerchantReturnPolicy",
        applicableCountry: ["AU", "US", "AE"],
        returnPolicyCategory: "https://schema.org/MerchantReturnNotPermitted",
        url: `${SITE_URL}/refunds`,
      },
    })),
  };

  return (
    <article className="container-x grid grid-cols-[minmax(0,1fr)] gap-8 pt-6" aria-labelledby="product-title">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      {/* Own grid so the sticky buy box stops at the end of this row and never slides over the sections below. */}
      <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
      <div className="min-w-0 space-y-6">
        <MediaGallery media={media} title={product.title} seed={product.id} category={product.category} isSample={product.isSample} />
        <div className="hidden lg:block"><SpecPanel specs={product.specs} /></div>
      </div>
      <div className="min-w-0 space-y-5 lg:sticky lg:top-24 lg:self-start">
        <header>
          {product.isSample && (
            <p className="mb-2 inline-block rounded-[var(--radius-chip)] border border-[var(--color-warn)]/60 px-2.5 py-0.5 font-[family-name:var(--font-mono)] text-xs text-[var(--color-warn)]">
              Sample product, not for sale
            </p>
          )}
          <h1 id="product-title" className="text-balance font-[family-name:var(--font-display)] text-2xl font-bold leading-tight sm:text-3xl">{product.title}</h1>
          {product.supplierRating != null && product.supplierRating > 0 && (
            <p className="mt-2 flex flex-wrap items-center gap-2 text-sm text-[var(--color-muted)]">
              <span aria-hidden className="tracking-tight text-[var(--color-accent)]">{"★".repeat(Math.round(product.supplierRating))}{"☆".repeat(5 - Math.round(product.supplierRating))}</span>
              <span>
                <b className="text-[var(--color-fg)]">{product.supplierRating.toFixed(1)}</b> from our supplier&rsquo;s buyers
                {product.supplierOrders ? ` · ${product.supplierOrders >= 1000 ? `${Math.floor(product.supplierOrders / 1000)}k+` : `${product.supplierOrders}+`} sold` : ""}
              </span>
            </p>
          )}
          {product.fastAu ? (
            <p className="mt-3 inline-block rounded-[var(--radius-chip)] bg-[#c9a14a] px-3 py-1 text-sm font-bold text-[#241534]">
              ⚡ Fast delivery from our Australian warehouse: 2–7 business days (Australia only)
            </p>
          ) : product.shipCountries && product.shipCountries.length > 0 && product.shipCountries.length < 3 && (
            <p className="mt-3 inline-block rounded-[var(--radius-chip)] bg-[var(--color-olive)] px-3 py-1 text-sm font-semibold text-[#f7f2e8]">
              Ships to {product.shipCountries.map((c) => ({ AU: "Australia", US: "the United States", AE: "the UAE" })[c] ?? c).join(" and ")} only
            </p>
          )}
          {product.personalised && (
            <p className="mt-3 rounded-[var(--radius-chip)] bg-[#f3ead8] px-3 py-2 text-sm font-semibold text-[#241534]">
              📸 Personalised gift: after checkout you&apos;ll upload your photo on the order confirmation page (or reply to your receipt email with it).
            </p>
          )}
          {product.isSample && product.description && <p className="mt-3 text-[var(--color-muted)]">{product.description}</p>}
        </header>
        <ProductExperience product={product} complements={complements} />
        {/* Phones: name, price and Add to cart come before the specifications. */}
        <div className="lg:hidden"><SpecPanel specs={product.specs} /></div>
      </div>
      </div>
      {product.description && !product.isSample && (
        // Supplier HTML (sanitised by the ingestion Worker) is long and image-heavy: full width, folded, images kept to a sensible size.
        <details className="glass group rounded-[var(--radius-panel)] p-5 sm:p-6">
          <summary className="flex cursor-pointer list-none items-center justify-between font-[family-name:var(--font-display)] text-xl font-semibold">
            Product description
            <span className="text-sm font-[family-name:var(--font-sans)] font-semibold text-[var(--color-accent-ink)] underline underline-offset-4 group-open:hidden">Read more</span>
            <span className="hidden text-sm font-[family-name:var(--font-sans)] font-semibold underline underline-offset-4 group-open:inline">Show less</span>
          </summary>
          <div
            className="mt-4 max-w-3xl text-[var(--color-muted)] [&_*]:!bg-transparent [&_*]:!font-[family-name:var(--font-sans)] [&_*]:!text-inherit [&_img]:mx-auto [&_img]:my-3 [&_img]:!h-auto [&_img]:max-h-[420px] [&_img]:!w-auto [&_img]:max-w-full [&_img]:rounded-xl [&_img]:object-contain"
            dangerouslySetInnerHTML={{ __html: asHtml(product.description) }}
          />
        </details>
      )}
      {related.length > 0 && (
        <section className="space-y-4" aria-label="You might also like">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-[family-name:var(--font-display)] text-2xl font-bold">You might also like</h2>
            {department && <Link href={department.href} className="text-sm font-semibold underline underline-offset-4">More in {department.name}</Link>}
          </div>
          <ProductGrid products={related} label="Related products" />
        </section>
      )}
      <nav aria-label="Gift guides" className="space-y-3">
        <h2 className="font-[family-name:var(--font-display)] text-xl font-bold">Shop gift guides</h2>
        <div className="flex flex-wrap gap-2">
          {COLLECTIONS.map((c) => (
            <Link key={c.slug} href={`/gifts/${c.slug}`} className="rounded-full border border-[var(--color-line,rgba(0,0,0,.12))] bg-white px-4 py-2 text-sm font-semibold hover:border-[var(--color-accent)]">
              {c.emoji} {c.name}
            </Link>
          ))}
        </div>
      </nav>
    </article>
  );
}

/** Approved Rizz AI copy is plain text with blank-line paragraphs; supplier copy is already (sanitised) HTML. */
function asHtml(text: string): string {
  if (/<[a-z][\s\S]*>/i.test(text)) return text;
  const esc = (v: string) => v.replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[ch]!);
  return text.split(/\n{2,}/).map((para) => `<p>${esc(para.trim()).replace(/\n/g, "<br>")}</p>`).join("");
}
