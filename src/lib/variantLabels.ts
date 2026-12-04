/**
 * Supplier option labels come from Chinese sellers: pinyin colour names ("zise", "kafei"),
 * typos ("bule", "gloden"), glued words ("darkblue") and all-lowercase text.
 * Clean them before they are stored, so the store, cart, emails and console all show English.
 * The AliExpress order uses ae_sku_attr, never these labels, so renaming is safe.
 */
const WORDS: Record<string, string> = {
  // pinyin colours
  zise: "Purple", danzise: "Light Purple", shenzi: "Dark Purple", jiuhong: "Wine Red", kaqi: "Khaki",
  meifen: "Rose Pink", liangfen: "Bright Pink", fen: "Pink", hui: "Grey", shayanhui: "Sand Grey",
  heifenhui: "Black Pink Grey", shenlan: "Navy", shenlv: "Dark Green", hulan: "Lake Blue", hei: "Black",
  kafei: "Coffee", nangua: "Pumpkin", bai: "White", hong: "Red", lan: "Blue", lv: "Green", huang: "Yellow",
  qianhui: "Light Grey", shenhui: "Dark Grey", tianlan: "Sky Blue", molv: "Ink Green", mise: "Beige",
  // typos and glued words
  bule: "Blue", drick: "Dark", gloden: "Golden", sliver: "Silver", mahagany: "Mahogany", aorange: "Orange",
  betterblack: "Black", betterkhaki: "Khaki", darkblue: "Dark Blue", deepblue: "Deep Blue", darkgrey: "Dark Grey",
  navyblue: "Navy Blue", skyblue: "Sky Blue", blackred: "Black Red", greenblack: "Green Black",
  silveryblack: "Silvery Black", dblue: "Dark Blue", nblue: "Navy Blue", sblue: "Sky Blue", lgreen: "Light Green",
  dgreen: "Dark Green", ogreen: "Olive Green", versio: "Version", nobox: "No Box", boxs: "Boxes", bpx: "Box",
  gardevior: "Gardevoir", onesize: "One Size", multicolour: "Multicolour", gray: "Grey", color: "Colour",
  colors: "Colours", colored: "Coloured", colorful: "Colourful",
};
const UNITS = new Set(["cm", "mm", "ml", "oz", "kg", "g", "l", "in", "pcs", "pc", "ft", "w", "v", "mah"]);
const SMALL = new Set(["and", "with", "of", "no", "the", "for", "to", "or"]);
const KEYS: Record<string, string> = { color: "Colour", "color name": "Colour", "metal color": "Metal Colour" };

export function cleanLabel(value: string): string {
  const v = value.replace(/[　-鿿＀-￯]+/g, " ").replace(/_/g, " ").replace(/\s+/g, " ").trim();
  if (!v) return value.trim();
  let i = 0;
  return v.replace(/[A-Za-z]+/g, (w, off: number) => {
    const lw = w.toLowerCase();
    const first = i++ === 0;
    const glued = off > 0 && /[0-9]/.test(v[off - 1] ?? ""); // "12pcs", "3hei"
    if (WORDS[lw]) return (glued ? " " : "") + WORDS[lw];
    if (UNITS.has(lw) && (glued || !first)) return lw;
    const sp = glued ? " " : "";
    if (w !== lw) return sp + w; // supplier already capitalised it
    if (SMALL.has(lw) && !first) return lw;
    if (lw.length <= 2 || !/[aeiouy]/.test(lw)) return sp + lw.toUpperCase(); // xl, xs, us, codes
    return sp + lw.charAt(0).toUpperCase() + lw.slice(1);
  }).replace(/\s+/g, " ").trim();
}

export function cleanAttributes(attrs: Record<string, string>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(attrs)) out[KEYS[k.toLowerCase()] ?? cleanLabel(k)] = cleanLabel(v);
  return out;
}
