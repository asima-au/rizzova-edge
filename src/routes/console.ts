import { Hono } from "hono";
import { setCookie } from "hono/cookie";
import type { Env } from "../env";
import { now, safeEqual } from "../lib/util";
import { requireAdmin, ADMIN_COOKIE } from "./admin";
import { alertOwner } from "../lib/alert";

/** Owner console: sign in once with the admin password, then use buttons instead of hand-edited links. */
export const consoleApp = new Hono<{ Bindings: Env }>();

export const page = (body: string) => `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Rizzova admin</title>
<style>body{font-family:system-ui,sans-serif;max-width:440px;margin:48px auto;padding:0 16px;background:#faf8fc;color:#241534}
h1{font-size:22px}a.b,button{display:block;width:100%;box-sizing:border-box;margin:10px 0;padding:14px;border:0;border-radius:10px;
background:#4b2a7b;color:#fff;font-size:16px;text-align:center;text-decoration:none;cursor:pointer}
input{width:100%;box-sizing:border-box;padding:12px;font-size:16px;border:1px solid #bbb;border-radius:10px}
.err{color:#b00020}p{line-height:1.5}</style></head><body>${body}</body></html>`;

consoleApp.get("/", (c) => c.html(page(`<h1>Rizzova admin</h1>
${c.req.query("e") ? `<p class="err">That password didn't match. Try again.</p>` : ""}
<form method="post"><p>Admin password (the ADMIN_TOKEN you saved in Cloudflare):</p>
<input type="password" name="password" autocomplete="current-password" required autofocus>
<button type="submit">Sign in</button></form>`)));

consoleApp.post("/", async (c) => {
  const form = await c.req.parseBody();
  const password = String(form.password ?? "");
  if (!c.env.ADMIN_TOKEN || !password || !safeEqual(password, c.env.ADMIN_TOKEN)) return c.redirect("/console?e=1", 303);
  setCookie(c, ADMIN_COOKIE, password, { httpOnly: true, secure: true, sameSite: "Lax", path: "/", maxAge: 7 * 86400 });
  return c.redirect("/console/home", 303);
});

consoleApp.get("/home", requireAdmin, (c) => c.html(page(`<h1>Rizzova admin</h1>
<p>Signed in for 7 days on this browser.</p>
<a class="b" href="/oauth/aliexpress/start">1. Connect AliExpress</a>
<a class="b" href="/oauth/aliexpress/health">2. Check the AliExpress connection</a>
<a class="b" href="/admin/discovery/run">3. Import products now</a>
<a class="b" href="/admin/candidates">4. See import results</a>
<a class="b" href="/console/dashboard" style="background:#c9a14a;color:#241534">Master dashboard</a>
<a class="b" href="/console/outreach">Backlink outreach (Fridays)</a>
<a class="b" href="/console/creators">Creators (codes &amp; commission)</a>
<form method="post" action="/console/test-alert"><button type="submit">Send me a test alert email</button></form>
<a class="b" href="/console/suggestions">New product suggestions (approve before they go live)</a>
<a class="b" href="/console/titles">Review new product titles (Rizz AI)</a>
<a class="b" href="/admin/stripe/status">Check Stripe payments (test or live)</a>
<form method="post" action="/admin/stripe/setup"><button type="submit">Connect Stripe payments (run after changing the key)</button></form>
<form method="post" action="/console/legacy/match"><button type="submit">Find my old Hostinger products on AliExpress</button></form>
<form method="post" action="/console/legacy/import"><button type="submit">Add the matched old products to the store</button></form>
<a class="b" href="/console/legacy">See old-product matching results</a>
<form method="post" action="/console/add"><p><b>Add products you picked:</b> paste AliExpress product links, one per line.</p>
<textarea name="links" rows="5" style="width:100%;box-sizing:border-box;font-size:14px;border:1px solid #bbb;border-radius:10px;padding:10px"
placeholder="https://www.aliexpress.com/item/1005008783400471.html"></textarea>
<button type="submit">Add these products</button></form>
<a class="b" href="${c.env.PUBLIC_SITE_URL}">Open the store</a>`)));

/** Owner-picked products: pull the ids out of pasted AliExpress links and queue them for import. */
consoleApp.post("/add", requireAdmin, async (c) => {
  const form = await c.req.parseBody();
  const text = String(form.links ?? "");
  const ids = [...new Set([...text.matchAll(/(?:item\/|productIds=|^|\s)(\d{12,20})(?:\.html|\b)/gm)].map((m) => m[1]!))].slice(0, 50);
  if (ids.length === 0) {
    return c.html(page(`<h1>No products found</h1><p>Paste links that look like aliexpress.com/item/1005….html</p><a class="b" href="/console/home">Back</a>`));
  }
  const t = now();
  await c.env.DB.batch(ids.map((id) => c.env.DB.prepare(`INSERT OR IGNORE INTO import_queue (aliexpress_product_id, requested_at) VALUES (?, ?)`).bind(id, t)));
  await c.env.JOBS.sendBatch(ids.map((id) => ({ body: { type: "ingest-product" as const, aeProductId: id } })));
  return c.html(page(`<h1>Adding ${ids.length} product${ids.length > 1 ? "s" : ""}</h1>
<p>They appear on the store within a few minutes: ${ids.join(", ")}</p>
<a class="b" href="${c.env.PUBLIC_SITE_URL}">Open the store</a><a class="b" href="/console/home">Back</a>`));
});

/** Queue every old product not yet matched (Halloween items skipped: out of season). */
consoleApp.post("/legacy/match", requireAdmin, async (c) => {
  const { results } = await c.env.DB.prepare(`SELECT wc_id FROM legacy_products WHERE status = 'new' AND halloween = 0`).all<{ wc_id: number }>();
  for (let i = 0; i < results.length; i += 100) {
    await c.env.JOBS.sendBatch(results.slice(i, i + 100).map((r) => ({ body: { type: "match-legacy" as const, wcId: r.wc_id } })));
  }
  return c.html(page(`<h1>Matching ${results.length} products</h1><p>This runs in the background and takes about 10–20 minutes.</p>
<a class="b" href="/console/legacy">See results</a><a class="b" href="/console/home">Back</a>`));
});

consoleApp.post("/legacy/import", requireAdmin, async (c) => {
  const { results } = await c.env.DB.prepare(`SELECT wc_id, ae_product_id FROM legacy_products WHERE status = 'matched'`).all<{ wc_id: number; ae_product_id: string }>();
  const t = now();
  for (let i = 0; i < results.length; i += 50) {
    const chunk = results.slice(i, i + 50);
    await c.env.DB.batch(chunk.flatMap((r) => [
      c.env.DB.prepare(`INSERT OR IGNORE INTO import_queue (aliexpress_product_id, requested_at) VALUES (?, ?)`).bind(r.ae_product_id, t),
      c.env.DB.prepare(`UPDATE legacy_products SET status = 'imported', updated_at = ? WHERE wc_id = ?`).bind(t, r.wc_id),
    ]));
    await c.env.JOBS.sendBatch(chunk.map((r) => ({ body: { type: "ingest-product" as const, aeProductId: r.ae_product_id } })));
  }
  return c.html(page(`<h1>Adding ${results.length} products</h1><p>They appear on the store within a few minutes.</p>
<a class="b" href="${c.env.PUBLIC_SITE_URL}">Open the store</a><a class="b" href="/console/home">Back</a>`));
});

consoleApp.get("/legacy", requireAdmin, async (c) => {
  const { results: counts } = await c.env.DB.prepare(`SELECT status, COUNT(*) AS n FROM legacy_products GROUP BY status`).all<{ status: string; n: number }>();
  const { results: rows } = await c.env.DB.prepare(`SELECT title, status, ae_product_id, note FROM legacy_products WHERE status <> 'new' ORDER BY updated_at DESC LIMIT 300`).all<{ title: string; status: string; ae_product_id: string | null; note: string | null }>();
  const esc = (s: string) => s.replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[ch]!);
  return c.html(page(`<h1>Old products</h1><p>${counts.map((r) => `${r.status}: <b>${r.n}</b>`).join(" · ")}</p>
<ul style="padding-left:18px">${rows.map((r) => `<li><b>${r.status}</b> – ${esc(r.title)}${r.ae_product_id ? ` – <a href="https://www.aliexpress.com/item/${r.ae_product_id}.html" target="_blank" rel="noopener">AliExpress</a>` : ""}<br><small>${esc(r.note ?? "")}</small></li>`).join("")}</ul>
<a class="b" href="/console/home">Back</a>`));
});

/** Rizz AI drafts (product_copy): original vs new title, editable, approve or reject. Only approved copy shows on the store. */
consoleApp.get("/titles", requireAdmin, async (c) => {
  const { results } = await c.env.DB.prepare(
    `SELECT pc.product_id AS id, p.title AS original, pc.title, pc.summary FROM product_copy pc JOIN products p ON p.id = pc.product_id
     WHERE pc.status = 'draft' ORDER BY pc.updated_at DESC LIMIT 100`,
  ).all<{ id: number; original: string; title: string; summary: string | null }>();
  const { results: counts } = await c.env.DB.prepare(`SELECT status, COUNT(*) AS n FROM product_copy GROUP BY status`).all<{ status: string; n: number }>();
  const esc = (v: string) => v.replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[ch]!);
  const rows = results.map((r) => `<li style="margin:0 0 18px;padding:12px;border:1px solid #ddd;border-radius:12px;background:#fff">
<small style="color:#6b5d7d">Was: ${esc(r.original)}</small>
<input name="title_${r.id}" value="${esc(r.title)}" maxlength="120" style="margin-top:6px">
${r.summary ? `<small>${esc(r.summary)}</small>` : ""}
<p style="margin:8px 0 0"><label><input type="radio" name="do_${r.id}" value="approve" checked style="width:auto"> Approve</label>
&nbsp; <label><input type="radio" name="do_${r.id}" value="reject" style="width:auto"> Reject</label>
&nbsp; <label><input type="radio" name="do_${r.id}" value="later" style="width:auto"> Later</label></p></li>`).join("");
  return c.html(page(`<h1>New product titles</h1>
<p>${counts.map((r) => `${r.status}: <b>${r.n}</b>`).join(" · ") || "No drafts yet."} Rizz AI writes 25 more every 6 hours.</p>
${results.length ? `<form method="post"><p>Edit any title, then save. Approved titles and descriptions replace the AliExpress ones on the store.</p><ul style="padding:0;list-style:none">${rows}</ul><button type="submit">Save</button></form>` : "<p>Nothing waiting for review.</p>"}
<a class="b" href="/console/home">Back</a>`));
});

consoleApp.post("/titles", requireAdmin, async (c) => {
  const form = await c.req.parseBody();
  const t = now();
  const stmts: D1PreparedStatement[] = [];
  for (const [key, value] of Object.entries(form)) {
    const m = key.match(/^do_(\d+)$/);
    if (!m || value === "later") continue;
    const id = Number(m[1]);
    const title = String(form[`title_${id}`] ?? "").trim().slice(0, 120);
    if (value === "approve" && title) {
      stmts.push(c.env.DB.prepare(`UPDATE product_copy SET title = ?, status = 'approved', updated_at = ? WHERE product_id = ? AND status = 'draft'`).bind(title, t, id));
    } else if (value === "reject") {
      stmts.push(c.env.DB.prepare(`UPDATE product_copy SET status = 'rejected', updated_at = ? WHERE product_id = ? AND status = 'draft'`).bind(t, id));
    }
  }
  const res = stmts.length ? await c.env.DB.batch(stmts) : [];
  const changed = res.reduce((n, r) => n + (r.meta.changes ?? 0), 0);
  return c.html(page(`<h1>Saved</h1><p>${changed} product${changed === 1 ? "" : "s"} updated. Approved titles show on the store within a few minutes.</p>
<a class="b" href="/console/titles">Review more</a><a class="b" href="/console/home">Back</a>`));
});

/** Products that passed the nightly checks wait here; nothing is imported until the owner approves it. */
consoleApp.get("/suggestions", requireAdmin, async (c) => {
  const { results } = await c.env.DB.prepare(
    `SELECT aliexpress_product_id AS id, feed, rating, orders FROM ae_candidates WHERE status = 'passed' ORDER BY updated_at DESC LIMIT 100`,
  ).all<{ id: string; feed: string | null; rating: number | null; orders: number | null }>();
  const rows = results.map((r) => `<li style="margin:0 0 12px;padding:12px;border:1px solid #ddd;border-radius:12px;background:#fff">
<a href="https://www.aliexpress.com/item/${r.id}.html" target="_blank" rel="noopener">View on AliExpress</a>
<small> · ${r.rating ?? "?"}★ · ${r.orders ?? "?"} orders · ${r.feed ?? ""}</small>
<p style="margin:8px 0 0"><label><input type="radio" name="do_${r.id}" value="add" style="width:auto"> Add to store</label>
&nbsp; <label><input type="radio" name="do_${r.id}" value="skip" style="width:auto"> Skip</label>
&nbsp; <label><input type="radio" name="do_${r.id}" value="later" checked style="width:auto"> Later</label></p></li>`).join("");
  return c.html(page(`<h1>Product suggestions</h1>
<p>These passed the checks (4.7★+, low delivery cost, under A$${(Number(c.env.DISCOVERY_MAX_PRICE_CENTS) || 6000) / 100}, no risky types). Nothing goes live until you add it.</p>
<form method="post" action="/console/search"><p><b>Find best sellers:</b> keywords separated by commas. The top 100 by orders for each are checked against your rules and appear here.</p>
<input name="keywords" placeholder="christmas gift, pet bed, kids puzzle" required><button type="submit">Search AliExpress</button></form>
${results.length ? `<form method="post"><ul style="padding:0;list-style:none">${rows}</ul><button type="submit">Save</button></form>` : "<p>No suggestions waiting.</p>"}
<a class="b" href="/console/home">Back</a>`));
});

consoleApp.post("/suggestions", requireAdmin, async (c) => {
  const form = await c.req.parseBody();
  const t = now();
  const add: string[] = [];
  const stmts: D1PreparedStatement[] = [];
  for (const [key, value] of Object.entries(form)) {
    const m = key.match(/^do_(\d{6,20})$/);
    if (!m) continue;
    if (value === "add") {
      add.push(m[1]!);
      stmts.push(c.env.DB.prepare(`INSERT OR IGNORE INTO import_queue (aliexpress_product_id, requested_at) VALUES (?, ?)`).bind(m[1], t));
      stmts.push(c.env.DB.prepare(`UPDATE ae_candidates SET status = 'imported', updated_at = ? WHERE aliexpress_product_id = ?`).bind(t, m[1]));
    } else if (value === "skip") {
      stmts.push(c.env.DB.prepare(`UPDATE ae_candidates SET status = 'rejected', reason = 'skipped by owner', updated_at = ? WHERE aliexpress_product_id = ?`).bind(t, m[1]));
    }
  }
  if (stmts.length) await c.env.DB.batch(stmts);
  if (add.length) await c.env.JOBS.sendBatch(add.map((id) => ({ body: { type: "ingest-product" as const, aeProductId: id } })));
  return c.html(page(`<h1>Saved</h1><p>${add.length} product${add.length === 1 ? "" : "s"} being added; they appear on the store within a few minutes.</p>
<a class="b" href="/console/suggestions">Back to suggestions</a><a class="b" href="/console/home">Home</a>`));
});

consoleApp.post("/test-alert", requireAdmin, async (c) => {
  if (!c.env.ALERT_EMAIL || !c.env.ALERT_TO) return c.html(page(`<h1>Alerts not set up</h1><p>The alert email address is missing.</p><a class="b" href="/console/home">Back</a>`));
  await alertOwner(c.env, "Rizzova test alert", "This is a test. Urgent store alerts (new paid orders, failed supplier orders) will arrive like this.\n\nMaster dashboard: https://rizzova-edge.rizzdigital.workers.dev/console/dashboard\n");
  return c.html(page(`<h1>Test alert sent</h1><p>Check your inbox (and spam folder) for "Rizzova test alert" from alerts@rizzova.com.</p><a class="b" href="/console/home">Back</a>`));
});

/** Queue a best-seller search per keyword; results are vetted and land on /console/suggestions. */
consoleApp.post("/search", requireAdmin, async (c) => {
  const form = await c.req.parseBody();
  const keywords = String(form.keywords ?? "").split(",").map((k) => k.trim().slice(0, 60)).filter(Boolean).slice(0, 20);
  if (keywords.length) await c.env.JOBS.sendBatch(keywords.map((keyword) => ({ body: { type: "search-discovery" as const, keyword } })));
  return c.html(page(`<h1>Searching ${keywords.length} keyword${keywords.length === 1 ? "" : "s"}</h1>
<p>Checking the top 100 best sellers for each. Products that pass your rules appear under suggestions in about 20–40 minutes.</p>
<a class="b" href="/console/suggestions">Suggestions</a><a class="b" href="/console/home">Home</a>`));
});

const esc = (v: unknown) => String(v ?? "").replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[ch]!);

/** Backlink outreach tracker. Claude's weekly routine adds prospects and Gmail drafts; the owner sends them and ticks them off here. */
consoleApp.get("/outreach", requireAdmin, async (c) => {
  const { results } = await c.env.DB.prepare(
    `SELECT id, target_url, site, kind, score, contact, matched_url, pitch, status, found_at, sent_at FROM outreach
     ORDER BY CASE status WHEN 'drafted' THEN 0 WHEN 'sent' THEN 1 WHEN 'followed_up' THEN 2 ELSE 3 END, found_at DESC LIMIT 200`,
  ).all<Record<string, any>>();
  const count = (s: string) => results.filter((r) => r.status === s).length;
  const rows = results.map((r) => `<li style="background:#fff;border-radius:12px;padding:12px;margin:10px 0;list-style:none">
<b>${esc(r.site || r.target_url)}</b> <small>· ${esc(r.kind)} · fit ${esc(r.score)}/10 · <b>${esc(r.status)}</b></small><br>
<a href="${esc(r.target_url)}" target="_blank" rel="noopener">Their article</a> · Pitching: <a href="${esc(r.matched_url)}" target="_blank" rel="noopener">${esc(String(r.matched_url ?? "").replace("https://rizzova.com", ""))}</a><br>
<small>To: ${esc(r.contact)}</small>
<details><summary>Pitch</summary><p style="white-space:pre-wrap">${esc(r.pitch)}</p></details>
<form method="post" style="display:flex;gap:6px;flex-wrap:wrap"><input type="hidden" name="id" value="${r.id}">
${["sent", "replied", "linked", "dead"].map((s) => `<button name="status" value="${s}" style="width:auto;display:inline-block;padding:8px 12px;font-size:14px;margin:4px 0">${s === "sent" ? "Mark sent" : s === "dead" ? "Skip" : s.charAt(0).toUpperCase() + s.slice(1)}</button>`).join("")}</form></li>`).join("");
  return c.html(page(`<h1>Backlink outreach</h1>
<p>Every Friday: open Gmail drafts, read each pitch, press Send, then tap <b>Mark sent</b> here. Follow-ups are drafted for you after 5 days.</p>
<p><b>${count("drafted")}</b> to send · <b>${count("sent") + count("followed_up")}</b> waiting for reply · <b>${count("linked")}</b> links won</p>
<ul style="padding:0">${rows || "<p>No prospects yet. The weekly routine adds them on Wednesdays.</p>"}</ul>
<a class="b" href="/console/home">Back</a>`).replace("max-width:440px", "max-width:720px"));
});

consoleApp.post("/outreach", requireAdmin, async (c) => {
  const form = await c.req.parseBody();
  const status = String(form.status ?? "");
  if (["sent", "replied", "linked", "dead"].includes(status)) {
    await c.env.DB.prepare(`UPDATE outreach SET status = ?, sent_at = CASE WHEN ? = 'sent' THEN ? ELSE sent_at END, updated_at = ? WHERE id = ?`)
      .bind(status, status, now(), now(), Number(form.id)).run();
  }
  return c.redirect("/console/outreach", 303);
});

/** Creator programme: approve applicants (creates their Stripe code) and see sales and commission per creator. */
consoleApp.get("/creators", requireAdmin, async (c) => {
  const { results } = await c.env.DB.prepare(
    `SELECT cr.*, (SELECT COUNT(*) FROM orders o WHERE o.promo_code_id = cr.stripe_promo_id AND o.status IN ('paid','fulfilling','shipped','delivered')) AS sales,
            (SELECT COALESCE(SUM(o.total_cents),0) FROM orders o WHERE o.promo_code_id = cr.stripe_promo_id AND o.status IN ('paid','fulfilling','shipped','delivered')) AS revenue
     FROM creators cr ORDER BY CASE cr.status WHEN 'pending' THEN 0 WHEN 'approved' THEN 1 ELSE 2 END, cr.created_at DESC LIMIT 200`,
  ).all<Record<string, any>>();
  const money = (cents: number) => `A$${(cents / 100).toFixed(2)}`;
  const rows = results.map((r) => `<li style="background:#fff;border-radius:12px;padding:12px;margin:10px 0;list-style:none">
<b>${esc(r.name)}</b> <small>· ${esc(r.platform)} · ${esc(r.followers)} followers · <b>${esc(r.status)}</b></small><br>
<a href="${esc(/^https?:/.test(r.handle) ? r.handle : "#")}" target="_blank" rel="noopener">${esc(r.handle)}</a> · <small>${esc(r.email)} · ${esc(r.niche)}</small>
${r.note ? `<p style="margin:6px 0"><small>${esc(r.note)}</small></p>` : ""}
${r.code ? `<p style="margin:6px 0">Code <b>${esc(r.code)}</b> (10% off for buyers) · ${r.sales} sale(s) · ${money(r.revenue)} · commission ${r.commission_pct}% = <b>${money(Math.round((r.revenue * r.commission_pct) / 100))}</b></p>` : ""}
${r.status === "pending" ? `<form method="post" style="display:flex;gap:6px;flex-wrap:wrap;align-items:center"><input type="hidden" name="id" value="${r.id}">
<input name="code" placeholder="CODE e.g. MIA10" maxlength="20" style="width:140px;padding:8px">
<button name="action" value="approve" style="width:auto;display:inline-block;padding:8px 12px;font-size:14px;margin:0">Approve</button>
<button name="action" value="reject" style="width:auto;display:inline-block;padding:8px 12px;font-size:14px;margin:0;background:#999">Decline</button></form>` : ""}</li>`).join("");
  return c.html(page(`<h1>Creators</h1>
<p>Creators promote Rizzova products. Their code gives buyers 10% off; they earn 15% of each paid order that used it. Pay commissions monthly (bank transfer or PayPal).</p>
${c.req.query("e") ? `<p class="err">${esc(c.req.query("e"))}</p>` : ""}
<ul style="padding:0">${rows || "<p>No applications yet. Share https://rizzova.com/partners with creators.</p>"}</ul>
<a class="b" href="/console/home">Back</a>`).replace("max-width:440px", "max-width:720px"));
});

consoleApp.post("/creators", requireAdmin, async (c) => {
  const form = await c.req.parseBody();
  const id = Number(form.id);
  if (form.action === "reject") {
    await c.env.DB.prepare(`UPDATE creators SET status = 'rejected', updated_at = ? WHERE id = ?`).bind(now(), id).run();
    return c.redirect("/console/creators", 303);
  }
  const code = String(form.code ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 20);
  if (code.length < 4) return c.redirect(`/console/creators?e=${encodeURIComponent("Choose a code of at least 4 letters or numbers.")}`, 303);
  const key = c.env.STRIPE_SECRET_KEY;
  if (!key) return c.redirect(`/console/creators?e=${encodeURIComponent("Stripe key missing.")}`, 303);
  const stripe = async (path: string, body: Record<string, string>) => {
    const res = await fetch(`https://api.stripe.com/v1${path}`, {
      method: "POST",
      headers: { authorization: `Bearer ${key}`, "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams(body),
    });
    const json: any = await res.json();
    if (!res.ok) throw new Error(json?.error?.message ?? `Stripe ${res.status}`);
    return json;
  };
  try {
    let coupon = await c.env.KV.get("creator_coupon_id");
    if (!coupon) {
      coupon = (await stripe("/coupons", { percent_off: "10", duration: "once", name: "Creator code 10% off" })).id as string;
      await c.env.KV.put("creator_coupon_id", coupon);
    }
    const promo = await stripe("/promotion_codes", { coupon, code, "metadata[creator_id]": String(id) });
    await c.env.DB.prepare(`UPDATE creators SET status = 'approved', code = ?, stripe_promo_id = ?, updated_at = ? WHERE id = ?`).bind(code, promo.id, now(), id).run();
  } catch (e) {
    return c.redirect(`/console/creators?e=${encodeURIComponent((e as Error).message)}`, 303);
  }
  return c.redirect("/console/creators", 303);
});
