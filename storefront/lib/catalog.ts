import "server-only";
import { friendlyOptions } from "./option-names";
import type { Product, Spec, Variant } from "./types";

/**
 * Catalogue access for server components.
 * - RIZZOVA_API_URL set: reads the rizzova-edge Worker (the real store).
 * - Otherwise preview mode: reads the public product feed of the current rizzova.com shop
 *   (WooCommerce Store API, read-only), falling back to a small labelled sample catalogue.
 *   Preview mode never takes orders.
 */
const API = process.env.RIZZOVA_API_URL?.replace(/\/$/, "") ?? "";
const REVALIDATE_SECONDS = 60;

interface ApiListItem { slug: string }
interface ApiList { items: ApiListItem[]; nextCursor: string | null }
interface ApiVariant {
  id: number; sku: string; price_cents: number; compare_at_price_cents: number | null; stock_qty: number; attributes: Record<string, string>;
}
interface ApiDetail {
  id: number; slug: string; title: string; description: string | null; summary?: string | null; ship_countries?: string | null; category_id?: number | null; supplier_rating?: number | null; supplier_orders?: number | null; fast_au?: number | null; personalised?: number | null; currency: string;
  variants: ApiVariant[]; images: { url: string; variantId: number | null; feature: boolean }[];
}

function specsFromVariants(variants: Variant[]): Spec[] {
  const options = new Map<string, Set<string>>();
  for (const v of variants) for (const [k, val] of Object.entries(v.attributes)) {
    const set = options.get(k) ?? new Set<string>();
    set.add(val);
    options.set(k, set);
  }
  const specs: Spec[] = [...options.entries()].map(([label, vals]) => ({ group: "Options", label, value: [...vals].join(", ") }));
  specs.push({ group: "Fulfilment", label: "Dispatch", value: "Ships from our supplier's warehouse" });
  specs.push({ group: "Fulfilment", label: "Tracking", value: "Tracking number emailed once dispatched" });
  return specs;
}

function fromApi(d: ApiDetail): Product {
  const photos = new Map(d.images.flatMap((i) => (i.variantId === null ? [] : [[i.variantId, i.url] as const])));
  const variants: Variant[] = friendlyOptions(d.variants.map((v) => ({
    id: v.id, sku: v.sku, priceCents: v.price_cents, compareAtCents: v.compare_at_price_cents, stock: v.stock_qty, attributes: v.attributes, image: photos.get(v.id),
  })));
  return {
    id: d.id, slug: d.slug, title: d.title, description: d.description, summary: d.summary ?? null, shipCountries: d.ship_countries ? d.ship_countries.split(",") : [], currency: d.currency, category: "", categoryId: d.category_id ?? null, supplierRating: d.supplier_rating ?? null, supplierOrders: d.supplier_orders ?? null, fastAu: !!d.fast_au, personalised: !!d.personalised,
    images: (d.images.some((i) => i.variantId === null) ? d.images.filter((i) => i.variantId === null) : d.images).map((i) => i.url), variants, specs: specsFromVariants(variants), isSample: false,
  };
}

