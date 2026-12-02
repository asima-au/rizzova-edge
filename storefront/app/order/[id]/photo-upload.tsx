"use client";
import { useEffect, useState } from "react";

type Item = { id: number; title: string; uploaded: boolean };

/** Shown on the order confirmation page when the order has personalised gifts. */
export function PhotoUpload({ orderId }: { orderId: string }) {
  const [sid, setSid] = useState("");
  const [items, setItems] = useState<Item[]>([]);
  const [msg, setMsg] = useState<Record<number, string>>({});
  const [busy, setBusy] = useState<number | null>(null);

  useEffect(() => {
    const s = new URLSearchParams(window.location.search).get("session_id") ?? "";
    setSid(s);
    if (!s) return;
    // The webhook may land a moment after the redirect: try a few times.
    let tries = 0;
    const load = () => fetch(`/api/photos/${orderId}?session_id=${encodeURIComponent(s)}`).then((r) => r.json()).then((d) => {
      if (d.items?.length) setItems(d.items);
      else if (++tries < 4) setTimeout(load, 2500);
    }).catch(() => {});
    load();
  }, [orderId]);

  if (!items.length) return null;

  async function upload(e: React.FormEvent<HTMLFormElement>, item: Item) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    fd.set("session_id", sid); fd.set("item_id", String(item.id));
    setBusy(item.id);
    const r = await fetch(`/api/photos/${orderId}`, { method: "POST", body: fd }).catch(() => null);
    const d = r ? await r.json().catch(() => ({})) : {};
    setBusy(null);
    if (r?.ok) { setItems((xs) => xs.map((x) => (x.id === item.id ? { ...x, uploaded: true } : x))); setMsg((m) => ({ ...m, [item.id]: "Got it, thank you! 🎉" })); }
    else setMsg((m) => ({ ...m, [item.id]: d.error ?? "Upload failed. Please try again, or email your photo to support@rizzova.com." }));
  }

  return (
    <div className="mx-auto mt-6 max-w-lg rounded-[var(--radius-panel)] border-2 border-[#c9a14a] bg-white p-6 text-left">
      <h2 className="font-[family-name:var(--font-serif)] text-2xl">📸 Upload your photo</h2>
      <p className="mt-1 text-sm text-[var(--color-muted)]">Your order has a personalised gift. Upload a clear, well-lit photo (JPG, PNG or HEIC, up to 8 MB). We start making it as soon as we have it.</p>
      {items.map((it) => (
        <form key={it.id} onSubmit={(e) => upload(e, it)} className="mt-4 grid gap-2 border-t border-black/10 pt-4">
          <p className="font-semibold">{it.title}</p>
          {it.uploaded ? <p className="text-sm font-semibold text-[#3d5a1e]">✓ Photo received. You can upload again to replace it.</p> : null}
          <input type="file" name="photo" accept="image/jpeg,image/png,image/webp,image/heic,image/heif" required className="text-sm" />
          <input name="note" maxLength={300} placeholder="Optional note (e.g. name to add, which pet)" className="rounded-lg border border-black/15 px-3 py-2 text-sm" />
          <button disabled={busy === it.id} className="btn-brutal h-10 px-4 disabled:opacity-60">{busy === it.id ? "Uploading…" : "Upload photo"}</button>
          {msg[it.id] && <p className="text-sm">{msg[it.id]}</p>}
        </form>
      ))}
    </div>
  );
}
