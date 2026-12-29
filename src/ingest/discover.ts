import type { Env } from "../env";
import { callBusiness } from "../aliexpress/client";
import { getDsProduct } from "../aliexpress/dropshipper";
import { now } from "../lib/util";

/**
 * Nightly product discovery: promo feeds -> ae_candidates -> vetting -> import_queue.
 *
 * Field names for ds.feed.itemids.get, the rating fields of ds.product.get and ds.freight.query
 * were not confirmed with the console's API test tool, so parsing is defensive and every check
 * fails closed: a candidate with no readable rating or delivery cost is rejected with a reason,
 * never imported. Check `GET /admin/candidates?status=rejected` after the first run.
 */

export const num = (v: unknown): number | null => {
  const n = typeof v === "number" ? v : typeof v === "string" ? Number(v.replace(/[^\d.]/g, "")) : NaN;
  return Number.isFinite(n) && String(v).trim() !== "" ? n : null;
};

/** Every value under `key` anywhere in a nested payload (AliExpress nesting varies by API). */
function findAll(node: unknown, key: string, out: unknown[] = []): unknown[] {
  if (Array.isArray(node)) for (const v of node) findAll(v, key, out);
  else if (node && typeof node === "object") {
    for (const [k, v] of Object.entries(node)) {
      if (k === key) out.push(v);
      findAll(v, key, out);
    }
  }
  return out;
}
export const first = (node: unknown, keys: string[]): unknown => {
  for (const k of keys) {
    const hit = findAll(node, k).find((v) => v !== undefined && v !== null && v !== "");
    if (hit !== undefined) return hit;
  }
  return undefined;
};

/** Product ids in a feed response: product_id fields, or a plain list of numeric ids. */
export function feedProductIds(payload: unknown): string[] {
  const ids = new Set<string>();
  const add = (v: unknown) => {
    if (Array.isArray(v)) return v.forEach(add);
    const s = String(v ?? "").trim();
    if (/^\d{10,20}$/.test(s)) ids.add(s);
  };
  for (const k of ["product_id", "productId", "product_ids", "item_id", "itemId", "number", "products"]) findAll(payload, k).forEach(add);
  return [...ids];
}

const settings = (env: Env) => ({
  feeds: (env.DISCOVERY_FEEDS ?? "").split(",").map((s) => s.trim()).filter(Boolean),
  perFeed: Math.min(Number(env.DISCOVERY_PER_FEED) || 50, 200),
  minRating: Number(env.DISCOVERY_MIN_RATING) || 4.8,
  minStoreRating: Number(env.DISCOVERY_MIN_STORE_RATING) || 4.6,
  minOrders: Number(env.DISCOVERY_MIN_ORDERS) || 100,
  maxShipCents: Number(env.DISCOVERY_MAX_SHIP_CENTS) || 300,
  countries: (env.DISCOVERY_COUNTRIES || "AU,US,AE").split(",").map((s) => s.trim()).filter(Boolean),
  dailyLimit: Number(env.DISCOVERY_DAILY_LIMIT) || 10,
  autoImport: env.AUTO_IMPORT === "on",
  maxPriceCents: Number(env.DISCOVERY_MAX_PRICE_CENTS) || 6000,
});

/**
 * Owner rule (20 Nov 2026): no risky or high-value items that make returns a headache.
 * Weapons and hunting gear, footwear and sized clothing, higher-value electronics, batteries and cosmetics are skipped.
 */
const BLOCKED = /\b(glucose|glucometer|blood|diabetes|thermometer|syringe|rifle|gun|pistol|airsoft|hunting|knife|knives|dagger|sword|taser|crossbow|ammo|scope|shoes?|boots?|sneakers?|heels|sandals?|dress|jeans|pants|trousers|shirt|jacket|coat|lingerie|bra|amplifier|dac|headphones?|earbuds|speaker|camera|drone|projector|smart ?watch|tablet|laptop|power ?bank|battery|batteries|lithium|vape|e-?cig|supplement|medicine|tattoo)\b/i;

