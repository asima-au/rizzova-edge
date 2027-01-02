import type { Variant } from "./types";

/**
 * Some suppliers use stock codes ("AYA5483", "2490-02-1") as colour names. Shoppers see "Style 1", "Style 2"
 * with a photo instead. Anything that may carry meaning (a size letter, a colour word) is left alone.
 */
const AXIS = /colour|stone|style/i;
const CODE = /^(?:\d+ ?pcs? )?(?:[A-Z]{1,6}[- ]?\d{2,}|[A-Z]{1,3}-\d{1,2}|\d{4,}|[A-Z]\d{3,})(?:-?[A-Z]{0,3}\d+)*(?: [A-Z]{1,2}\d{0,4}| [A-Z]{2})?(?:(?:-A)? (?:[Nn]o|[Ww]ith) [Cc]over)?$/;
const CODE_THEN_WORD = /^(?:[A-Z]{1,6}-)?\d{4,}-([A-Z][a-z]{3,})$/;

export function friendlyOptions(variants: Variant[]): Variant[] {
  const axes = Object.keys(variants[0]?.attributes ?? {}).filter((a) => AXIS.test(a));
  let out = variants;
  for (const axis of axes) {
    const values = [...new Set(out.map((v) => v.attributes[axis]).filter((x): x is string => !!x))];
    // Sorted, so "Style 3" stays the same item when prices or stock change the order.
    const coded = values.filter((v) => CODE.test(v)).sort((a, b) => a.localeCompare(b, "en", { numeric: true }));
    const map = new Map<string, string>();
    coded.forEach((v, i) => {
      const cover = /(no|with) cover$/i.exec(v)?.[1]?.toLowerCase();
      map.set(v, `Style ${i + 1}${cover ? `, ${cover} cover` : ""}`);
    });
    for (const v of values) { const m = CODE_THEN_WORD.exec(v); if (m?.[1]) map.set(v, m[1]); }
    if (map.size === 0) continue;
    const allCoded = coded.length === values.length;
    const name = allCoded && !out[0]?.attributes.Style ? "Style" : axis;
    out = out.map((v) => {
      const attributes = Object.fromEntries(Object.entries(v.attributes).flatMap(([k, val]) => {
        if (k !== axis) return [[k, val]];
        if (allCoded && values.length === 1) return []; // one option only: nothing to choose, so no code to show
        return [[name, map.get(val) ?? val]];
      }));
      return { ...v, attributes };
    });
  }
  return out;
}
