export default function Home() {
  return (
    <div className="mx-auto mt-24 flex max-w-xs flex-col gap-3">
      <a
        href="/api/export"
        download
        className="bg-black p-2 text-center text-white"
      >
        Download Excel
      </a>
    </div>
  );
}