async function api<T>(path: string): Promise<T | null> {
  try {
    const res = await fetch(`${API}${path}`, { next: { revalidate: REVALIDATE_SECONDS } });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export async function listProducts(query?: string, categoryId?: number, limit?: number): Promise<Product[]> {
  if (!API) return filterPreview(await previewCatalogue(), query);
  const qs = new URLSearchParams({ limit: String(limit ?? (categoryId ? 60 : 24)) });
  if (query) qs.set("q", query);
  if (categoryId) qs.set("category", String(categoryId));
  const list = await api<ApiList>(`/api/products?${qs.toString()}`);
  if (!list) return [];
  // A department page shows its whole department; the API returns at most 60 a page.
  const all = [...list.items];
  let cursor = categoryId && !limit ? list.nextCursor : null;
  for (let page = 0; cursor && page < 4; page++) {
    qs.set("cursor", cursor);
    const more = await api<ApiList>(`/api/products?${qs.toString()}`);
    all.push(...(more?.items ?? []));
    cursor = more?.nextCursor ?? null;
  }
  const details = await Promise.all(all.map((i) => api<ApiDetail>(`/api/products/${encodeURIComponent(i.slug)}`)));
  return details.filter((d): d is ApiDetail => d !== null).map(fromApi);
}

/** Products in a gift-guide collection (rules live in the backend), in its order. */
export async function getCollectionProducts(slug: string): Promise<Product[]> {
  if (!API) return [];
  const col = await api<{ slugs: string[] }>(`/api/collections/${encodeURIComponent(slug)}`);
  if (!col) return [];
  const items = await Promise.all(col.slugs.map((s) => getProductOrNull(s)));
  return items.filter((p): p is Product => p !== null);
}

/** Gift Finder quiz results (answers are fixed choices; the backend ignores anything else). */
export async function getFinderProducts(answers: { who?: string; budget?: string; vibe?: string }): Promise<Product[]> {
  if (!API) return [];
  const qs = new URLSearchParams(Object.entries(answers).filter(([, v]) => v) as [string, string][]);
  const res = await api<{ slugs: string[] }>(`/api/collections/finder?${qs.toString()}`);
  if (!res) return [];
  const items = await Promise.all(res.slugs.map((s) => getProductOrNull(s)));
  return items.filter((p): p is Product => p !== null);
}

/** New address for a sold-out product that was replaced, if any. */
export async function movedSlug(slug: string): Promise<string | null> {
  if (!API) return null;
  return (await api<{ slug: string }>(`/api/products/${encodeURIComponent(slug)}/moved`))?.slug ?? null;
}

/**
 * A product, or null only when the store really says it does not exist (404).
 * Any other failure (timeout, 5xx, rate limit) is retried once and then thrown, so the page errors out
 * temporarily instead of being served as "not found" with noindex or a redirect, which Google would record.
 */
export async function getProductOrNull(slug: string): Promise<Product | null> {
  try { return await getProduct(slug); } catch { return null; }
}

export async function getProduct(slug: string): Promise<Product | null> {
  if (!API) return (await previewCatalogue()).find((p) => p.slug === slug) ?? null;
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const res = await fetch(`${API}/api/products/${encodeURIComponent(slug)}`, { next: { revalidate: REVALIDATE_SECONDS } });
      if (res.status === 404) return null;
      if (res.ok) return fromApi((await res.json()) as ApiDetail);
    } catch {
      /* retry */
    }
    await new Promise((r) => setTimeout(r, 300 * (attempt + 1)));
  }
  throw new Error(`Store API unavailable for product ${slug}`);
}

/** Up to `limit` in-stock products to offer alongside `product` (same department, similar price or less). */
export async function getComplements(product: Product, limit = 3): Promise<Product[]> {
  const pool = await listProducts(undefined, product.categoryId ?? undefined, product.categoryId ? 24 : 10);
  const price = (p: Product) => Math.min(...p.variants.filter((v) => v.stock > 0).map((v) => v.priceCents));
  // Add-ons should cost about the same as the item or less, and differ from product to product.
  const ceiling = Math.max(2500, (product.variants[0]?.priceCents ?? 0) * 1.2);
  const fits = pool.filter((p) => p.id !== product.id && p.images.length > 0 && price(p) <= ceiling);
  const start = fits.length ? product.id % fits.length : 0;
  return [...fits.slice(start), ...fits.slice(0, start)].slice(0, limit);
}

export const isSampleMode = (): boolean => !API;

// ─────────────── Sample catalogue (preview only, never sold) ───────────────
function v(id: number, sku: string, price: number, stock: number, attributes: Record<string, string>, compareAt: number | null = null): Variant {
  return { id, sku, priceCents: price, compareAtCents: compareAt, stock, attributes };
}
function sample(id: number, slug: string, title: string, category: string, description: string, variants: Variant[], extra: Spec[] = []): Product {
  return { id, slug, title, description, currency: "AUD", category, images: [], variants, specs: [...extra, ...specsFromVariants(variants)], isSample: true };
}

