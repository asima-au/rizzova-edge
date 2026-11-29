import { Hono } from "hono";
import type { Env } from "../env";
import { imageUrl } from "../ingest/images";
import { safeEqual } from "../lib/util";

/**
 * Feeds the daily Pinterest automation (Make scenario "Rizzova - Daily Pinterest pins").
 * GET  /api/pins/next?key=...&n=10 -> next live products never pinned (best sellers first), marked as pinned.
 * POST /api/pins/log?key=...       -> stores the last Make reply in KV (diagnostics only).
 * Protected by the PINS_KEY secret so nobody else can consume the queue.
 */
export const pins = new Hono<{ Bindings: Env }>();

const authorised = (key: string | undefined, env: Env) => !!env.PINS_KEY && safeEqual(key ?? "", env.PINS_KEY);

pins.get("/next", async (c) => {
  if (!authorised(c.req.query("key"), c.env)) return c.json({ error: "Forbidden" }, 403);
  const n = Math.min(Math.max(Number(c.req.query("n")) || 10, 1), 25);
  const site = c.env.PUBLIC_SITE_URL.replace(/\/$/, "");
  const { results } = await c.env.DB.prepare(
    `SELECT p.id, p.slug, COALESCE(pc.title, p.title) AS title, COALESCE(NULLIF(pc.summary, ''), '') AS summary, p.min_price_cents, p.feature_image_id
     FROM products p LEFT JOIN product_copy pc ON pc.product_id = p.id AND pc.status = 'approved'
     WHERE p.status = 'active' AND p.total_stock > 0 AND p.feature_image_id IS NOT NULL AND p.pinned_at IS NULL
     ORDER BY COALESCE(p.supplier_orders, 0) DESC, p.id DESC LIMIT ?`,
  ).bind(n).all<{ id: number; slug: string; title: string; summary: string; min_price_cents: number; feature_image_id: string }>();
  if (results.length) {
    await c.env.DB.prepare(`UPDATE products SET pinned_at = ? WHERE id IN (${results.map(() => "?").join(",")})`)
      .bind(Date.now(), ...results.map((r) => r.id)).run();
  }
  const items = results.map((r) => {
    const price = `A$${(r.min_price_cents / 100).toFixed(2)}`;
    return {
      title: r.title.slice(0, 100),
      description: `${r.summary ? r.summary + " " : ""}${price} with free tracked delivery to Australia and the US. A gift idea from Rizzova. #giftideas #christmasgifts`.slice(0, 500),
      link: `${site}/product/${r.slug}?utm_source=pinterest&utm_medium=social&utm_campaign=daily_pins`,
      image: imageUrl(c.env, r.feature_image_id),
    };
  });
  return c.json({ count: items.length, items });
});

pins.post("/log", async (c) => {
  if (!authorised(c.req.query("key"), c.env)) return c.json({ error: "Forbidden" }, 403);
  await c.env.KV.put("make_log", (await c.req.text()).slice(0, 100000), { expirationTtl: 86400 });
  return c.json({ ok: true });
});