/** Australian beauty and chemical law (AICIS, TGA): no liquids, creams, gels, polishes, ingestibles, therapy claims or mains-powered beauty devices. */
const CHEMICAL = /\b(perfume|fragrance|cologne|cosmetics?|makeup|serum|cream|lotion|oil|shampoo|conditioner|gel|polish|lacquer|spray|mist|essence|toner|cleanser|soap|balm|lipstick|lip ?gloss|mascara|foundation|blush|powder|eyeshadow|concealer|primer|dye|bleach|whitening|glue|adhesive|wax|keratin|collagen|biotin|vitamin|capsules?|gummies|sunscreen|deodorant|acne|wrinkle|anti-?aging|slimming|cellulite|hair growth|therapy|red light|led mask|laser|ipl|steamer|straightener|hair dryer|110v|220v|\d+ ?(ml|g|oz))\b/i;
/** Store theme (Beauty & Vanity Accessories). A product must match THEME and not OFF_THEME, or it is rejected as off-theme. */
const THEME = /\b(handbag|purse|wallet|card holder|crossbody|clutch|coin pouch|scarf|scarves|shawl|bandana|sunglasses|glasses case|glasses chain|trinket|ring dish|photo frame|vase|gift set|curler|curlers|eyelash|eyebrow|brow|spoolie|cuticle|pumice|foot file|blackhead|scrubber|cotton pads?|makeup remover|rollers?|hair stick|bun maker|bow|ribbon|hair|scrunchies?|bonnet|claw|clips?|barrettes?|headbands?|combs?|brush(es)?|jewel(le)?ry|earrings?|necklaces?|bracelets?|pendants?|anklets?|finger rings?|organi[sz]ers?|makeup|cosmetic|toiletry|vanity|mirrors?|trays?|eye ?mask|sleep mask|satin|silk|pillowcases?|shower cap|loofah|sponges?|puffs?|tweezers?|gua sha|face rollers?|bath|spa|nail (file|clipper)s?|travel (bag|pouch|case|organi[sz]er))\b/i;
const OFF_THEME = /\b(esd|lamp|coffee|ice cube|bath mat|planter|vase for home|head pins?|findings|eyebrow pen|eyebrow pencil|stockings|tights|snoring|noise cancelling|spiritual|piercing|princess|barber|cape|led|strip lights?|crucible|resin|crimp|mouse|tarot|fortune|polishing|grinding|mr\.? ?green|allergenicity|trading card|card case|replacement parts?|vacuum|compatible|men|mens|men.s|unisex|anime|kawaii|cosplay|plush|blind box|hip.?hop|demon|skull|marker|markers|paint|schoolbag|backpacks?|anti-?static|blind spot|shower head|cleaning brush|scrubbing board|pcb|brooch|enamel pin|lapel|badge|hanger|drying rack|organza|bulk|100 ?pcs|electronics|repair|car|auto|truck|motor|bike|bicycle|tool ?(kit|box|bag)s?|power tools?|woodworking|screw|screwdriver|seed|seedling|greenhouse|umbrella|pliers|loupe|toilet|lavatory|ribbons|dolls?|hatsune|miku|fufu|pok[eé]mon|sanrio|hello kitty|kuromi|cinnamoroll|disney|marvel|labubu|premade fans|eyelash extensions|ring sizer|sizer|mandrel|wire brush|rust|nightgown|pajamas?|grabber|baseball cap|garage|garden|kitchen|dish|laundry|pet|dog|cat|baby|toddler|kids?|children|toy|game|console|phone|usb|cable|desk|office|camping|fishing|sports?|fitness|gym|yoga|wall mount|furniture|sofa|mattress|bead(s|ed)? (spacer|loose)|loose beads?|diy|watch(es)?|lashes?|eyelash extension|wig|dental|teeth|razor|shav\w*|trimmers?|electric|apron|keyboard|motorcycle|disposable|key (organi[sz]er|chain|case)|keychain|punk|gothic|hip hop|choker|925|sterling|personali[sz]ed|custom( name)?|name necklace|miffy|hello kitty|sanrio|kuromi|cinnamoroll|disney|pokemon|marvel|labubu|stitch|snoopy|barbie)\b/i;
const ACCESSORY = /\b(bags?|organi[sz]ers?|storage|holders?|cases?|pouch|brush(es)?|sponges?|puffs?|racks?|trays?|boxes|box|stands?)\b/i;

