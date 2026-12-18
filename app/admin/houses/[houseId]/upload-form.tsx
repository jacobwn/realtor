// app/admin/houses/[houseId]/images/upload-form.tsx
"use client";

import { useRef, useState } from "react";
import { confirmUpload, requestUpload } from "./image-actions";

export function UploadForm({ houseId }: { houseId: number }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function onChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;

    setBusy(true);
    setMessage(null);

    try {
      for (const [i, file] of files.entries()) {
        setMessage(`Uploading ${i + 1} of ${files.length}...`);

        const { imageId, url } = await requestUpload(houseId, file.type, file.size);

        const res = await fetch(url, {
          method: "PUT",
          headers: { "Content-Type": file.type }, // must match what was signed
          body: file,
        });
        if (!res.ok) throw new Error(`Upload failed (${res.status})`);

        await confirmUpload(houseId, imageId); // revalidates the list
      }
      setMessage("Done");
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

    return (
    <div className="flex flex-col gap-2">
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        multiple
        disabled={busy}
        onChange={onChange}
        className="border p-2 text-sm"
      />
      {message && <p className="text-sm text-gray-500">{message}</p>}
    </div>
  );
}