"use client";

import { useEffect } from "react";
import { reportPurchase } from "@/lib/analytics";
import { useCart } from "@/context/cart-context";

/** Empties the cart once the customer lands back from a completed payment. */
export function ClearCart() {
  const { clear } = useCart();
  useEffect(() => {
    reportPurchase();
    clear();
  }, [clear]);
  // Leave with a full page load, so the private order address never reaches Google as the "previous page".
  useEffect(() => {
    const leave = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || a.target || a.origin !== location.origin || a.hash || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      e.stopPropagation();
      location.assign(a.href);
    };
    document.addEventListener("click", leave, true);
    return () => document.removeEventListener("click", leave, true);
  }, []);
  return null;
}