/** Cron step: pull feed ids, store unseen ones, queue them for vetting. */
export async function discoverFromFeeds(env: Env, token: string): Promise<{ found: number; queued: number }> {
  const s = settings(env);
  const t = now();
  let found = 0;
  const fresh: string[] = [];
  for (const feed of s.feeds) {
    // Page through the feed with search_id (pages of up to 200) so each night reaches past the products already seen.
    // "feed name|600" reads that feed deeper than DISCOVERY_PER_FEED.
    const [feedName, depth] = feed.split("|");
    const limit = Number(depth) || s.perFeed;
    const ids: string[] = [];
    let searchId: string | undefined;
    try {
      while (ids.length < limit) {
        const payload = await callBusiness(env, "aliexpress.ds.feed.itemids.get", token, {
          feed_name: feedName, page_size: Math.min(200, limit - ids.length), ...(searchId ? { search_id: searchId } : {}),
        });
        const page = feedProductIds(payload).filter((id) => !ids.includes(id));
        ids.push(...page);
        const next = (payload?.result?.search_id ?? payload?.search_id) as string | undefined;
        if (!page.length || !next || next === searchId) break;
        searchId = next;
      }
    } catch (err) {
      console.error("feed", feed, (err as Error).message);
      if (!ids.length) continue;
    }
    found += ids.length;
    for (let i = 0; i < ids.length; i += 50) {
      const res = await env.DB.batch(
        ids.slice(i, i + 50).map((id) =>
          env.DB.prepare(`INSERT OR IGNORE INTO ae_candidates (aliexpress_product_id, feed, status, found_at, updated_at) VALUES (?, ?, 'new', ?, ?)`).bind(id, feedName, t, t),
        ),
      );
      res.forEach((r, j) => { if (r.meta.changes > 0) fresh.push(ids[i + j]!); });
    }
  }
  // New candidates stay 'new'; the 15-minute cron vets them gradually (see jobs.ts) to respect AliExpress's call limit.
  return { found, queued: fresh.length };
}

/**
 * Best sellers for one keyword: aliexpress.ds.text.search sorted by orders, two pages of 50.
 * New product ids go into ae_candidates (feed "search: <keyword>") and are vetted like feed products.
 */
export async function discoverFromSearch(env: Env, token: string, keyword: string): Promise<{ found: number; queued: number }> {
  const t = now();
  const ids: string[] = [];
  for (const pageIndex of [1, 2]) {
    // AliExpress sometimes answers NGSELECTION_SEARCH_ERROR; retry with simpler parameter sets.
    // One attempt per page: retries with other formats only multiplied calls while AliExpress refused searches.
    const attempts: Record<string, string | number>[] = [
      { keyWord: keyword, local: "en_US", countryCode: env.AE_SHIP_TO_COUNTRY, currency: env.STORE_CURRENCY, sortBy: "orders,desc", pageSize: 50, pageIndex },
    ];
    let page: string[] = [];
    for (const [n, params] of attempts.entries()) {
      const payload = await callBusiness(env, "aliexpress.ds.text.search", token, params);
      page = feedProductIds(payload);
      console.log("search attempt", keyword, n, page.length, page.length ? "" : JSON.stringify(payload).slice(0, 200));
      if (page.length) break;
    }
    ids.push(...page.filter((id) => !ids.includes(id)));
    if (page.length < 50) break;
  }
  const fresh: string[] = [];
  const feed = `search: ${keyword}`.slice(0, 80);
  for (let i = 0; i < ids.length; i += 50) {
    const res = await env.DB.batch(
      ids.slice(i, i + 50).map((id) =>
        env.DB.prepare(`INSERT OR IGNORE INTO ae_candidates (aliexpress_product_id, feed, status, found_at, updated_at) VALUES (?, ?, 'new', ?, ?)`).bind(id, feed, t, t),
      ),
    );
    res.forEach((r, j) => { if (r.meta.changes > 0) fresh.push(ids[i + j]!); });
  }
  for (let i = 0; i < fresh.length; i += 100) {
    await env.JOBS.sendBatch(fresh.slice(i, i + 100).map((id) => ({ body: { type: "vet-candidate" as const, aeProductId: id } })));
  }
  return { found: ids.length, queued: fresh.length };
}

/** Keywords searched every night (DISCOVERY_KEYWORDS), one queued job each. */
export const discoveryKeywords = (env: Env) => (env.DISCOVERY_KEYWORDS ?? "").split(",").map((k) => k.trim()).filter(Boolean);

/** Cheapest delivery to one country, in store-currency cents; null when not deliverable or unreadable. */
async function cheapestShippingCents(env: Env, token: string, aeProductId: string, skuId: string | undefined, country: string): Promise<number | null> {
  const payload = await callBusiness(env, "aliexpress.ds.freight.query", token, {
    queryDeliveryReq: JSON.stringify({
      productId: Number(aeProductId), selectedSkuId: skuId, quantity: 1, shipToCountry: country,
      currency: env.STORE_CURRENCY, language: "en_US", locale: "en_US",
    }),
  });
  const options = findAll(payload, "delivery_option_d_t_o").flat() as Record<string, unknown>[];
  let best: number | null = null;
  for (const o of options) {
    if (!o || typeof o !== "object") continue;
    const free = o.free_shipping === true || String(o.free_shipping) === "true";
    // Despite its name, shipping_fee_cent holds the amount in currency units ("12.60" = A$12.60), as seen on 18 Nov 2026.
    const amount = num(o.shipping_fee_cent) ?? num(o.shipping_fee);
    const cents = free ? 0 : amount === null ? null : Math.round(amount * 100);
    if (cents !== null && (best === null || cents < best)) best = cents;
  }
  return best;
}

