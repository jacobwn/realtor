"use client";
import { useEffect, useState } from "react";

type Food = { id: number; userId: string; name: string };

export default function FoodsPage() {
  const [foods, setFoods] = useState<Food[]>([]);
  const [name, setName] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/foods")
      .then((res) => {
        if (!res.ok) throw new Error("Please log in first");
        return res.json();
      })
      .then(setFoods)
      .catch((err) => setError(err.message));
  }, []);

  async function addFood(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    const res = await fetch("/api/foods", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });

    if (!res.ok) {
      const data = await res.json();
      setError(data.error ?? "Something went wrong");
      return;
    }

    const food: Food = await res.json();
    setFoods([...foods, food]);
    setName("");
  }

  return (
    <div className="mx-auto mt-24 flex max-w-xs flex-col gap-3">
      <ul className="list-disc pl-5">
        {foods.map((f) => (
          <li key={f.id}>{f.name}</li>
        ))}
      </ul>

      <form onSubmit={addFood} className="flex flex-col gap-3">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Add a food"
          className="border p-2"
        />
        <button className="bg-black p-2 text-white">Add</button>
      </form>

      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}