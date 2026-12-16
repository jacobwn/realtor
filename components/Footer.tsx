import { cacheLife } from "next/cache";

export default async function Footer() {
  "use cache";
  cacheLife("days"); // revalidates often enough to roll over on Jan 1

  return (
    <footer className="border-t border-gray-200">
      <div className="mx-auto max-w-5xl px-4 py-6 text-center text-sm text-gray-500">
        © {new Date().getFullYear()} MySite. All rights reserved.
      </div>
    </footer>
  );
}