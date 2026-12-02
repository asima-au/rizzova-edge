import { NextResponse, type NextRequest } from "next/server";

const API = process.env.RIZZOVA_API_URL?.replace(/\/$/, "") ?? "";

/** Proxy for personalised-gift photo uploads from the order page to the Worker. */
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }): Promise<NextResponse> {
  const { id } = await params;
  const sid = req.nextUrl.searchParams.get("session_id") ?? "";
  if (!API) return NextResponse.json({ items: [] });
  const res = await fetch(`${API}/api/photos/${encodeURIComponent(id)}?session_id=${encodeURIComponent(sid)}`, { cache: "no-store" }).catch(() => null);
  return NextResponse.json(res?.ok ? await res.json() : { items: [] });
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }): Promise<NextResponse> {
  const { id } = await params;
  const origin = req.headers.get("origin");
  if (origin && new URL(origin).host !== req.nextUrl.host) return NextResponse.json({ error: "Cross-site request blocked" }, { status: 403 });
  if (!API) return NextResponse.json({ error: "Upload unavailable" }, { status: 503 });
  const form = await req.formData();
  const res = await fetch(`${API}/api/photos/${encodeURIComponent(id)}`, { method: "POST", body: form }).catch(() => null);
  if (!res) return NextResponse.json({ error: "Upload failed, please try again." }, { status: 502 });
  return NextResponse.json(await res.json().catch(() => ({})), { status: res.status });
}
