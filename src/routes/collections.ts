import { Hono } from "hono";
import type { Env } from "../env";

/**
 * GET /api/collections/:slug -> { slug, name, slugs: [...] }
 * Gift-guide collections built from rules (price, department, title words), so new products join automatically.
 */
export const collections = new Hono<{ Bindings: Env }>();

const like = (words: string[]) => `(${words.map((w) => `lower(p.title) LIKE '%${w}%'`).join(" OR ")})`;

/**
 * Fixed rules only (no user input reaches the SQL). Rebuilt 28 Dec 2026 for the Beauty & Vanity Accessories range,
 * by department: 5 jewellery, 9 vanity & storage, 10 on-the-go, 11 sleep & spa, 12 hair, 13 bags, 14 scarves, 16 decor.
 */
export const COLLECTIONS: Record<string, { name: string; where: string }> = {
  "new-year-new-you": { name: "New Year reset", where: `p.category_id IN (9, 11) OR (p.category_id = 12 AND ${like(["brush", "curl", "scrunch", "hair tie"])}) OR (p.category_id = 10 AND ${like(["organi", "toiletry", "cosmetic", "makeup"])})` },
  "valentines-gifts": { name: "Valentine's gifts", where: `p.category_id = 5 AND ${like(["heart", "pearl", "couple", "necklace", "zircon", "bracelet"])} OR ${like(["satin pillow", "jewelry box", "jewellery box"])}` },
  "gifts-for-her": { name: "Gifts for her", where: "p.category_id IN (5, 11, 13, 14, 16) OR p.category_id IN (9, 10) AND p.min_price_cents <= 4000" },
  "gifts-for-mum": { name: "Gifts for mum", where: `p.category_id IN (11, 14) OR p.category_id = 5 AND ${like(["pearl", "mother", "mom", "zircon", "pendant", "flower"])} OR ${like(["jewelry box", "jewelry storage", "jewelry tray"])}` },
  "gifts-under-15": { name: "Gifts under A$15", where: "p.min_price_cents BETWEEN 500 AND 1500 AND p.category_id IN (5, 9, 10, 11, 12, 13, 14, 16)" },
  "travel-beauty": { name: "Travel beauty", where: "p.category_id = 10" },
};

/**
 * Gift Finder quiz: GET /api/collections/finder?who=her&budget=25&vibe=cosy -> { slugs }.
 * Only fixed rule fragments reach the SQL; unknown answers are ignored.
 */
const WHO: Record<string, string> = {
  her: "p.category_id IN (5, 9, 10, 11, 12, 13, 14, 16)",
  mum: "p.category_id IN (5, 9, 11, 14, 16)",
  friend: "p.category_id IN (5, 10, 12, 13)",
  teen: "p.category_id IN (5, 12, 13)",
  me: "p.category_id IN (5, 9, 10, 11, 12, 13, 14, 16)",
};
const VIBE: Record<string, string> = {
  sparkly: `p.category_id = 5 AND ${like(["zircon", "rhinestone", "crystal", "pearl", "cz ", "sparkl"])}`,
  minimal: `p.category_id = 5 AND ${like(["minimalist", "simple", "stainless", "chain", "hoop", "stud"])} OR p.category_id = 13`,
  cosy: "p.category_id IN (11, 14)",
  organised: "p.category_id = 9",
  hair: "p.category_id = 12",
  travel: "p.category_id = 10",
};
collections.get("/finder", async (c) => {
  const who = WHO[c.req.query("who") ?? ""];
  const vibe = VIBE[c.req.query("vibe") ?? ""];
  const max = Math.min(Math.max((Number(c.req.query("budget")) || 80) * 100, 1000), 8000); // budget in A$
  const parts = [`p.min_price_cents <= ${max}`];
  if (who) parts.push(`(${who})`);
  const base = `SELECT p.slug FROM products p WHERE p.status = 'active' AND p.total_stock > 0 AND p.feature_image_id IS NOT NULL AND `;
  const order = ` ORDER BY COALESCE(p.supplier_orders, 0) DESC, p.created_at DESC LIMIT 12`;
  // Best match uses every answer; if the vibe leaves too few, fall back to who + budget.
  let { results } = await c.env.DB.prepare(base + [...parts, ...(vibe ? [`(${vibe})`] : [])].join(" AND ") + order).all<{ slug: string }>();
  if (results.length < 4) results = (await c.env.DB.prepare(base + parts.join(" AND ") + order).all<{ slug: string }>()).results;
  return c.json({ slugs: results.map((r) => r.slug) }, 200, { "cache-control": "public, max-age=300" });
});

collections.get("/:slug", async (c) => {
  const col = COLLECTIONS[c.req.param("slug")];
  if (!col) return c.json({ error: "Not found" }, 404);
  const { results } = await c.env.DB.prepare(
    `SELECT p.slug FROM products p
     WHERE p.status = 'active' AND p.total_stock > 0 AND p.feature_image_id IS NOT NULL AND (${col.where})
     ORDER BY COALESCE(p.supplier_orders, 0) DESC, p.created_at DESC LIMIT 48`,
  ).all<{ slug: string }>();
  return c.json({ slug: c.req.param("slug"), name: col.name, slugs: results.map((r) => r.slug) });
});
