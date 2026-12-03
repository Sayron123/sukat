"use client";

import { useState } from "react";

import { ActionDock } from "@/components/action-dock";
import { PageHeader } from "@/components/page-header";
import { SukatMascot } from "@/components/sukat-mascot";
import { Button } from "@/components/ui";
import { ApiError, api } from "@/lib/api-client";
import { formatPeso, pesosToCentavos, unitLabel } from "@/lib/format";
import type { Transaction, TransactionItem } from "@/lib/types";

export function unpricedItems(txn: Transaction): TransactionItem[] {
  const seen = new Set<string>();
  return txn.items.filter((i) => {
    if (i.product_price_centavos !== null || seen.has(i.product_id)) return false;
    seen.add(i.product_id);
    return true;
  });
}

export function PriceStep({ txn, onDone }: { txn: Transaction; onDone: () => void }) {
  const [items, setItems] = useState(() => unpricedItems(txn));
  const [prices, setPrices] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showErrors, setShowErrors] = useState(false);

  const parsed = items.map((i) => ({ item: i, centavos: pesosToCentavos(prices[i.product_id] ?? "") }));
  const filled = parsed.filter((p) => typeof p.centavos === "number");
  const invalid = parsed.some((p) => p.centavos === undefined);
  const count = items.length;

  async function save() {
    setShowErrors(true);
    if (invalid) return setError("Fix the prices marked in red.");
    if (filled.length === 0) return setError("Type at least one price, or tap Skip.");
    setSaving(true);
    setError(null);
    const results = await Promise.allSettled(
      filled.map((p) =>
        api(`products/${p.item.product_id}`, {
          method: "PATCH",
          body: JSON.stringify({ price_centavos: p.centavos }),
        }),
      ),
    );
    setSaving(false);
    const failed = results.find((r): r is PromiseRejectedResult => r.status === "rejected");
    if (!failed) return onDone();
    const done = new Set(filled.filter((_, i) => results[i].status === "fulfilled").map((p) => p.item.product_id));
    setItems(items.filter((i) => !done.has(i.product_id)));
    setError(
      failed.reason instanceof ApiError
        ? failed.reason.message
        : "Some prices were not saved. Check your connection and try again.",
    );
  }

  return (
    <>
      <PageHeader eyebrow="Stock saved" title="Add selling prices" />
      <div className="mb-5 flex items-center gap-3 rounded-card bg-surface p-4">
        <SukatMascot motion="confused" size={64} alt="" className="-my-2 shrink-0" />
        <div className="min-w-0">
          <p className="font-bold text-text">
            {count} item{count === 1 ? " has" : "s have"} no price
          </p>
          <p className="mt-0.5 text-sm leading-snug text-muted">
            Sales of {count === 1 ? "it" : "them"} won’t add up until priced. You can also add prices later in Stock.
          </p>
        </div>
      </div>

      <ul className="flex flex-col gap-2">
        {parsed.map(({ item, centavos }, i) => {
          const id = `price-${item.product_id}`;
          const bad = showErrors && centavos === undefined;
          return (
            <li
              key={item.product_id}
              style={{ animationDelay: `${Math.min(i, 5) * 40}ms` }}
              className="flex items-center gap-3 rounded-card bg-surface px-4 py-3 motion-safe:animate-rise"
            >
              <div className="min-w-0 flex-1">
                <label htmlFor={id} className="block truncate text-[15px] font-bold text-text">
                  {item.product_name}
                </label>
                <p className="mt-0.5 font-mono text-[11px] tracking-[0.06em] text-muted uppercase">
                  {item.unit_price_centavos !== null
                    ? `Paid ${formatPeso(item.unit_price_centavos)}/${unitLabel(item.unit)}`
                    : "No cost on the list"}
                </p>
              </div>
              <div
                className={`flex h-11 w-36 shrink-0 items-center overflow-hidden rounded-button border bg-background focus-within:ring-1 ${
                  bad ? "border-red focus-within:ring-red" : "border-line focus-within:border-text focus-within:ring-text"
                }`}
              >
                <span className="pl-3 text-muted select-none">₱</span>
                <input
                  id={id}
                  inputMode="decimal"
                  autoComplete="off"
                  placeholder="Price"
                  aria-invalid={bad || undefined}
                  disabled={saving}
                  value={prices[item.product_id] ?? ""}
                  onChange={(e) => setPrices({ ...prices, [item.product_id]: e.target.value })}
                  className="h-full w-full min-w-0 bg-transparent pr-1 pl-1.5 text-right font-semibold text-text tabular-nums outline-none placeholder:text-subtle"
                />
                <span className="pr-3 text-sm text-muted select-none">/{unitLabel(item.base_unit)}</span>
              </div>
            </li>
          );
        })}
      </ul>

      <ActionDock>
        {error && (
          <p role="alert" className="text-sm text-red">
            {error}
          </p>
        )}
        <div className="flex gap-2">
          <button
            type="button"
            disabled={saving}
            onClick={onDone}
            className="flex h-14 shrink-0 items-center justify-center rounded-button border border-line bg-surface px-6 text-[15px] font-semibold text-text transition-transform duration-150 hover:bg-border/40 active:scale-[0.98] disabled:opacity-45"
          >
            Skip
          </button>
          <Button
            size="lg"
            className="flex-1 transition-transform duration-150 active:scale-[0.98]"
            disabled={saving}
            onClick={save}
          >
            {saving
              ? "Saving…"
              : filled.length === 1
                ? "Save 1 price"
                : filled.length > 1
                  ? `Save ${filled.length} prices`
                  : "Save prices"}
          </Button>
        </div>
      </ActionDock>
    </>
  );
}
