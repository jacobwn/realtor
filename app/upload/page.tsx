"use client";

import { useState } from "react";

export default function UploadPage() {
  const [status, setStatus] = useState("");
  const [imageUrl, setImageUrl] = useState<string | null>(null);

  async function onFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setStatus("Uploading…");
      const form = new FormData();
      form.append("file", file);

      const res = await fetch("/api/images", { method: "POST", body: form });
      if (!res.ok) throw new Error(`Upload failed (${res.status})`);
      const { key } = await res.json();

      setStatus("Loading preview…");
      const view = await fetch(`/api/images?key=${encodeURIComponent(key)}`);
      if (!view.ok) throw new Error(`Failed to get view link (${view.status})`);
      setImageUrl((await view.json()).url);

      setStatus("Done");
    } catch (err) {
      setStatus(err instanceof Error ? err.message : "Something went wrong");
    }
  }

  return (
    <div className="mx-auto mt-24 flex max-w-xs flex-col gap-3">
      <input type="file" accept="image/*" onChange={onFileChange} className="border p-2" />
      {status && <p className="text-sm">{status}</p>}
      {imageUrl && <img src={imageUrl} alt="Uploaded" className="w-full" />}
    </div>
  );
}