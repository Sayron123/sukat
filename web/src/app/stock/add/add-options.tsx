import Link from "next/link";

import { Icon, type IconName } from "@/components/icons";
import { PageHeader } from "@/components/page-header";

const OPTIONS: { href: string; icon: IconName; title: string; help: string }[] = [
  { href: "/stock/new", icon: "edit", title: "Type it in", help: "Add one product at a time" },
  { href: "/scan", icon: "camera", title: "Photo of your list", help: "Write it by hand, then take a photo" },
  { href: "/stock/upload", icon: "upload", title: "Upload a file", help: "CSV or Excel from your phone or computer" },
];

const EXAMPLE = [
  ["Cement 40kg", "10", "bag", "₱250"],
  ["Rebar 10mm", "50", "pc", "₱185"],
  ["Nail 2in", "5", "kg", "₱95"],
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
        <h2 id="list-format" className="text-[17px] font-bold text-text">
          Write your list like this
        </h2>
        <p className="mt-1 text-sm text-muted">Same order for a photo or a file. One product per line.</p>
        <table className="mt-4 w-full table-fixed overflow-hidden rounded-button bg-background text-left text-[15px]">
          <thead>
            <tr className="text-xs font-bold tracking-[0.06em] text-muted uppercase">
              <th scope="col" className="w-[46%] px-3 py-2.5 font-bold">Product</th>
              <th scope="col" className="px-1 py-2.5 text-right font-bold">Qty</th>
              <th scope="col" className="px-2 py-2.5 font-bold">Unit</th>
              <th scope="col" className="px-3 py-2.5 text-right font-bold">Cost</th>
            </tr>
          </thead>
          <tbody>
            {EXAMPLE.map((r) => (
              <tr key={r[0]} className="border-t border-border">
                <td className="truncate px-3 py-2.5 font-semibold text-text">{r[0]}</td>
                <td className="px-1 py-2.5 text-right tabular-nums text-text">{r[1]}</td>
                <td className="px-2 py-2.5 text-muted">{r[2]}</td>
                <td className="px-3 py-2.5 text-right tabular-nums text-text">{r[3]}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <ul className="mt-4 flex flex-col gap-2 text-sm text-muted">
          <li className="flex gap-2">
            <Icon name="check" size={18} className="mt-px shrink-0 text-green-text" />
            Only the product name is required. In a file, you can also add a Selling price column.
          </li>
          <li className="flex gap-2">
            <Icon name="check" size={18} className="mt-px shrink-0 text-green-text" />
            For a photo: write clearly with a dark pen, on plain paper.
          </li>
        </ul>
      </section>
    </>
  );
}
