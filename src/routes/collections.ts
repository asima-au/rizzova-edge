import { Hono } from "hono";
import type { Env } from "../env";

/**
 * GET /api/collections/:slug -> { slug, name, slugs: [...] }
 * Gift-guide collections built from rules (price, department, title words), so new products join automatically.
 * Chosen from Google Trends (Nov 2026): Secret Santa under $25, gifts for mum, kids & teens, funny gifts, teacher gifts.
 */
export const collections = new Hono<{ Bindings: Env }>();

const like = (words: string[]) => `(${words.map((w) => `lower(p.title) LIKE '%${w}%'`).join(" OR ")})`;

/** Household, utility and spare-part items that never belong in a gift guide. */
const NOT_GIFTY = `NOT ${like(["soap", "dispenser", "sink", "cleaning", "scrub", "drain", "hook", "hanger", "cable", "charger", "storage bag", "organizer", "organiser", "vacuum", "clamp", "spare", "replacement", "parts", "seat post", "wraps", "sticker", "spider", "scale", "pliers", "filter", "duct", "litter", "halloween", "mould", "mold", "windsock", "flag pole", "father", " dad ", "dad mug", "lemon", "sprayer", "bicycle", "cycling"])}`;

/** Fixed rules only (no user input reaches the SQL). */
export const COLLECTIONS: Record<string, { name: string; where: string }> = {
  "secret-santa-under-25": { name: "Secret Santa gifts under A$25", where: `p.min_price_cents BETWEEN 600 AND 2500 AND COALESCE(p.category_id, 0) <> 2 AND ${NOT_GIFTY}` },
  "gifts-for-mum": {
    name: "Gifts for mum",
    where: `(p.category_id IN (5, 6) OR ${like(["scarf", "candle", "blanket", "mug", "tumbler", "night light", "lamp", "cushion", "jewel", "necklace", "bracelet", "pendant", "planner", "sunflower", "satin", "silk", "towel", "jewelry box"])})
            AND COALESCE(p.category_id, 0) NOT IN (2, 3, 8)
            AND NOT ${like(["for men", "men''s", "mens ", "male", "baby", "kids", "child", "pet ", " rc ", "clothes storage", "kitchen towel", "hand towel", " men ", "design men", "keycap"])}
            AND ${NOT_GIFTY}`,
  },
  "kids-and-teens": { name: "Gifts for kids & teens", where: "p.category_id = 3" },
  "funny-gifts": {
    name: "Funny gifts",
    where: `${like(["funny", "goose", "screaming", "prank", "squish", "fidget", "squeeze toy", "squeeze ball", "stress ball", "capybara", "skeleton", "stress relief", "novelty", "joke", "cheese"])} AND ${NOT_GIFTY}`,
  },
  "teacher-gifts": {
    name: "Teacher gifts",
    where: `${like(["teacher", "tumbler", "planner", "pencil", "highlighter", "stationery", "notebook", "copybook", "bookmark", "desk lamp", "table light", "candle", "plush keychain", "enamel pins", "water bottle", "night light"])}
            AND p.min_price_cents <= 4000 AND COALESCE(p.category_id, 0) <> 2 AND ${NOT_GIFTY}`,
  },
  // Added 26 Nov: "mens gifts" +250% (Google Trends AU), stocking stuffers, teens, pet lovers, winter (US).
  "gifts-for-her": {
    name: "Gifts for her",
    where: `(${like(["necklace", "pendant", "earring", "jewel", "scarf", "pashmina", "slipper", "mule", "massager", "frother", "lamp", "night light", "blanket", "throw", "hair", "nail", "makeup", "cosmetic", "tea set", "tea cup", "gaiwan", "beanie", "embroidery", "planner", "plush cushion", "seal", "cat paw", "eye mask", "handbag", "pillowcase", "eye massager"])})
            AND (lower(p.title) LIKE '%women%' OR NOT ${like(["for men", "men''s", "mens ", " men ", "male", "baby", "kids", "child", "pet ", "dog", "keycap", "solar", "car ", "pokemon", "hip hop", "iced out", "sewing", "wooden bead", "flashlight", "keychain", "anime", "steampunk", "unisex"])}) AND NOT ${like(["hip hop", "iced out", "unisex", "for men"])} AND ${NOT_GIFTY}`,
  },
  "new-year-new-you": {
    name: "New Year, new you",
    where: `p.id IN (258, 157, 552, 550, 409, 183, 486, 419, 513, 357, 181, 174)`,
  },
  "gifts-for-dad": {
    name: "Gifts for dad",
    where: `(${like(["watch", "wallet", "card holder", "messenger", "tyre", "tire", "inflator", "blower", "rotary tool", "engraving", "torch", "flashlight", "lantern", "camping", "tactical", "coffee", "espresso", "tamper", "thermos", "flask", "burger", "grill", "bbq", "marshmallow", "spirit", "shot glass", "wine pourer", "karaoke", "laptop stand", "earbuds", "massager", "sunglasses", "flat cap", "motion sensor", "security light"])})
            AND NOT ${like(["women", "girl", "kids", "baby", "lady", "female", "hello kitty", "plush", "cat ", "pink", "dog ", "anime", "kawaii", "tortilla", "blanket", "knot", "silicone", "spoon scale", "bicycle", "card game", "gradient", "backpack", "keychain", "foot massager"])}`,
  },
  "gifts-for-men": {
    name: "Gifts for men",
    where: `${like(["men''s", "mens ", " men ", "for men", "watch", "wallet", "card holder", "messenger", "sunglasses", "earbuds", "earphone", "tripod", "selfie", "diecast", "car model", "building block", "dice", "card game", "milk froth", "coffee", "wine pourer", "leather bracelet", "balaclava", "fidget slider", "edc"])}
            AND NOT ${like(["women", "girl", "kids", "baby", "lady", "female", "hello kitty", "plush"])} AND ${NOT_GIFTY}`,
  },
  "stocking-stuffers": {
    name: "Stocking stuffers under A$15",
    where: `p.min_price_cents BETWEEN 300 AND 1500 AND COALESCE(p.category_id, 0) <> 2
            AND NOT ${like(["baby", "newborn", "nappy", "swaddle", "backpack", "waist bag", "storage bag", "water storage"])} AND ${NOT_GIFTY}`,
  },
  "gifts-for-teen-girls": {
    name: "Gifts for teen girls",
    where: `${like(["kawaii", "plush keychain", "claw clip", "hair clip", "nail", "lip balm", "silk scarf", "sunset lamp", "necklace", "hello kitty", "kuromi", "squish", "pencil case", "night light", "enamel pin", "cat ear", "beanie", "bouquet", "jewelry box", "jewellery box", "coin purse", "sanrio", "pink"])}
            AND NOT ${like(["men''s", "for men", " men ", "baby", "newborn", "toddler", "dog", "pet "])} AND ${NOT_GIFTY}`,
  },
  "pet-lovers": {
    name: "Gifts for pet lovers",
    where: `p.category_id = 2 AND NOT ${like(["diaper", "nappies", "poop", "seat belt", "seatbelt", "leash clip", "suture", "replacement", "replacing"])} AND ${NOT_GIFTY}`,
  },
  // Guides linked from shared posts and pins (Dec 2026 to Feb 2027).
  "valentines-gifts": { name: "Valentine's gifts", where: `p.category_id = 5 AND ${like(["heart", "pearl", "couple", "necklace", "zircon", "bracelet"])} AND NOT ${like(["men''s", "for men", "dog", "hip hop"])} OR ${like(["satin pillow", "jewelry box", "jewellery box"])}` },
  "gifts-under-15": { name: "Gifts under A$15", where: `p.min_price_cents BETWEEN 500 AND 1500 AND COALESCE(p.category_id, 0) <> 2 AND ${NOT_GIFTY}` },
  "travel-beauty": { name: "Travel beauty", where: `p.category_id IN (6, 7) AND ${like(["travel", "toiletry", "cosmetic", "makeup bag", "wash bag", "mesh bag"])}` },
  // CJdropshipping Australian-warehouse stock: still arrives before Christmas after the AliExpress cut-off.
  "last-minute-gifts": { name: "Last-minute gifts, fast AU delivery", where: "p.aliexpress_product_id LIKE 'CJ-%'" },
  "winter-warmers": {
    name: "Cosy winter gifts",
    where: `${like(["beanie", "winter", "scarf", "blanket", "fleece", "fur lined", "faux fur", "balaclava", "sleeping bag", "pashmina", "cashmere", "cosy", "cozy", "knit"])}
            AND NOT ${like(["summer", "swim", "sandal", "pet ", "cat ", "dog", "christmas"])} AND ${NOT_GIFTY}`,
  },
};

