import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";

import { LAST_UPDATED } from "@/lib/legal";

import { PageHeader } from "./page-header";

const PAGES = [
  { key: "privacy", label: "Privacy", href: "/privacy" },
  { key: "terms", label: "Terms", href: "/terms" },
] as const;

type LegalKey = (typeof PAGES)[number]["key"];

/**
 * Frame for the Privacy and Terms pages, matching the app's other More screens: tape ruler,
 * sticky header (back to More, since both open from More › Privacy and terms), and a
 * Privacy | Terms switch so either page is one tap from the other.
 *
 * These pages are public (no sign-in), so they don't use AppPage.
 */
export function LegalPage({
  page,
  title,
  summary,
  children,
}: {
  page: LegalKey;
  title: string;
  /** Plain-words version of the page, shown in a card at the top. */
  summary: ReactNode;
  children: ReactNode;
}) {
  return (
    <>
      <div aria-hidden className="tape-ruler sticky top-0 z-20 h-2.5 w-full shrink-0" />
      <main
        style={{ "--ruler-h": "10px" } as CSSProperties}
        className="mx-auto w-full max-w-lg flex-1 px-5 pb-16 text-text"
      >
        <PageHeader back="/more" eyebrow={`Updated ${LAST_UPDATED}`} title={title} />
        <nav aria-label="Legal pages" className="mb-6 grid grid-cols-2 gap-1 rounded-button border border-border bg-surface p-1">
          {PAGES.map((p) => (
            <Link
              key={p.key}
              href={p.href}
              aria-current={p.key === page ? "page" : undefined}
              className={`flex h-10 items-center justify-center rounded-[9px] text-sm font-bold ${
                p.key === page ? "bg-text text-inverse" : "text-muted hover:text-text"
              }`}
            >
              {p.label}
            </Link>
          ))}
        </nav>
        <div className="mb-2 rounded-card border border-border bg-surface p-4 text-[15px] leading-relaxed">
          <p className="mb-1 text-xs font-bold tracking-[0.06em] text-muted uppercase">In short</p>
          {summary}
        </div>
        <div className="flex flex-col gap-4 text-[15px] leading-relaxed">{children}</div>
      </main>
    </>
  );
}

/** A section title inside a legal page. */
export function H2({ children }: { children: ReactNode }) {
  return <h2 className="mt-6 text-lg leading-snug font-extrabold">{children}</h2>;
}

/** Bulleted list with comfortable spacing for long items. */
export function List({ children }: { children: ReactNode }) {
  return <ul className="flex list-disc flex-col gap-2 pl-5 marker:text-muted">{children}</ul>;
}
