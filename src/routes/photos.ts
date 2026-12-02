import { Hono } from "hono";
import type { Env } from "../env";
import { alertOwner } from "../lib/alert";
import { now } from "../lib/util";
import { requireAdmin } from "./admin";

/**
 * Personalised gifts: after paying, the customer uploads their photo on the order page.
 * The order is identified by its id plus the Stripe session id from the success URL (both unguessable).
 * Photos are stored in KV (max 8 MB, kept 90 days) and the owner is emailed a private console link.
 * Orders with personalised items are never auto-placed: the owner sends the photo to the supplier.
 */
export const photos = new Hono<{ Bindings: Env }>();

const MAX_BYTES = 8 * 1024 * 1024;
const TYPES = ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"];

async function personalisedItems(env: Env, orderId: string, sessionId: string) {
  const order = await env.DB.prepare(`SELECT id FROM orders WHERE id = ? AND stripe_session_id = ?`).bind(orderId, sessionId).first();
  if (!order) return null;
  const { results } = await env.DB.prepare(
    `SELECT oi.id, oi.title FROM order_items oi JOIN product_variants v ON v.id = oi.variant_id
     JOIN products p ON p.id = v.product_id WHERE oi.order_id = ? AND p.personalised = 1`,
  ).bind(orderId).all<{ id: number; title: string }>();
  return results;
}

/** GET /api/photos/:orderId?session_id=... → which items need a photo, and whether each has one. */
photos.get("/:orderId", async (c) => {
  const items = await personalisedItems(c.env, c.req.param("orderId"), c.req.query("session_id") ?? "");
  if (!items) return c.json({ items: [] });
  const out = await Promise.all(items.map(async (i) => ({ id: i.id, title: i.title, uploaded: !!(await c.env.KV.get(`photo:${i.id}`, "stream")) })));
  return c.json({ items: out });
});

/** POST /api/photos/:orderId (multipart: session_id, item_id, photo, note) */
photos.post("/:orderId", async (c) => {
  const orderId = c.req.param("orderId");
  const form = await c.req.formData().catch(() => null);
  if (!form) return c.json({ error: "Bad upload" }, 400);
  const items = await personalisedItems(c.env, orderId, String(form.get("session_id") ?? ""));
  const item = items?.find((i) => String(i.id) === String(form.get("item_id")));
  if (!item) return c.json({ error: "Order not found" }, 404);
  const file = form.get("photo") as unknown as File | string | null;
  if (!file || typeof file === "string" || !file.size) return c.json({ error: "Please choose a photo." }, 400);
  if (file.size > MAX_BYTES) return c.json({ error: "Photo is over 8 MB. Please choose a smaller one." }, 400);
  if (!TYPES.includes(file.type)) return c.json({ error: "Please upload a JPG, PNG, WEBP or HEIC photo." }, 400);
  const note = String(form.get("note") ?? "").replace(/[\r\n\t]+/g, " ").slice(0, 300);
  await c.env.KV.put(`photo:${item.id}`, await file.arrayBuffer(), {
    expirationTtl: 90 * 86400,
    metadata: { type: file.type, orderId, title: item.title, note, at: now() },
  });
  c.executionCtx.waitUntil(alertOwner(c.env, `Photo uploaded: order ${orderId.slice(0, 8).toUpperCase()}`,
    `The customer uploaded their photo for "${item.title}".\n${note ? `Their note: ${note}\n` : ""}\nView / download: https://rizzova-edge.rizzdigital.workers.dev/console/photo/${item.id}\n\nThis order is NOT placed automatically. Order it on AliExpress and send the photo to the seller in AliExpress chat.\n`));
  return c.json({ ok: true });
});

/** GET /console/photo/:itemId (admin only): the uploaded photo. */
export const photoConsole = new Hono<{ Bindings: Env }>();
photoConsole.get("/photo/:itemId", requireAdmin, async (c) => {
  const r = await c.env.KV.getWithMetadata<{ type: string }>(`photo:${c.req.param("itemId")}`, "arrayBuffer");
  if (!r.value) return c.text("No photo (not uploaded yet, or older than 90 days).", 404);
  return new Response(r.value, { headers: { "content-type": r.metadata?.type ?? "image/jpeg", "content-disposition": `inline; filename="order-photo-${c.req.param("itemId")}"`, "cache-control": "private, no-store" } });
});