/**
 * Gift Finder quiz: GET /api/collections/finder?who=her&budget=25&vibe=cosy -> { slugs }.
 * Only fixed rule fragments reach the SQL; unknown answers are ignored.
 */
const WHO: Record<string, string> = {
  her: `(p.category_id IN (5, 6) OR ${like(["women", "her ", "scarf", "necklace", "earring", "scrunch", "claw clip", "bouquet", "jewelry", "satin", "silk", "nail", "lip"])}) AND NOT ${like(["men''s", "for men", "baby"])}`,
  him: `${like(["men''s", "mens ", " men ", "watch", "wallet", "sunglasses", "earbuds", "tripod", "diecast", "building block", "dice", "card game", "coffee", "socks", "beanie", "fidget slider"])} AND NOT ${like(["women", "girl", "baby", "lady"])}`,
  kids: `p.category_id = 3 AND NOT ${like(["newborn", "baby "])}`,
  baby: like(["baby", "newborn", "toddler", "montessori", "rattle"]),
  teen: like(["kawaii", "plush", "squish", "fidget", "claw clip", "sunset lamp", "night light", "anime", "keychain", "nail", "hello kitty", "pokemon"]),
  pet: "p.category_id = 2",
};
const VIBE: Record<string, string> = {
  cosy: like(["blanket", "beanie", "scarf", "slipper", "warm", "plush", "cushion", "pillow", "fleece", "night light", "lamp"]),
  funny: like(["funny", "goose", "tortilla", "screaming", "duck", "squish", "fidget", "prank", "cheese", "capybara", "ugly"]),
  cute: like(["cute", "kawaii", "plush", "cat ", "bunny", "bear", "capybara", "keychain", "hello kitty"]),
  practical: like(["organiser", "organizer", "bag", "bottle", "wallet", "holder", "brush", "kit", "set", "travel", "socks"]),
  tech: like(["bluetooth", "usb", " led ", "led light", "rechargeable", "wireless", "earbuds", "tripod", "projector", "lamp", "light"]),
  pretty: like(["necklace", "earring", "silk", "satin", "pearl", "gold", "jewelry", "scarf", "bouquet", "crystal"]),
};
collections.get("/finder", async (c) => {
  const who = WHO[c.req.query("who") ?? ""];
  const vibe = VIBE[c.req.query("vibe") ?? ""];
  const max = Math.min(Math.max((Number(c.req.query("budget")) || 80) * 100, 1000), 8000); // budget in A$
  const parts = [`p.min_price_cents <= ${max}`, NOT_GIFTY];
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
