// One-hop permanent redirects, evaluated in the Worker before the app runs.
// Every old Hostinger/WordPress/WooCommerce address, trailing-slash, .html/.php and www/http variant is mapped
// straight to its final https://rizzova.com address in a single 301 (never a chain).

const ORIGIN = "https://rizzova.com";

// Old page addresses -> current pages (matched on the lower-cased path without trailing slash).
const PAGES = {
  "/about": "/contact", "/about-us": "/contact", "/aboutus": "/contact", "/contact-us": "/contact", "/contactus": "/contact",
  "/faq": "/contact", "/faqs": "/contact", "/help": "/contact", "/support": "/contact", "/customer-service": "/contact",
  "/track-order": "/contact", "/order-tracking": "/contact", "/track-my-order": "/contact", "/my-account": "/contact",
  "/privacy-policy": "/privacy", "/privacy-policy-2": "/privacy", "/terms-and-conditions-2": "/terms", "/refund_returns-2": "/refunds", "/privacy_policy": "/privacy", "/privacypolicy": "/privacy",
  "/terms-and-conditions": "/terms", "/terms-conditions": "/terms", "/terms-of-service": "/terms", "/terms-of-use": "/terms",
  "/terms_and_conditions": "/terms", "/tos": "/terms",
  "/shipping-policy": "/shipping", "/shipping-returns": "/shipping", "/shipping-and-delivery": "/shipping", "/delivery": "/shipping",
  "/delivery-information": "/shipping", "/shipping_policy": "/shipping",
  "/returns": "/refunds", "/return-policy": "/refunds", "/returns-policy": "/refunds", "/refund-policy": "/refunds",
  "/refund_returns": "/refunds", "/refund-returns": "/refunds", "/refund-and-returns-policy": "/refunds", "/refund_policy": "/refunds",
  "/payment": "/payments", "/payment-policy": "/payments", "/payment-methods": "/payments",
  "/blog": "/journal", "/news": "/journal", "/articles": "/journal",
  "/gifts": "/gift-finder", "/gift-guide": "/gift-finder", "/gift-guides": "/gift-finder",
  "/home": "/", "/homepage": "/", "/index": "/", "/main": "/", "/store": "/", "/shop": "/", "/products": "/", "/collections": "/",
  "/collections/all": "/", "/all-products": "/", "/wishlist": "/", "/compare": "/", "/cart": "/", "/basket": "/",
  "/sitemap_index": "/sitemap.xml", "/sitemap-index": "/sitemap.xml", "/sitemap": "/sitemap.xml",
};

// Whole old sections -> one landing page.
const PREFIXES = [
  ["/shop/", "/"], ["/product-category/", "/"], ["/product-tag/", "/"], ["/product-tags/", "/"], ["/category/", "/"], ["/tag/", "/"],
  ["/products/", "/"], ["/collections/", "/"], ["/brand/", null], ["/blog/", "/journal"], ["/news/", "/journal"], ["/my-account/", "/contact"],
  ["/cart/", "/"], ["/wishlist/", "/"], ["/author/", "/"], ["/page/", "/"],
];

// Sitemap files other plugins used to generate.
const SITEMAPS = new Set([
  "/sitemap_index.xml", "/sitemap-index.xml", "/wp-sitemap.xml", "/product-sitemap.xml", "/post-sitemap.xml", "/page-sitemap.xml",
  "/product_cat-sitemap.xml", "/category-sitemap.xml", "/sitemap1.xml", "/sitemap-0.xml", "/sitemap.xml.gz", "/sitemap.txt",
]);

// WordPress admin/system paths: gone for good (410 tells Google to drop them quickly).
const GONE = [/^\/wp-(admin|content|includes|json)/i, /^\/wp-[a-z0-9-]+\.php$/i, /^\/xmlrpc\.php$/i, /^\/(feed|comments\/feed|rss)(\/|$)/i, /^\/\.git/, /^\/wordpress(\/|$)/i];

// WooCommerce/WordPress query strings that mean "the home page" (anything else, like ?q= or utm_*, is kept).
const OLD_QUERY_KEYS = ["wc-ajax", "wc-api", "ver", "currency", "wmc-currency", "v", "p", "page_id", "product", "post_type", "add-to-cart", "orderby", "paged", "product_cat", "product_tag", "cat", "tag", "attachment_id", "preview", "elementor-preview", "fbclid_old"];