const SAMPLE: Product[] = [
  sample(1, "sample-insulated-tumbler", "Insulated Tumbler 40oz", "home", "Double-wall stainless steel tumbler with handle and straw.", [
    v(101, "SMP-101", 3499, 24, { Colour: "Graphite" }, 4499), v(102, "SMP-102", 3499, 3, { Colour: "Sand" }, 4499), v(103, "SMP-103", 3499, 0, { Colour: "Sage" }, 4499),
  ], [{ group: "Build", label: "Capacity", value: "1.2 L (40 oz)" }, { group: "Build", label: "Material", value: "18/8 stainless steel" }]),
  sample(2, "sample-pet-seat-cover", "Waterproof Pet Seat Cover", "pets", "Quilted, non-slip cover that protects recliners and sofas.", [
    v(201, "SMP-201", 3299, 15, { Size: "Single" }), v(202, "SMP-202", 4299, 9, { Size: "Double" }),
  ], [{ group: "Build", label: "Backing", value: "Non-slip silicone dots" }]),
  sample(3, "sample-squeeze-toy", "Soft Squeeze Toy", "kids", "Slow-rise stress toy, a good classroom prize or party favour.", [
    v(301, "SMP-301", 1299, 40, { Colour: "Peach" }), v(302, "SMP-302", 1299, 2, { Colour: "Mint" }),
  ]),
  sample(4, "sample-led-desk-lamp", "LED Desk Lamp with Wireless Charger", "tech", "Dimmable lamp with a 10W charging pad in the base.", [
    v(401, "SMP-401", 5999, 12, { Finish: "Black" }, 7999), v(402, "SMP-402", 5999, 7, { Finish: "White" }, 7999),
  ], [{ group: "Power", label: "Charging pad", value: "10 W Qi" }, { group: "Power", label: "Input", value: "USB-C, 18 W adapter" }]),
  sample(5, "sample-linen-tote", "Everyday Linen Tote", "fashion", "Structured tote with an inner zip pocket.", [
    v(501, "SMP-501", 2899, 30, { Colour: "Natural" }), v(502, "SMP-502", 2899, 18, { Colour: "Black" }),
  ]),
  sample(6, "sample-cable-organiser", "Magnetic Cable Organiser (6 pack)", "tech", "Keeps charging cables tidy on desks and bedside tables.", [
    v(601, "SMP-601", 1499, 60, { Colour: "Grey" }),
  ]),
  sample(7, "sample-ceramic-planter", "Ceramic Planter Set", "home", "Three matte planters with drainage holes and trays.", [
    v(701, "SMP-701", 3999, 6, { Size: "Set of 3" }),
  ]),
  sample(8, "sample-pet-water-bottle", "Portable Pet Water Bottle", "pets", "Leak-proof bottle with fold-out drinking bowl.", [
    v(801, "SMP-801", 1999, 22, { Capacity: "350 ml" }), v(802, "SMP-802", 2299, 11, { Capacity: "550 ml" }),
  ]),
];

function filterPreview(all: Product[], query?: string): Product[] {
  const q = query?.trim().toLowerCase();
  return q ? all.filter((p) => `${p.title} ${p.category}`.toLowerCase().includes(q)) : all;
}

// ─────────────── Preview feed: the live rizzova.com WooCommerce catalogue (read-only) ───────────────
const PREVIEW_FEED = "https://rizzova.com/wp-json/wc/store/v1/products";

interface WooProduct {
  id: number; slug: string; name: string; short_description: string; is_in_stock: boolean;
  prices: { price: string; regular_price: string; currency_code: string; currency_minor_unit: number };
  images: { src: string; alt: string }[];
  categories: { name: string }[];
}

