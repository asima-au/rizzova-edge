import Link from "next/link";
import { POLICIES, STORE } from "@/lib/policies";

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-black/10">
      <div className="container-x grid gap-8 py-12 sm:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1fr)]">
        <div>
          <p className="flex items-center gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/logo-mark.png" alt="" width={40} height={40} className="size-10" />
            <span className="font-[family-name:var(--font-serif)] text-2xl uppercase tracking-[0.28em] text-[var(--color-accent)]">Rizzova</span>
          </p>
          <p className="mt-2 max-w-xs text-sm text-[var(--color-muted)]">Vanity organisers, travel beauty storage and sleep &amp; spa essentials. Delivered to Australia, the US and the UAE.</p>
        </div>
        <nav aria-label="Help">
          <h2 className="font-[family-name:var(--font-mono)] text-xs uppercase tracking-widest text-[var(--color-muted)]">Help</h2>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link href="/catalogue" className="hover:text-[var(--color-accent)]">All products</Link></li>
            <li><Link href="/gift-finder" className="hover:text-[var(--color-accent)]">Gift Finder quiz</Link></li>
            <li><Link href="/partners" className="hover:text-[var(--color-accent)]">Creators: earn 15%</Link></li>
            <li><Link href="/journal" className="hover:text-[var(--color-accent)]">Journal: gift trends</Link></li>
            <li><Link href="/contact" className="hover:text-[var(--color-accent)]">Contact us</Link></li>
            {POLICIES.filter((p) => ["shipping", "refunds", "payments"].includes(p.slug)).map((p) => (
              <li key={p.slug}><Link href={`/${p.slug}`} className="hover:text-[var(--color-accent)]">{p.title}</Link></li>
            ))}
          </ul>
        </nav>
        <nav aria-label="Legal">
          <h2 className="font-[family-name:var(--font-mono)] text-xs uppercase tracking-widest text-[var(--color-muted)]">Legal</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {POLICIES.filter((p) => ["terms", "privacy"].includes(p.slug)).map((p) => (
              <li key={p.slug}><Link href={`/${p.slug}`} className="hover:text-[var(--color-accent)]">{p.title}</Link></li>
            ))}
          </ul>
        </nav>
      </div>
      <p className="container-x pb-8 text-xs text-[var(--color-muted)]">© 2026 Rizzova · ABN {STORE.abn} · <a href={`mailto:${STORE.email}`} className="underline-offset-2 hover:underline">{STORE.email}</a> · <a href={`https://wa.me/${STORE.phoneHref.replace(/\D/g, "")}`} target="_blank" rel="noopener" className="underline-offset-2 hover:underline">WhatsApp {STORE.phone}</a></p>
    </footer>
  );
}
