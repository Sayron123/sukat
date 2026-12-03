"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { MascotMessage } from "@/components/mascot";
import { PageHeader } from "@/components/page-header";
import { Card, Loading, StockBadge, isOutOfStock } from "@/components/ui";
import { api } from "@/lib/api-client";
import { formatAvailableQty, formatQty, unitLabel } from "@/lib/format";
import type { LowStockItem } from "@/lib/types";

/** Products at or below their low-stock level, lowest stock first. */
export function LowStockList() {
  const [items, setItems] = useState<LowStockItem[] | null | "error">(null);
  useEffect(() => {
    api<LowStockItem[]>("reports/low-stock").then(setItems, () => setItems("error"));
  }, []);

  return (
    <>
      <PageHeader
        eyebrow={Array.isArray(items) ? `${items.length} product${items.length === 1 ? "" : "s"}` : " "}
        title="Low stock"
        back="/"
      />
      {items === null ? (
        <Loading />
      ) : items === "error" ? (
        <p className="text-red">Could not load low stock.</p>
      ) : items.length === 0 ? (
        <Card>
          <MascotMessage emote="happy" title="Nothing is low">
            Products get a low-stock alert from their edit screen.
          </MascotMessage>
        </Card>
      ) : (
        <ul className="stagger flex flex-col gap-3">
          {items.map((p) => (
            <li key={p.product_id}>
              <Link href={`/stock/${p.product_id}`} className="block rounded-card press">
                <Card className="flex min-h-[88px] items-center gap-2 hover:bg-surface">
                  <div className="min-w-0 flex-1">
                    <b className="block text-base leading-snug text-text">{p.name}</b>
                    <small className="mt-[5px] flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted">
                      {isOutOfStock(p.stock_qty) && <StockBadge qty={p.stock_qty} low />}
                      <span>
                        Alert at {formatQty(p.low_stock_level)} {unitLabel(p.base_unit)}
                      </span>
                    </small>
                  </div>
                  <div className="min-w-[62px] shrink-0 text-right">
                    <strong
                      className={`block text-2xl leading-none ${isOutOfStock(p.stock_qty) ? "text-red" : "text-text"}`}
                    >
                      {formatAvailableQty(p.stock_qty)}
                    </strong>
                    <span className="text-[13px] text-muted">{unitLabel(p.base_unit)} left</span>
                  </div>
                </Card>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
