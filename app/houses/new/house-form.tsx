'use client';

import { useState } from 'react';

export function HouseForm() {
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPending(true);
    setMessage(null);

    const form = e.currentTarget;
    const data = Object.fromEntries(new FormData(form));

    try {
      const res = await fetch('/api/houses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const json = await res.json();

      if (res.ok) {
        setMessage({ ok: true, text: `House ${json.address} uploaded.` });
        form.reset();
      } else {
        setMessage({ ok: false, text: json.error ?? 'Something went wrong.' });
      }
    } catch {
      setMessage({ ok: false, text: 'Network error. Try again.' });
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="mx-auto mt-24 flex max-w-xs flex-col gap-3">
      <input name="address" placeholder="Address" required className="border p-2" />
      <input name="contactDetails" placeholder="Contact details" required className="border p-2" />
      <textarea name="findersComment" placeholder="Your comment" rows={4} className="border p-2" />

      <button disabled={pending} className="bg-black p-2 text-white disabled:opacity-50">
        {pending ? 'Uploading…' : 'Upload'}
      </button>

      {message && (
        <p className={`text-sm ${message.ok ? 'text-green-600' : 'text-red-600'}`}>
          {message.text}
        </p>
      )}
    </form>
  );
}