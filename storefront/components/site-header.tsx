"use client";

import Link from "next/link";
import { Suspense, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ShoppingBag, Truck } from "lucide-react";
import { useCart } from "@/context/cart-context";
import { spring } from "@/lib/tokens";
import { NAV_DEPARTMENTS } from "@/lib/departments";
import { SearchBar } from "./search-bar";
import { CartSheet } from "./cart-sheet";

/** Retail header: plum notice bar, logo + full-width search + cart, then the department menu. */
export function SiteHeader() {
  const { totals } = useCart();
  const [cartOpen, setCartOpen] = useState(false);
  const reduce = useReducedMotion();
  const count = totals.itemCount;

  return (
    <>
      <p className="bg-black px-4 py-3 text-center text-sm text-white">
        Free delivery across Australia · Delivery in 2–3 weeks
      </p>
      <header className="sticky top-0 z-40 bg-white text-[var(--color-fg)]">
        <div className="mx-auto grid max-w-7xl grid-cols-[1fr_auto_1fr] items-center px-4 pt-5 sm:px-6">
          <p className="hidden items-center gap-2 text-sm text-[var(--color-muted)] lg:flex">
            <Truck className="size-5" aria-hidden /> Ships to AU · US · UAE
          </p>
          <Link href="/" className="col-start-2 flex items-center gap-3 justify-self-center" aria-label="Rizzova home">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/logo-mark.png" alt="" width={56} height={56} className="size-12 sm:size-14" />
            <span className="rz-gold-wordmark font-[family-name:var(--font-serif)] text-3xl font-extrabold uppercase tracking-[0.22em] sm:text-4xl">Rizzova</span>
          </Link>
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            aria-label={`Open cart, ${count} ${count === 1 ? "item" : "items"}`}
            aria-haspopup="dialog"
            aria-expanded={cartOpen}
            className="relative col-start-3 grid size-11 justify-self-end place-items-center"
          >
            <ShoppingBag className="size-6" aria-hidden />
            <AnimatePresence initial={false}>
              {count > 0 && (
                <motion.span
                  key={count}
                  initial={reduce ? false : { scale: 0.4, opacity: 0, y: 4 }}
                  animate={{ scale: 1, opacity: 1, y: 0 }}
                  exit={{ scale: 0.4, opacity: 0 }}
                  transition={spring.pop}
                  className="absolute -right-0.5 -top-0.5 grid min-w-5 place-items-center rounded-full bg-black px-1 text-[11px] font-bold text-white"
                  aria-hidden
                >
                  {count}
                </motion.span>
              )}
            </AnimatePresence>
          </button>
        </div>
        <div className="mx-auto mt-4 max-w-xl px-4">
          <Suspense fallback={<div className="glass h-12 w-full" aria-hidden />}>
            <SearchBar wide />
          </Suspense>
        </div>
        <nav aria-label="Departments" className="mt-3">
          <ul className="mx-auto flex max-w-7xl justify-start gap-8 overflow-x-auto px-4 py-3 text-base lg:flex-wrap lg:justify-center lg:gap-x-7 lg:gap-y-2 lg:overflow-visible lg:text-[15px] font-medium whitespace-nowrap sm:px-6">
            {NAV_DEPARTMENTS.map((d) => (
              <li key={d.name}><Link href={d.href} className="hover:underline underline-offset-8">{d.name}</Link></li>
            ))}
          </ul>
        </nav>
      </header>
      <CartSheet open={cartOpen} onClose={() => setCartOpen(false)} />
    </>
  );
}
