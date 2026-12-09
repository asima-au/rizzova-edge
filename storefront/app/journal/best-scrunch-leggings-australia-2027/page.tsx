import type { Metadata } from "next";
import Link from "next/link";
import { postBySlug } from "@/lib/journal";
import { SITE_URL } from "@/lib/site";

const post = postBySlug("best-scrunch-leggings-australia-2027")!;
const url = `${SITE_URL}/journal/${post.slug}`;

export const metadata: Metadata = {
  title: { absolute: post.title },
  description: post.description,
  alternates: { canonical: `/journal/${post.slug}` },
  openGraph: { type: "article", title: post.title, description: post.description, url },
};

export default function ScruntchLeggingsGuide() {
  const jsonLd = {
    "@context": "https://schema.org", "@type": "Article", headline: post.title, description: post.description,
    datePublished: post.published, dateModified: post.updated, mainEntityOfPage: url,
    author: { "@type": "Organization", name: "Rizzova", url: SITE_URL },
    publisher: { "@type": "Organization", name: "Rizzova", url: SITE_URL, logo: { "@type": "ImageObject", url: `${SITE_URL}/brand/logo-mark.png` } },
  };
  return (
    <article className="container-x max-w-3xl pt-10 pb-16 [&_h2]:mt-10 [&_h2]:font-[family-name:var(--font-display)] [&_h2]:text-2xl [&_h2]:font-bold [&_p]:mt-4 [&_p]:leading-relaxed [&_li]:mt-2 [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:pl-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <p className="text-xs font-bold uppercase tracking-[.14em] text-[var(--color-accent)]"><Link href="/journal">Rizzova Journal</Link> · Buying guide</p>
      <h1 className="mt-2 font-[family-name:var(--font-display)] text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">{post.title}</h1>
      <p className="!mt-3 text-sm text-[var(--color-muted)]">Published 9 December 2026 · By the Rizzova team</p>
      <p>
        New year, new routine: Australians search for gym leggings, scrunch leggings and seamless leggings thousands of times a month, and the right pair is the one you reach for every day.
        Here is a short, honest checklist for choosing leggings, whatever you spend.
      </p>
      <h2>1. Know the style you want</h2>
      <ul>
        <li><b>Scrunch leggings</b> have a gathered seam at the back for a flattering shape.</li>
        <li><b>Seamless leggings</b> are knitted in one piece with no side seams, so they feel smooth and stretch with you.</li>
        <li><b>Textured or ribbed leggings</b> add a honeycomb or rib pattern for a different look from plain black.</li>
        <li><b>High-waisted</b> styles sit at or above the navel and stay put during squats and yoga.</li>
      </ul>
      <h2>2. Check the fabric and the waistband</h2>
      <p>Look for a stretchy nylon or polyester blend with elastane, and a wide waistband that does not roll. If a listing does not name the fabric, ask before you buy.</p>
      <h2>3. Sizing: read the size chart, and size up if you are between sizes</h2>
      <p>Many activewear brands, especially those that ship from overseas, run one to two sizes smaller than Australian sizing. Measure your waist and hips and compare them with the size chart rather than guessing. If you are between sizes, order the larger one.</p>
      <h2>4. Do the five-minute fit test</h2>
      <ul>
        <li>Squat in front of a mirror: is the fabric opaque?</li>
        <li>Lift your arms and bend forward: does the waistband stay in place?</li>
        <li>Walk around: any seams that rub?</li>
      </ul>
      <h2>5. Wash them well</h2>
      <p>Wash inside out in cold water, skip fabric softener and hang them to dry. They will hold their shape and stretch for much longer.</p>
      <h2>Our picks for the new year</h2>
      <p>
        We stock two styles: <Link href="/product/textured-high-waist-leggings-3d-honeycomb-scrunch-1005011820744630" className="font-semibold underline">textured high-waist honeycomb scrunch leggings</Link> from A$25.99
        and <Link href="/product/nclagen-yoga-leggings-women-seamless-sports-pants-low-ribbed-band-gym-cloth" className="font-semibold underline">seamless ribbed yoga leggings</Link> from A$43.99.
        Both ship free across Australia and take 2–3 weeks to arrive. Sizes run small, so order one size up. As change-of-mind and wrong-size returns are not accepted, check the size chart first.
      </p>
      <p>
        Planning your 2027 goals? Browse the full <Link href="/gifts/new-year-new-you" className="font-semibold underline">New Year, new you edit</Link>, including a 2027 planner with habit tracker.
      </p>
    </article>
  );
}
