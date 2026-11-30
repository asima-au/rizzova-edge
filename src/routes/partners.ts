import { Hono } from "hono";
import type { Env } from "../env";
import { alertOwner } from "../lib/alert";
import { now } from "../lib/util";

/**
 * Creator programme. POST /api/partners/apply stores an application and emails the owner.
 * Approving (console) creates the creator's own Stripe promotion code: buyers get 10% off,
 * the creator earns COMMISSION_PCT of each paid order that used it (tracked from the Stripe webhook).
 */
export const partners = new Hono<{ Bindings: Env }>();

export const COMMISSION_PCT = 15;
const clip = (v: unknown, n: number) => String(v ?? "").replace(/[\r\n\t]+/g, " ").trim().slice(0, n);

partners.post("/apply", async (c) => {
  const b = await c.req.json<Record<string, unknown>>().catch(() => ({} as Record<string, unknown>));
  if (b.website) return c.json({ ok: true }); // honeypot: bots fill every field
  const name = clip(b.name, 80), email = clip(b.email, 120).toLowerCase(), handle = clip(b.handle, 120);
  const platform = clip(b.platform, 30), followers = clip(b.followers, 30), niche = clip(b.niche, 120), note = clip(b.note, 600);
  if (!name || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || !handle) return c.json({ error: "Please add your name, email and profile link." }, 400);
  const recent = await c.env.DB.prepare(`SELECT COUNT(*) n FROM creators WHERE email = ? AND created_at > ?`).bind(email, now() - 86_400_000).first<{ n: number }>();
  if ((recent?.n ?? 0) > 2) return c.json({ ok: true });
  await c.env.DB.prepare(
    `INSERT INTO creators (name, email, handle, platform, followers, niche, note, status, commission_pct, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?, ?)`,
  ).bind(name, email, handle, platform, followers, niche, note, COMMISSION_PCT, now(), now()).run();
  c.executionCtx.waitUntil(alertOwner(c.env, `New creator application: ${name}`,
    `${name} applied to the Rizzova creator programme.\n\nProfile: ${handle} (${platform}, ${followers} followers)\nNiche: ${niche}\nEmail: ${email}\n\n${note}\n\nReview and approve: https://rizzova-edge.rizzdigital.workers.dev/console/creators\n`));
  return c.json({ ok: true });
});