/** Queue step: rating, order volume and delivery checks for one candidate; imports it when it passes. */
export async function vetCandidate(env: Env, token: string, aeProductId: string): Promise<void> {
  const s = settings(env);
  const ds = await getDsProduct(env, token, aeProductId);
  const rating = num(first(ds, ["avg_evaluation_rating", "evaluation_rating"]));
  const orders = num(first(ds, ["sales_count", "order_count"]));
  const storeRatings = ["item_as_described_rating", "communication_rating", "shipping_speed_rating"]
    .map((k) => num(first(ds, [k]))).filter((v): v is number => v !== null);
  const skuId = first(ds, ["sku_id"]);

  const reasons: string[] = [];
  const title = String(first(ds, ["subject"]) ?? "");
  const blocked = title.match(BLOCKED);
  if (blocked) reasons.push(`blocked type: ${blocked[0].toLowerCase()}`);
  if (title && (!THEME.test(title) || OFF_THEME.test(title))) reasons.push("off-theme");
  const chem = title.match(CHEMICAL);
  // "makeup bag", "cosmetic organiser" and brush sets are accessories, not cosmetics; anything with a chemical word is rejected.
  if (chem && !(/^(makeup|cosmetics?)$/i.test(chem[0]) && ACCESSORY.test(title) && !title.match(new RegExp(CHEMICAL.source.replace("cosmetics?|makeup|", ""), "i")))) reasons.push(`beauty-law block: ${chem[0].toLowerCase()}`);
  // Retail is cost x PRICE_MARKUP; compare the cheapest variant's retail with the cap.
  const costs = findAll(ds, "offer_sale_price").map(num).filter((v): v is number => v !== null);
  const retailCents = costs.length ? Math.round(Math.min(...costs) * 100 * (Number(env.PRICE_MARKUP) || 2)) : null;
  if (retailCents === null) reasons.push("no price");
  else if (retailCents > s.maxPriceCents) reasons.push(`retail about A$${(retailCents / 100).toFixed(0)} is over the A$${s.maxPriceCents / 100} cap`);
  if (rating === null) reasons.push("no rating");
  else if (rating < s.minRating) reasons.push(`rating ${rating}`);
  if (orders === null) reasons.push("no order count");
  else if (orders < s.minOrders) reasons.push(`${orders} orders`);
  if (storeRatings.some((r) => r < s.minStoreRating)) reasons.push(`store ratings ${storeRatings.join("/")}`);

  // Delivery: Australia is required; the US and UAE are optional. A product is sold only to the
  // countries it reaches within the cost limit (checkout enforces products.ship_countries).
  const shipping: Record<string, number | null> = {};
  const reachable: string[] = [];
  if (reasons.length === 0) {
    for (const c of s.countries) {
      shipping[c] = await cheapestShippingCents(env, token, aeProductId, skuId === undefined ? undefined : String(skuId), c).catch(() => null);
      if (shipping[c] !== null && shipping[c]! <= s.maxShipCents) reachable.push(c);
    }
    if (!reachable.includes("AU")) {
      reasons.push(shipping.AU === null || shipping.AU === undefined ? "no delivery to AU" : `AU delivery ${shipping.AU}c`);
    }
  }

  const passed = reasons.length === 0;
  let status = passed ? "passed" : "rejected";
  if (passed && s.autoImport) {
    const since = now() - 24 * 3600_000;
    const today = await env.DB.prepare(`SELECT COUNT(*) AS n FROM ae_candidates WHERE status = 'imported' AND updated_at > ?`).bind(since).first<{ n: number }>();
    if ((today?.n ?? 0) < s.dailyLimit) {
      await env.DB.prepare(`INSERT OR IGNORE INTO import_queue (aliexpress_product_id, requested_at) VALUES (?, ?)`).bind(aeProductId, now()).run();
      await env.JOBS.send({ type: "ingest-product", aeProductId });
      status = "imported";
    }
  }
  await env.DB.prepare(
    `UPDATE ae_candidates SET status = ?, rating = ?, orders = ?, shipping_json = ?, ship_countries = ?, reason = ?, title = ?, retail_cents = ?, updated_at = ? WHERE aliexpress_product_id = ?`,
  ).bind(status, rating, orders, JSON.stringify(shipping), reachable.length ? reachable.join(",") : null, reasons.join("; ") || null, title.slice(0, 300) || null, retailCents, now(), aeProductId).run();
}
