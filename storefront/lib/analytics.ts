/**
 * Google Analytics 4 (approved by the owner 30 Dec 2026). Loads only on the live domain and sends shop events in AUD.
 * Ad features are switched off, and nothing a shopper types is ever passed to it.
 */
export const GA_ID = "G-VX5YB7QJYB";
const PENDING_KEY = "rz-pending-purchase";

export interface GaItem { item_id: string; item_name: string; item_variant?: string; price: number; quantity: number }
interface PendingPurchase { transaction_id: string; currency: string; value: number; shipping: number; items: GaItem[] }
interface ItemInput { variantId: number; title: string; variantLabel?: string; unitPriceCents: number; quantity?: number }

let started = false;

// gtag.js only recognises the raw `arguments` object, not an array.
function gtag(..._args: unknown[]): void {
  // eslint-disable-next-line prefer-rest-params
  (window.dataLayer as unknown[]).push(arguments);
}

/** Loads the Google tag once. Returns false anywhere other than the live store, and on private order pages (see reportPurchase). */
export function startAnalytics(): boolean {
  if (typeof window === "undefined" || location.hostname !== "rizzova.com") return false;
  if (/^\/order\/(?!confirmed$)/.test(location.pathname)) return false;
  if (started) return true;
  started = true;
  window.dataLayer = window.dataLayer ?? [];
  gtag("consent", "default", { analytics_storage: "granted", ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied" });
  gtag("js", new Date());
  gtag("config", GA_ID, { currency: "AUD", allow_google_signals: false, allow_ad_personalization_signals: false });
  const s = document.createElement("script");
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`;
  document.head.appendChild(s);
  return true;
}

const send = (name: string, params: object): void => {
  try {
    if (startAnalytics()) gtag("event", name, params);
  } catch {
    /* analytics must never break the shop */
  }
};

const dollars = (cents: number): number => Math.round(cents) / 100;
const toItem = (l: ItemInput): GaItem => ({
  item_id: String(l.variantId), item_name: l.title, ...(l.variantLabel ? { item_variant: l.variantLabel } : {}),
  price: dollars(l.unitPriceCents), quantity: l.quantity ?? 1,
});
const itemsValue = (lines: ItemInput[]): number => dollars(lines.reduce((s, l) => s + l.unitPriceCents * (l.quantity ?? 1), 0));

export const trackItems = (name: "view_item" | "add_to_cart" | "begin_checkout", lines: ItemInput[]): void => {
  if (lines.length > 0) send(name, { currency: "AUD", value: itemsValue(lines), items: lines.map(toItem) });
};

/** Remembered just before the shopper leaves for Stripe, and reported only if they come back having paid. */
export function rememberPurchase(orderNumber: string, lines: ItemInput[], totalCents: number, shippingCents: number): void {
  try {
    const p: PendingPurchase = { transaction_id: orderNumber, currency: "AUD", value: dollars(totalCents), shipping: dollars(shippingCents), items: lines.map(toItem) };
    localStorage.setItem(PENDING_KEY, JSON.stringify(p));
  } catch {
    /* storage unavailable */
  }
}

/**
 * Stripe only sends a shopper to the order page after payment. Test payments and reloads are not counted.
 * Order addresses are private and Google's tag reads the address bar itself, so the bar shows a neutral address while
 * the purchase is sent. Tracking is then switched off for this page before the real address comes back.
 */
export function reportPurchase(): void {
  try {
    if (!new URLSearchParams(location.search).get("session_id")?.startsWith("cs_live_")) return;
    const raw = localStorage.getItem(PENDING_KEY);
    if (!raw) return;
    localStorage.removeItem(PENDING_KEY);
    const purchase = JSON.parse(raw) as PendingPurchase;
    const real = location.href;
    // Prototype call: changes the address only, without telling the Next.js router.
    const show = (url: string) => History.prototype.replaceState.call(window.history, window.history.state, "", url);
    let restored = false;
    const restore = () => {
      if (restored) return;
      restored = true;
      (window as unknown as Record<string, unknown>)[`ga-disable-${GA_ID}`] = true;
      show(real);
    };
    show("/order/confirmed");
    window.setTimeout(restore, 5000);
    send("purchase", { ...purchase, event_callback: () => window.setTimeout(restore, 500) });
  } catch {
    /* ignore */
  }
}