const ENTITIES: Record<string, string> = { "&amp;": "&", "&#8211;": "–", "&#8212;": "—", "&#8217;": "’", "&#8216;": "‘", "&#8220;": "“", "&#8221;": "”", "&quot;": "\"", "&#039;": "'", "&nbsp;": " " };
const decode = (s: string): string => s.replace(/&#?\w+;/g, (m) => ENTITIES[m] ?? m);
const stripTags = (s: string): string => decode(s.replace(/<[^>]*>/g, " ")).replace(/\s+/g, " ").trim();

function fromWoo(w: WooProduct): Product | null {
  const scale = 10 ** (2 - w.prices.currency_minor_unit);
  const price = Math.round(Number(w.prices.price) * scale);
  const regular = Math.round(Number(w.prices.regular_price) * scale);
  if (!price || w.images.length === 0) return null;
  // One purchasable line per product in preview. Stock counts are not public, so in-stock items are not given a fake count.
  const variant: Variant = { id: w.id, sku: `RZ-${w.id}`, priceCents: price, compareAtCents: regular > price ? regular : null, stock: w.is_in_stock ? 99 : 0, attributes: {} };
  const category = decode(w.categories[0]?.name ?? "");
  return {
    id: w.id, slug: w.slug, title: decode(w.name), description: stripTags(w.short_description) || null, currency: w.prices.currency_code,
    category, images: w.images.map((i) => i.src), variants: [variant],
    specs: [{ group: "Details", label: "Category", value: category || "Rizzova" }, ...specsFromVariants([variant]).filter((s) => s.group === "Fulfilment")],
    isSample: false,
  };
}

// Feed caching. The rizzova.com feed takes 7-10 s, so pages never wait on it after the first load:
// 1. per-isolate memory (instant), 2. a KV snapshot on Cloudflare (fast, shared by all isolates),
// refreshed in the background when older than 15 minutes.
const PREVIEW_TTL_MS = 15 * 60 * 1000;
const SNAPSHOT_KEY = "preview:feed:v1";
let memory: { at: number; data: Product[] } | null = null;
let inflight: Promise<Product[]> | null = null;

interface KvLike {
  get(key: string, type: "json"): Promise<unknown>;
  put(key: string, value: string): Promise<void>;
}
interface CfContextLike { env: { STATIC?: KvLike }; ctx: { waitUntil(p: Promise<unknown>): void } }

async function cloudflareContext(): Promise<CfContextLike | null> {
  try {
    const mod = await import("@opennextjs/cloudflare");
    return (await mod.getCloudflareContext({ async: true })) as unknown as CfContextLike;
  } catch {
    return null; // plain `next start` / `next dev`
  }
}

function refresh(kv: KvLike | undefined): Promise<Product[]> {
  inflight ??= loadPreviewFeed().then(async (data) => {
    if (!data[0]?.isSample) {
      memory = { at: Date.now(), data };
      if (kv) await kv.put(SNAPSHOT_KEY, JSON.stringify({ at: memory.at, data })).catch(() => undefined);
    }
    return data;
  }).finally(() => { inflight = null; });
  return inflight;
}

async function previewCatalogue(): Promise<Product[]> {
  const fresh = (at: number) => Date.now() - at < PREVIEW_TTL_MS;
  if (memory && fresh(memory.at)) return memory.data;
  const cf = await cloudflareContext();
  const kv = cf?.env.STATIC;
  if (!memory && kv) {
    const snap = (await kv.get(SNAPSHOT_KEY, "json").catch(() => null)) as { at: number; data: Product[] } | null;
    if (snap?.data?.length) memory = snap;
  }
  if (memory) {
    if (!fresh(memory.at)) {
      const job = refresh(kv);
      if (cf) cf.ctx.waitUntil(job);
    }
    return memory.data; // serve the snapshot now, even if a refresh is running
  }
  return refresh(kv);
}

async function loadPreviewFeed(): Promise<Product[]> {
  try {
    const pages = await Promise.all([1, 2, 3].map(async (page) => {
      const res = await fetch(`${PREVIEW_FEED}?per_page=100&page=${page}&orderby=popularity`, { next: { revalidate: 900 } });
      return res.ok ? ((await res.json()) as WooProduct[]) : [];
    }));
    const products = pages.flat().map(fromWoo).filter((p): p is Product => p !== null);
    return products.length > 0 ? products : SAMPLE;
  } catch {
    return SAMPLE;
  }
}

/** Where preview data came from, for the banner. */
export async function previewSource(): Promise<"rizzova.com" | "sample" | null> {
  if (API) return null;
  const all = await previewCatalogue();
  return all[0]?.isSample ? "sample" : "rizzova.com";
}

/** Every live product slug, for the sitemap (follows the API's cursor pages). */
export async function allProductSlugs(): Promise<string[]> {
  if (!API) return [];
  const slugs: string[] = [];
  let cursor: string | null = null;
  for (let page = 0; page < 40; page++) {
    const qs = new URLSearchParams({ limit: "50" });
    if (cursor) qs.set("cursor", cursor);
    let list = await api<ApiList>(`/api/products?${qs.toString()}`);
    if (!list) { await new Promise((r) => setTimeout(r, 400)); list = await api<ApiList>(`/api/products?${qs.toString()}`); }
    if (!list) break;
    slugs.push(...list.items.map((i) => i.slug));
    cursor = list.nextCursor;
    if (!cursor) break;
  }
  return slugs;
}

export interface CatalogueLink { slug: string; title: string; priceFrom: number | null }

/** Every live product as a light link (title + slug), optionally limited to one department; follows the API's cursor pages. */
export async function productLinks(categoryId?: number): Promise<CatalogueLink[]> {
  if (!API) return [];
  const out: CatalogueLink[] = [];
  let cursor: string | null = null;
  for (let page = 0; page < 40; page++) {
    const qs = new URLSearchParams({ limit: "60" });
    if (categoryId) qs.set("category", String(categoryId));
    if (cursor) qs.set("cursor", cursor);
    type Item = { slug: string; title?: string; priceFrom?: number | null };
    let list = await api<{ items: Item[]; nextCursor: string | null }>(`/api/products?${qs.toString()}`);
    if (!list) { await new Promise((r) => setTimeout(r, 400)); list = await api<{ items: Item[]; nextCursor: string | null }>(`/api/products?${qs.toString()}`); }
    if (!list) break;
    out.push(...list.items.map((i) => ({ slug: i.slug, title: i.title ?? i.slug, priceFrom: i.priceFrom ?? null })));
    cursor = list.nextCursor;
    if (!cursor) break;
  }
  return out;
}
