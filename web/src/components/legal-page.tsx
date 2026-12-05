import Link from "next/link";
import type { ReactNode } from "react";

import { LAST_UPDATED } from "@/lib/legal";

import { Icon } from "./icons";
import { backClass } from "./page-header";

export function LegalPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-6 pt-6 pb-16 text-text">
      {/* Opened from More › Privacy and terms, so back returns there. */}
      <Link href="/more" aria-label="Go back" className={backClass}>
        <Icon name="arrow" />
      </Link>
      <h1 className="mt-3 text-[28px] leading-tight font-bold">{title}</h1>
      <p className="mt-2 text-sm text-muted">Last updated {LAST_UPDATED}</p>
      <div className="legal mt-8 flex flex-col gap-4 text-[15px] leading-relaxed">{children}</div>
      <p className="mt-10 flex gap-4 text-sm text-muted">
        <Link href="/privacy" className="underline">
          Privacy
        </Link>
        <Link href="/terms" className="underline">
          Terms
        </Link>
      </p>
    </main>
  );
}

export function H2({ children }: { children: ReactNode }) {
  return <h2 className="mt-6 text-lg font-bold">{children}</h2>;
}

export function List({ children }: { children: ReactNode }) {
  return <ul className="flex list-disc flex-col gap-2 pl-5">{children}</ul>;
}
