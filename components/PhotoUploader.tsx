"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { uploadProductPhoto } from "@/app/admin/actions";

// Shrinks each photo in the browser (max 1600 px) so phone photos upload fast and stay under the host's size limit.
async function shrink(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  const blob: Blob | null = await new Promise((r) => c.toBlob(r, "image/webp", 0.85));
  if (blob && blob.type === "image/webp") return blob;
  const jpg: Blob | null = await new Promise((r) => c.toBlob(r, "image/jpeg", 0.85));
  if (!jpg) throw new Error("shrink");
  return jpg;
}

export default function PhotoUploader({ slug, room }: { slug: string; room: number }) {
  const ref = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const [msg, setMsg] = useState(""), [busy, setBusy] = useState(false);
  async function go(files: FileList | null) {
    if (!files?.length) return;
    const list = Array.from(files).slice(0, room);
    setBusy(true); setMsg("");
    let ok = 0, err = "";
    for (const file of list) {
      setMsg(`Uploading ${ok + 1} of ${list.length}…`);
      try {
        const blob = await shrink(file);
        const fd = new FormData(); fd.set("slug", slug); fd.set("photo", new File([blob], "p." + (blob.type === "image/webp" ? "webp" : "jpg"), { type: blob.type }));
        const r = await uploadProductPhoto(fd);
        if (r.ok) ok++; else { err = r.error ?? "Upload failed"; break; }
      } catch { err = "That file is not a photo this browser can read."; break; }
    }
    setBusy(false);
    setMsg(err ? `${ok ? ok + " added. " : ""}${err}` : `${ok} photo${ok === 1 ? "" : "s"} added.`);
    if (ref.current) ref.current.value = "";
    router.refresh();
  }
  if (room <= 0) return <p className="adm-muted">Limit reached (6 uploaded photos). Delete one to add another.</p>;
  return (
    <div>
      <input ref={ref} type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={busy} onChange={(e) => go(e.target.files)} aria-label="Choose photos to upload" />
      <p className="adm-muted" role="status">{msg || `You can add ${room} more. Big phone photos are shrunk automatically.`}</p>
    </div>
  );
}