const FILE_EXT = /\.(xml|txt|ico|png|jpe?g|gif|webp|avif|svg|mp4|webm|mp3|js|css|json|webmanifest|woff2?|map|pdf)$/i;
const SKIP = /^\/(_next|api|brand|icon|favicon|\.well-known)(\/|\.|$)/;

/** Returns {status, location} for a request URL that needs redirecting (or 410), or null to serve it as it is. */
export function edgeRedirect(input) {
  const url = new URL(input);
  const originalHost = url.hostname;
  let path = url.pathname.replace(/\/{2,}/g, "/");
  let search = url.search;

  const hostChanged = (originalHost === "www.rizzova.com") || (originalHost === "rizzova.com" && url.protocol === "http:");
  const onSite = originalHost === "rizzova.com" || originalHost === "www.rizzova.com";
  if (!onSite) return null; // workers.dev and previews are left alone
  if (SKIP.test(path) && !hostChanged && path === url.pathname) return null;

  const status = 301;
  let changed = hostChanged || path !== url.pathname;
  let onlySlash = false;

  if (!SKIP.test(path)) {
    // Search Console files 410 under "Not found (404)", so old WordPress internals also go to the home page in one hop.
    for (const re of GONE) if (re.test(path)) return { status: 301, location: `${ORIGIN}/`, probe: false };

    // trailing slash
    if (path.length > 1 && path.endsWith("/")) { path = path.replace(/\/+$/, "") || "/"; onlySlash = !changed; changed = true; }
    // old WordPress comment/feed suffix: /anything/feed -> /anything
    while (path.length > 5 && path.endsWith("/feed")) { path = path.slice(0, -5) || "/"; changed = true; onlySlash = false; }
    // old WordPress leftovers
    if (/__trashed$/i.test(path) || /^\/elementor-?\d*$/i.test(path) || /^\/(thankyou|thank-you)(-for-shopping-with-rizzova)?$/i.test(path)) { path = "/"; changed = true; }
    // /index.html, /index.php, /page.html, /page.php
    const idx = path.match(/^(.*)\/index\.(html?|php)$/i);
    if (idx) { path = idx[1] || "/"; changed = true; }
    else if (/\.(html?|php)$/i.test(path)) { path = path.replace(/\.(html?|php)$/i, ""); changed = true; }

    const lower = path.toLowerCase();
    if (SITEMAPS.has(lower)) { path = "/sitemap.xml"; changed = true; }
    else if (PAGES[lower] !== undefined) {
      if (PAGES[lower] !== path) changed = true;
      path = PAGES[lower];
    } else {
      for (const [prefix, dest] of PREFIXES) {
        if (dest && lower.startsWith(prefix)) { path = dest; changed = true; break; }
      }
      // old upper/mixed-case "/Product/" prefix
      // Only the "/product/" prefix is normalised: slugs are case-sensitive (CJ products contain an uppercase "CJ").
      const pm = path.match(/^\/product\/(.+)$/i);
      if (pm && !path.startsWith("/product/")) { path = `/product/${pm[1]}`; changed = true; }
    }

    // old query-string product/page links on any address
    if (search) {
      const params = new URLSearchParams(search);
      let stripped = false;
      for (const k of OLD_QUERY_KEYS) if (params.has(k)) { params.delete(k); stripped = true; }
      if (params.has("s") && !params.has("q")) { params.set("q", params.get("s")); params.delete("s"); stripped = true; }
      if (stripped) { const q = params.toString(); search = q ? `?${q}` : ""; changed = true; }
    }
  } else if (path.length > 1 && path.endsWith("/") && !path.startsWith("/_next")) {
    path = path.replace(/\/+$/, ""); changed = true;
  }

  if (!changed) return null;
  const location = `${ORIGIN}${path === "" ? "/" : path}${search}`;
  // A product address that only differs by a trailing slash: the Worker asks the app first, so an unknown (old) product
  // goes straight to its final address in one hop instead of slash-redirect -> product-redirect.
  const probe = /^\/product\/[^/]+$/.test(path);
  return { status, location, probe };
}

export const isFileLike = (p) => FILE_EXT.test(p);
