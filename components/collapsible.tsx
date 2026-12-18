// app/houses/collapsible.tsx
"use client";

import { useId, useState, type ReactNode } from "react";

export function Collapsible({
  title,
  children,
  defaultOpen = false,
}: {
  title: ReactNode;
  children: ReactNode;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const panelId = useId();

  return (
    <div className="my-1">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((o) => !o)}
        className="-mx-2 flex items-center gap-2 rounded-md px-2 py-1 text-left text-sm font-medium text-neutral-700 transition-colors hover:bg-neutral-100 hover:text-neutral-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-400"
      >
        <svg
          viewBox="0 0 20 20"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          className={`size-4 shrink-0 text-neutral-400 transition-transform duration-200 ${
            open ? "rotate-90" : ""
          }`}
        >
          <path d="m8 5 5 5-5 5" />
        </svg>
        {title}
      </button>

      {/* grid-rows 0fr -> 1fr animates height; content stays in the DOM */}
      <div
        id={panelId}
        inert={!open}
        className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out ${
          open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
        }`}
      >
        <div className="overflow-hidden">
          <div className="mt-1 ml-2 border-l border-neutral-200 pb-1 pl-4 text-sm text-neutral-600">
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}