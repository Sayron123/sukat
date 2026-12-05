import Link from "next/link";
import type { ReactNode } from "react";

/** The main tabs. Pages without a tab (forms, scan, staff, history) show a back arrow instead. */
export type Tab = "home" | "stock" | "ai" | "more";

const line = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

/** Tab icons from the v2 design: 2px line icons, and Sukat's tape-measure face for Ask Sukat. */
const TAB_ICONS: Record<Tab, ReactNode> = {
  home: (
    <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" {...line}>
      <path d="M3 11l9-7 9 7" />
      <path d="M5 10v10h14V10" />
    </svg>
  ),
  stock: (
    <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" {...line}>
      <path d="M3 7l9-4 9 4v10l-9 4-9-4z" />
      <path d="M3 7l9 4 9-4" />
      <path d="M12 11v10" />
    </svg>
  ),
  ai: (
    <svg width="26" height="26" viewBox="12 14 94 94" aria-hidden="true">
      <rect x="44" y="20" width="20" height="12" rx="4" fill="currentColor" />
      <path d="M84 84 H98" fill="none" stroke="currentColor" strokeWidth="15" />
      <rect x="90" y="80" width="16" height="8" rx="2" fill="currentColor" transform="rotate(90 98 84)" />
      <rect x="20" y="28" width="68" height="66" rx="22" fill="currentColor" stroke="currentColor" strokeWidth="5" />
      <circle cx="54" cy="62" r="23" fill="var(--color-background)" stroke="currentColor" strokeWidth="4" />
      <circle cx="43" cy="60" r="4.5" fill="currentColor" />
      <circle cx="65" cy="60" r="4.5" fill="currentColor" />
      <path d="M46 70 Q54 77 62 70" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
    </svg>
  ),
  more: (
    <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" {...line}>
      <path d="M4 7h16" />
      <path d="M4 12h16" />
      <path d="M4 17h16" />
    </svg>
  ),
};

const TABS: { key: Tab; label: string; href: string }[] = [
  { key: "home", label: "Home", href: "/" },
  { key: "stock", label: "Stock", href: "/stock" },
  { key: "ai", label: "Ask Sukat", href: "/ai" },
  { key: "more", label: "More", href: "/more" },
];

/** Bottom tab bar (68px). Static, so it renders instantly. */
export function BottomNav({ active }: { active: Tab }) {
  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-background">
      <div className="mx-auto grid h-[68px] max-w-lg grid-cols-4">
        {TABS.map((t) => {
          const on = active === t.key;
          return (
            <Link
              key={t.key}
              href={t.href}
              aria-current={on ? "page" : undefined}
              className={`flex flex-col items-center gap-1 pb-2 text-xs press-sm ${
                on ? "font-bold text-text" : "font-medium text-muted hover:text-text"
              }`}
            >
              <span
                aria-hidden
                className={`mb-1.5 h-1 w-8 rounded-b-[4px] transition-colors duration-200 ${on ? "bg-accent-text" : "bg-transparent"}`}
              />
              <span className="grid h-[26px] place-items-center">{TAB_ICONS[t.key]}</span>
              <span>{t.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
