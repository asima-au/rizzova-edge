import type { Metadata } from "next";
import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: { absolute: "Partner with Rizzova | Creator Programme – Earn 15% Commission" },
  description: "Creators, mums, pet and gift accounts: share viral gifts from Rizzova with your own 10%-off code and earn 15% commission on every sale. No fees, no minimum followers.",
  alternates: { canonical: "/partners" },
  openGraph: { title: "Partner with Rizzova", description: "Share viral gifts, give your followers 10% off and earn 15% commission.", url: `${SITE_URL}/partners` },
};

type Search = Promise<{ sent?: string; error?: string }>;
const input = "w-full rounded-xl border border-black/15 bg-white px-3 py-2.5 text-[15px] outline-none focus:border-[var(--color-accent)]";

/** Creator programme landing page and application form (plain form, works without JavaScript). */
export default async function Partners({ searchParams }: { searchParams: Search }) {
  const q = await searchParams;
  return (
    <div className="container-x space-y-10 pt-10 pb-16">
      <header className="relative overflow-hidden rounded-[28px] bg-[radial-gradient(120%_120%_at_0%_0%,#4b2a7a_0%,#2a1645_60%,#1a0d2e_100%)] p-8 text-white sm:p-12">
        <span aria-hidden className="absolute -right-6 -top-8 text-[130px] leading-none opacity-20">🤝</span>
        <p className="text-xs font-bold uppercase tracking-[.14em] text-[var(--color-accent)]">Creator programme</p>
        <h1 className="mt-2 max-w-2xl font-[family-name:var(--font-display)] text-4xl font-extrabold tracking-tight sm:text-5xl">Share viral gifts. Earn 15% on every sale.</h1>
        <p className="mt-4 max-w-xl text-white/80">Love cute, funny and cosy finds? Get your own Rizzova code: your followers save 10%, and you earn 15% commission on every order that uses it. No fees, no contracts, small accounts welcome.</p>
        <a href="#apply" className="mt-6 inline-block rounded-full bg-[var(--color-accent)] px-7 py-3 font-bold text-[#1a0d2e] shadow-lg hover:brightness-110">Apply in 1 minute →</a>
      </header>

      <section className="grid gap-4 sm:grid-cols-3">
        {[
          ["1. Apply", "Tell us where you post. Mums, pets, kawaii, gifts, home and lifestyle accounts all welcome, from 1,000 followers."],
          ["2. Get your code", "We approve you within 2 days and send your personal code, e.g. MIA10 (10% off for your followers)."],
          ["3. Share & earn", "Post a reel, story or review of your favourite finds. Earn 15% of each sale, paid monthly by bank transfer or PayPal."],
        ].map(([t, d]) => (
          <div key={t} className="rounded-2xl bg-white p-6 shadow-sm">
            <h2 className="font-[family-name:var(--font-display)] text-xl font-bold">{t}</h2>
            <p className="mt-2 text-[var(--color-muted)]">{d}</p>
          </div>
        ))}
      </section>

      <section id="apply" className="mx-auto max-w-2xl rounded-[28px] bg-white p-6 shadow-sm sm:p-8">
        <h2 className="font-[family-name:var(--font-display)] text-2xl font-bold">Apply to the programme</h2>
        {q.sent ? (
          <p className="mt-4 rounded-xl bg-[#eef5e6] p-4 font-semibold text-[#3d5a1e]">Thanks! Your application is in. We&rsquo;ll email you within 2 days.</p>
        ) : (
          <form method="post" action="/api/partners" className="mt-5 grid gap-4">
            {q.error && <p className="rounded-xl bg-[#fdecec] p-3 text-sm text-[#8a1c1c]">Something went wrong. Please try again, or email support@rizzova.com.</p>}
            <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
            <label className="grid gap-1 text-sm font-semibold">Your name<input required name="name" maxLength={80} className={input} /></label>
            <label className="grid gap-1 text-sm font-semibold">Email<input required type="email" name="email" maxLength={120} className={input} /></label>
            <label className="grid gap-1 text-sm font-semibold">Profile link (TikTok, Instagram, YouTube, Facebook or blog)<input required name="handle" maxLength={120} placeholder="https://www.tiktok.com/@yourname" className={input} /></label>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="grid gap-1 text-sm font-semibold">Main platform
                <select name="platform" className={input} defaultValue="TikTok">
                  {["TikTok", "Instagram", "YouTube", "Facebook", "Pinterest", "Blog", "Other"].map((p) => <option key={p}>{p}</option>)}
                </select>
              </label>
              <label className="grid gap-1 text-sm font-semibold">Followers (approx.)<input name="followers" maxLength={30} placeholder="e.g. 5,000" className={input} /></label>
            </div>
            <label className="grid gap-1 text-sm font-semibold">What do you post about?<input name="niche" maxLength={120} placeholder="e.g. mum life, cats, kawaii, home finds" className={input} /></label>
            <label className="grid gap-1 text-sm font-semibold">Anything else? (optional)<textarea name="note" maxLength={600} rows={3} className={input} /></label>
            <button type="submit" className="mt-2 rounded-full bg-[var(--color-accent)] px-7 py-3 font-bold text-[#1a0d2e] shadow-lg hover:brightness-110">Send application</button>
            <p className="text-xs text-[var(--color-muted)]">Commission is paid on orders that are paid and not refunded. Australia, the US and the UAE welcome.</p>
          </form>
        )}
      </section>
    </div>
  );
}
