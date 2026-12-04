import Link from "next/link";

import { Icon, type IconName } from "@/components/icons";
import { PageHeader } from "@/components/page-header";

const OPTIONS: { href: string; icon: IconName; title: string; help: string }[] = [
  { href: "/stock/new", icon: "edit", title: "Type it in", help: "Add one product at a time" },
  { href: "/scan", icon: "camera", title: "Photo of your list", help: "Write it by hand, then take a photo" },
  { href: "/stock/upload", icon: "upload", title: "Upload a file", help: "CSV or Excel from your phone or computer" },
];

export function AddOptions() {
  return (
    <>
      <PageHeader eyebrow="Products" title="Add products" back="/stock" />
      <ul className="flex flex-col gap-3">
        {OPTIONS.map((o) => (
          <li key={o.href}>
            <Link
              href={o.href}
              className="flex min-h-[84px] items-center gap-4 rounded-card border border-border bg-surface p-4 text-text hover:bg-border/40"
            >
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-background text-accent-text">
                <Icon name={o.icon} size={24} />
              </span>
              <span className="min-w-0 flex-1">
                <b className="block text-base">{o.title}</b>
                <span className="mt-0.5 block text-sm text-muted">{o.help}</span>
              </span>
              <Icon name="chevron" size={20} className="shrink-0 text-muted" />
            </Link>
          </li>
        ))}
      </ul>

      <section className="mt-6 rounded-card bg-surface p-4" aria-labelledby="list-format">
        <h2 id="list-format" className="text-xs font-bold tracking-[0.06em] text-muted uppercase">
          How to write your list
        </h2>
        <p className="mt-2 text-sm text-muted">One product per line, in this order:</p>
        <p className="mt-2 text-[15px] font-bold">Name · Qty · Unit · Price</p>
        <div className="mt-3 rounded-button bg-background px-3 py-2.5 font-mono text-sm leading-relaxed text-text">
          <p>Cement 40kg · 10 · bag · 250</p>
          <p>Rebar 10mm · 50 · pc · 185</p>
          <p>Nail 2in · 5 · kg · 95</p>
        </div>
        <p className="mt-3 text-sm text-muted">
          Write clearly with a dark pen. Qty and Price can be left out. A file uses the same columns.
        </p>
      </section>
    </>
  );
}
