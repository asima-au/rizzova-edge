import { NextResponse, type NextRequest } from "next/server";

const API = process.env.RIZZOVA_API_URL?.replace(/\/$/, "") ?? "";

/** POST /api/partners: plain HTML form from /partners, forwarded to the Worker, then back to the page. */
export async function POST(req: NextRequest): Promise<NextResponse> {
  const origin = req.headers.get("origin");
  if (origin && new URL(origin).host !== req.nextUrl.host) return NextResponse.json({ error: "Cross-site request blocked" }, { status: 403 });
  const form = await req.formData();
  const body = Object.fromEntries(["name", "email", "handle", "platform", "followers", "niche", "note", "website"].map((k) => [k, String(form.get(k) ?? "")]));
  let ok = false;
  if (API) {
    try {
      const res = await fetch(`${API}/api/partners/apply`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
      ok = res.ok;
    } catch {
      ok = false;
    }
  }
  return NextResponse.redirect(new URL(`/partners?${ok ? "sent=1" : "error=1"}#apply`, req.nextUrl.origin), 303);
}
