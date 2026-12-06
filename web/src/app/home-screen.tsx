"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";

import { Icon } from "@/components/icons";
import { InstallCard } from "@/components/install-app";
import { Mascot, MascotMessage } from "@/components/mascot";
import { PageHeader } from "@/components/page-header";
import { Avatar, Badge, Card } from "@/components/ui";
import { TXN_TITLE } from "@/lib/labels";
import { api } from "@/lib/api-client";
import { STORE_TZ } from "@/lib/dates";
import { formatCount, formatPeso, formatShortWhen } from "@/lib/format";
import {
  type LowStockItem,
  type Me,
  type SalesSummary,
  type ScansToReview,
  type TransactionPage,
  type TransactionType,
} from "@/lib/types";

const RECENT = 5;
const noopSubscribe = () => () => {};
// Today's date in store time ("" during server render, so no mismatch).
const todayText = () =>
  new Date().toLocaleDateString("en-PH", { timeZone: STORE_TZ, weekday: "long", day: "numeric", month: "long" });

/**
 * Home tab: today's sales (vs yesterday up to the same time), low stock and photos to
 * review, and recent activity. Each card opens its full list.
 */
export function HomeScreen() {
  const [me, setMe] = useState<Me | null>(null);
  const today = useSyncExternalStore(noopSubscribe, todayText, () => "");
  const [recent, setRecent] = useState<TransactionPage | null | "error">(null);
  const [sales, setSales] = useState<SalesSummary | null | "error">(null);
  const [low, setLow] = useState<Count>(null);
  const [toReview, setToReview] = useState<Count>(null);

  useEffect(() => {
    api<Me>("auth/me").then(setMe, () => {});
    api<TransactionPage>("transactions?page=1").then(setRecent, () => setRecent("error"));
    // No dates = today in Manila (the server decides, so the phone's clock doesn't matter).
    api<SalesSummary>("reports/sales-summary").then(setSales, () => setSales("error"));
    api<LowStockItem[]>("reports/low-stock").then(
      (r) => setLow({ n: r.length, more: false }),
      () => setLow("error"),
    );
    api<ScansToReview>("reports/scans-to-review").then(
      (r) => setToReview({ n: r.items.length, more: r.has_more }),
      () => setToReview("error"),
    );
  }, []);

  return (
    <>
      <PageHeader
        eyebrow={today || " "}
        title={me?.store_name ?? "Sukat"}
        action={
          me && (
            <Link href="/more" aria-label="Account and settings" className="rounded-full press-sm">
              <Avatar name={me.full_name} accent />
            </Link>
          )
        }
      />

      <Link
        href="/transactions?range=today&type=sale"
        className="mb-3.5 flex items-end justify-between gap-3 rounded-[20px] border border-border bg-surface p-4 text-text press hover:bg-border/40 motion-safe:animate-rise"
      >
        <span className="min-w-0">
          <span className="flex items-center gap-2 text-sm font-semibold text-muted">
            Today’s sales
            {sales && sales !== "error" && <ChangeBadge summary={sales} />}
          </span>
          <strong className="mt-1 block text-4xl leading-tight font-extrabold tracking-[-0.01em]">
            {sales === null ? "…" : sales === "error" ? "—" : formatPeso(sales.total_centavos)}
          </strong>
          <span className="mt-1 block text-[13px] text-muted">
            {sales === "error" ? "Could not load sales." : sales ? salesCount(sales) : " "}
          </span>
        </span>
        {sales && sales !== "error" && (
          <span className="flex shrink-0 flex-col items-end gap-0.5 rounded-xl bg-background px-2.5 py-2">
            <span className="text-xs text-muted">{comparedLabel(sales)}</span>
            <span className="text-[15px] font-bold">{formatPeso(sales.previous.total_centavos)}</span>
          </span>
        )}
      </Link>

      <NeedsYouCard low={low} toReview={toReview} />

      <InstallCard />

      <div className="mb-2 flex items-center justify-between">
        <h2 className="text-[17px] font-extrabold text-text">Recent activity</h2>
        <Link href="/transactions" className="flex min-h-10 items-center text-sm font-bold text-accent-text">
          View all
        </Link>
      </div>

      {recent === null ? (
        <p className="text-muted">Loading…</p>
      ) : recent === "error" ? (
        <p className="text-red">Could not load recent activity.</p>
      ) : recent.items.length === 0 ? (
        <Card>
          <MascotMessage emote="empty">No sales or deliveries yet. Scan a receipt to get started.</MascotMessage>
        </Card>
      ) : (
        <ul className="stagger overflow-hidden rounded-[20px] border border-border bg-surface">
          {recent.items.slice(0, RECENT).map((t, i) => {
            const voided = t.status === "voided";
            const sale = t.type === "sale";
            return (
              <li key={t.id} className={i > 0 ? "mx-3.5 border-t border-border" : "mx-3.5"}>
                <Link href={`/transactions/${t.id}`} className="-mx-3.5 flex min-h-15 items-center gap-3 px-3.5 py-3 transition-colors duration-150 hover:bg-border/40 active:bg-border/60">
                  <span
                    className={`grid h-9 w-9 shrink-0 place-items-center rounded-[10px] bg-tile ${
                      sale && !voided ? "text-green-text" : "text-text"
                    }`}
                  >
                    <Icon name={sale ? "receipt" : "box"} size={20} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5">
                      <b className="text-[15px] text-text">{TXN_TITLE[t.type]}</b>
                      {voided && <Badge tone="red">Voided</Badge>}
                    </span>
                    <small className="mt-0.5 block truncate text-[13px] text-muted">
                      {t.item_count} item{t.item_count === 1 ? "" : "s"} · {formatShortWhen(t.created_at)}
                    </small>
                  </span>
                  {t.total_centavos > 0 && (
                    <span className="shrink-0 text-right">
                      <strong
                        className={`block text-[15px] font-extrabold ${
                          voided ? "text-subtle line-through" : sale ? "text-green-text" : "text-text"
                        }`}
                      >
                        {sale && !voided ? "+" : ""}
                        {formatPeso(t.total_centavos)}
                      </strong>
                      {AMOUNT_NOTE[t.type] && <small className="text-xs text-muted">{AMOUNT_NOTE[t.type]}</small>}
                    </span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}

/**
 * "+12%" (green), "−8%" (red) or "0%" against `compared_to` ("same time yesterday": the
 * server cuts yesterday at this time of day, so a quiet morning doesn't look like a drop).
 * Nothing to compare = no badge.
 */
function ChangeBadge({ summary }: { summary: SalesSummary }) {
  const pct = summary.change_pct;
  if (pct === null) return null;
  const tone = pct > 0 ? "green" : pct < 0 ? "red" : "neutral";
  const text = `${pct > 0 ? "+" : pct < 0 ? "−" : ""}${Math.abs(pct)}%`;
  return (
    <Badge tone={tone} aria-label={`${text} compared with ${summary.compared_to}`}>
      {text}
    </Badge>
  );
}

const AMOUNT_NOTE: Partial<Record<TransactionType, string>> = { sale: "money in", stock_in: "stock value" };

function salesCount(sales: SalesSummary): string {
  return sales.sales_count === 0
    ? "No sales yet today"
    : `${sales.sales_count} sale${sales.sales_count === 1 ? "" : "s"} today`;
}

/** "Same time yesterday" from the server, shown the way the design words it. */
function comparedLabel(sales: SalesSummary): string {
  if (sales.compared_to === "same time yesterday") return "Yesterday, same time";
  return sales.compared_to.charAt(0).toUpperCase() + sales.compared_to.slice(1);
}

type Count = { n: number; more: boolean } | "error" | null;

const needsCardClass = "mb-6 rounded-[20px] bg-surface motion-safe:animate-rise [animation-delay:60ms]";

const TONES = {
  red: { icon: "alert", tile: "bg-red-soft text-red" },
  amber: { icon: "checklist", tile: "bg-amber-soft text-amber-text" },
} as const;

function NeedsYouCard({ low, toReview }: { low: Count; toReview: Count }) {
  if (low === null || toReview === null) {
    return <div className={`${needsCardClass} border border-border p-4 text-sm text-muted`}>Checking what needs you…</div>;
  }
  if (low === "error" && toReview === "error") {
    return <div className={`${needsCardClass} border border-border p-4 text-sm text-red`}>Could not load what needs you.</div>;
  }
  const rows: { href: string; tone: keyof typeof TONES; text: string; detail: string; action: string }[] = [];
  if (low === "error")
    rows.push({ href: "/stock/low", tone: "red", text: "Could not load low stock", detail: "Tap to open the list", action: "Open" });
  else if (low.n > 0)
    rows.push({
      href: "/stock/low",
      tone: "red",
      text: `${low.n} ${low.n === 1 ? "product is" : "products are"} low on stock`,
      detail: "See what to reorder",
      action: "See list",
    });
  if (toReview === "error")
    rows.push({ href: "/scans/review", tone: "amber", text: "Could not load scans to check", detail: "Tap to open the list", action: "Open" });
  else if (toReview.n > 0)
    rows.push({
      href: "/scans/review",
      tone: "amber",
      text: `Check ${formatCount(toReview.n, toReview.more)} scanned ${toReview.n === 1 && !toReview.more ? "receipt" : "receipts"}`,
      detail: "Read but not saved yet",
      action: "Review",
    });

  if (rows.length === 0) {
    return (
      <div className={`${needsCardClass} flex items-center gap-3 border border-border p-3`}>
        <Mascot emote="happy" size={56} alt="" />
        <span className="text-[15px] font-bold text-text">Nothing needs you right now</span>
      </div>
    );
  }

  return (
    <div className={`${needsCardClass} flex flex-col gap-2.5 border-[1.5px] border-amber-line p-3.5`}>
      <div className="flex items-center justify-between">
        <h2 className="text-[17px] font-extrabold text-text">Needs you</h2>
        {/* aria-label is ignored on a plain span, so the spoken words go in sr-only text. */}
        <span className="grid h-6 min-w-6 place-items-center rounded-full bg-amber-soft px-2 text-[13px] font-extrabold text-amber-text">
          {rows.length}
          <span className="sr-only">{rows.length === 1 ? " thing" : " things"}</span>
        </span>
      </div>
      <ul className="flex flex-col gap-2">
        {rows.map((r) => (
          <li key={r.href}>
            <Link
              href={r.href}
              className="flex min-h-15 items-center gap-3 rounded-[14px] bg-background px-3 py-2.5 text-text press hover:bg-border/40"
            >
              <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-[10px] ${TONES[r.tone].tile}`}>
                <Icon name={TONES[r.tone].icon} size={20} />
              </span>
              <span className="min-w-0 flex-1">
                <b className="block text-[15px]">{r.text}</b>
                <small className="mt-0.5 block text-[13px] text-muted">{r.detail}</small>
              </span>
              <span className="grid h-9 shrink-0 place-items-center rounded-[10px] bg-text px-3.5 text-sm font-bold text-background">
                {r.action}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
