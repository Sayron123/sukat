"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";

import { ActionDock } from "@/components/action-dock";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Icon } from "@/components/icons";
import { MascotMessage } from "@/components/mascot";
import { PageHeader, headerIconClass } from "@/components/page-header";
import { ScanButton } from "@/components/scan-button";
import { Button, Card, Chip, Notice, Pager, SearchBox, StockBadge, buttonClass, isOutOfStock } from "@/components/ui";
import { ApiError, api } from "@/lib/api-client";
import { formatPeso, formatAvailableQty, unitLabel } from "@/lib/format";
import {
  CATEGORIES,
  canEditProducts,
  type Category,
  type Me,
  type Product,
  type ProductArchiveResult,
  type ProductCounts,
  type ProductDeleteResult,
  type ProductPage,
} from "@/lib/types";
import { useLongPress } from "@/lib/use-long-press";

type Done = { deleted: ProductDeleteResult } | { archived: string[] };

export function StockList() {
  const [me, setMe] = useState<Me | null>(null);
  const [query, setQuery] = useState("");
  const [debounced, setDebounced] = useState("");
  const [category, setCategory] = useState<Category | null>(null);
  const [noPrice, setNoPrice] = useState(false);
  const [outOfStock, setOutOfStock] = useState(false);
  const [counts, setCounts] = useState<ProductCounts | null>(null);
  const [page, setPage] = useState(1);
  const [data, setData] = useState<ProductPage | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<Set<string> | null>(null);
  const [confirming, setConfirming] = useState<"delete" | "archive" | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<Done | null>(null);
  const [reload, setReload] = useState(0);
  const press = useLongPress();

  useEffect(() => {
    api<Me>("auth/me").then(setMe, () => {});
  }, []);

  // Wait until typing pauses (300 ms) before searching, so we don't call the API per key.
  useEffect(() => {
    const t = setTimeout(() => setDebounced(query.trim()), 300);
    return () => clearTimeout(t);
  }, [query]);

  useEffect(() => {
    const params = new URLSearchParams({ page: String(page) });
    if (debounced) params.set("q", debounced);
    if (category) params.set("category", category);
    if (noPrice) params.set("no_price", "true");
    if (outOfStock) params.set("out_of_stock", "true");
    let stale = false; // ignore answers to older searches that arrive late
    api<ProductPage>(`products?${params}`)
      .then((res) => {
        if (stale) return;
        setData(res);
        setError(null);
      })
      .catch((e: unknown) => {
        if (!stale) setError(e instanceof ApiError ? e.message : "Could not load products");
      });
    return () => {
      stale = true;
    };
  }, [debounced, category, noPrice, outOfStock, page, reload]);

  const canEdit = canEditProducts(me?.role);

  useEffect(() => {
    let stale = false;
    api<ProductCounts>("products/counts").then(
      (res) => !stale && setCounts(res),
      () => {},
    );
    return () => {
      stale = true;
    };
  }, [reload]);
  const canDelete = me?.role === "manager";
  const filtering = debounced !== "" || category !== null || noPrice || outOfStock;
  const allSelected = selected !== null && data !== null && data.total > 0 && selected.size >= data.total;

  function toggle(id: string) {
    if (press.isHolding()) return;
    setSelected((current) => {
      const next = new Set(current);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  }

  async function toggleAll() {
    if (allSelected) {
      setSelected(new Set());
      return;
    }
    const params = new URLSearchParams();
    if (debounced) params.set("q", debounced);
    if (category) params.set("category", category);
    if (noPrice) params.set("no_price", "true");
    if (outOfStock) params.set("out_of_stock", "true");
    try {
      setSelected(new Set(await api<string[]>(`products/ids?${params}`)));
      setError(null);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not select all products");
    }
  }

  async function run(action: () => Promise<Done | null>, failure: string) {
    setBusy(true);
    try {
      setDone(await action());
      setSelected(null);
      setPage(1);
      setReload((n) => n + 1);
      setError(null);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : failure);
    } finally {
      setBusy(false);
      setConfirming(null);
    }
  }

  function post<T>(path: string, ids: Iterable<string>) {
    return api<T>(path, { method: "POST", body: JSON.stringify({ ids: [...ids] }) });
  }

  function deleteSelected() {
    if (!selected) return;
    run(
      async () => ({ deleted: await post<ProductDeleteResult>("products/bulk-delete", selected) }),
      "Could not delete the products",
    );
  }

  function archive(ids: Iterable<string>) {
    run(
      async () => ({ archived: (await post<ProductArchiveResult>("products/bulk-archive", ids)).ids }),
      "Could not archive the products",
    );
  }

  function undoArchive(ids: string[]) {
    run(async () => {
      await post<ProductArchiveResult>("products/bulk-unarchive", ids);
      return null;
    }, "Could not undo. Find the items in Archived products.");
  }

  return (
    <>
      {selected ? (
        <PageHeader
          eyebrow="Select items"
          title={`${selected.size} selected`}
          onBack={() => setSelected(null)}
          action={
            <button type="button" onClick={toggleAll} className="min-h-11 shrink-0 px-1 text-sm font-bold text-text">
              {allSelected ? "Deselect all" : "Select all"}
            </button>
          }
        />
      ) : (
        <PageHeader
          eyebrow={data ? `${data.total} product${data.total === 1 ? "" : "s"}` : " "}
          title="Stock"
          action={
            canEdit && (
              <Link
                href="/stock/add"
                aria-label="Add products"
                className={`${headerIconClass} border-[1.5px] border-border bg-surface`}
              >
                <Icon name="plus" size={24} />
              </Link>
            )
          }
        />
      )}

      <div inert={selected !== null} className={selected ? "opacity-50" : undefined}>
        <SearchBox
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setPage(1);
          }}
          maxLength={80}
          placeholder="Search products"
          aria-label="Search products (name or other name, e.g. sem, bakal 10mm)"
        />

        <div
          className="-mx-5 mt-4 mb-3 flex gap-2 overflow-x-auto px-5 [scrollbar-width:none]"
          role="group"
          aria-label="Category"
        >
          <Chip selected={category === null} onClick={() => (setCategory(null), setPage(1))}>
            All
          </Chip>
          {CATEGORIES.map((c) => (
            <Chip key={c} selected={category === c} onClick={() => (setCategory(c), setPage(1))}>
              {c}
            </Chip>
          ))}
        </div>

        <div className="-mx-5 mb-[22px] flex items-center gap-2 overflow-x-auto px-5 [scrollbar-width:none]">
          <ArchivedPill
            ids={done && "archived" in done ? done.archived : []}
            busy={busy}
            onUndo={undoArchive}
          />
          {canEdit && (noPrice || (counts?.no_price ?? 0) > 0) && (
            <FilterPill
              on={noPrice}
              colors={
                noPrice
                  ? "border-amber-text bg-amber-text text-amber-soft"
                  : "border-amber-edge bg-amber-soft text-amber-text"
              }
              onClick={() => (setNoPrice(!noPrice), setPage(1))}
            >
              No price · {counts?.no_price ?? 0}
            </FilterPill>
          )}
          {(outOfStock || (counts?.out_of_stock ?? 0) > 0) && (
            <FilterPill
              on={outOfStock}
              colors={outOfStock ? "border-red-fill bg-red-fill text-white" : "border-red-edge bg-red-soft text-red"}
              onClick={() => (setOutOfStock(!outOfStock), setPage(1))}
            >
              Out of stock · {counts?.out_of_stock ?? 0}
            </FilterPill>
          )}
        </div>
      </div>

      {done && "deleted" in done && (
        <DeleteResult result={done.deleted} busy={busy} onArchive={canEdit ? archive : undefined} />
      )}

      {error && (
        <p role="alert" className="mb-3 text-sm text-red">
          {error}
        </p>
      )}

      {!data ? (
        <p className="text-muted">Loading…</p>
      ) : data.items.length === 0 ? (
        <Card className="text-center">
          {filtering ? (
            <MascotMessage emote="searching" title="No products match">
              Try another name or category.
            </MascotMessage>
          ) : (
            <>
              <MascotMessage emote="empty" title="No products yet">
                {canEdit && "Type them in, take a photo of your list, or upload a file."}
              </MascotMessage>
              {canEdit && (
                <Link href="/stock/add" className={`${buttonClass()} mt-2`}>
                  Add products
                </Link>
              )}
            </>
          )}
        </Card>
      ) : (
        <div className="flex flex-col gap-3">
          <ul className="flex flex-col gap-3">
            {data.items.map((p) => (
              <StockRow
                key={p.id}
                product={p}
                canEdit={canEdit}
                press={canEdit ? press.handlers(() => setSelected(new Set([p.id]))) : undefined}
                selected={selected ? selected.has(p.id) : null}
                onToggle={() => toggle(p.id)}
              />
            ))}
          </ul>
          <Pager page={data.page} pages={data.pages} onPage={setPage} />
        </div>
      )}

      <ActionDock>
        {selected ? (
          <div className="flex gap-2">
            {canDelete && (
              <button
                type="button"
                disabled={selected.size === 0}
                onClick={() => setConfirming("delete")}
                className="flex h-14 shrink-0 items-center justify-center gap-2 rounded-button border border-red-edge bg-red-soft px-4 text-[15px] font-bold text-red hover:bg-red-edge/60 disabled:opacity-45"
              >
                <Icon name="trash" size={20} />
                Delete
              </button>
            )}
            <Button
              type="button"
              size="lg"
              icon="box"
              className="flex-1"
              disabled={selected.size === 0}
              onClick={() => setConfirming("archive")}
            >
              {selected.size > 0 ? `Archive (${selected.size})` : "Archive"}
            </Button>
          </div>
        ) : (
          <ScanButton />
        )}
      </ActionDock>

      <ConfirmDialog
        open={confirming === "archive"}
        title={`Archive ${count(selected?.size ?? 0)}?`}
        confirmLabel="Archive"
        busy={busy}
        onConfirm={() => selected && archive(selected)}
        onCancel={() => setConfirming(null)}
      >
        They&apos;ll be hidden from Stock and scans, and can&apos;t be sold until you unarchive them. Their
        history is kept. Find them in More › Archived products.
      </ConfirmDialog>

      <ConfirmDialog
        open={confirming === "delete"}
        title={`Delete ${count(selected?.size ?? 0)}?`}
        confirmLabel="Delete"
        danger
        busy={busy}
        onConfirm={deleteSelected}
        onCancel={() => setConfirming(null)}
      >
        Items that were never used are deleted for good. Items with sales or stock history can&apos;t be
        deleted and will be kept, so you can archive them instead.
      </ConfirmDialog>
    </>
  );
}

function StockRow({
  product: p,
  canEdit,
  press,
  selected,
  onToggle,
}: {
  product: Product;
  canEdit: boolean;
  press?: ReturnType<ReturnType<typeof useLongPress>["handlers"]>;
  selected: boolean | null;
  onToggle: () => void;
}) {
  const card = (
    <Card className="flex min-h-[88px] items-center gap-2">
      {selected !== null && (
        <span
          className={`mr-1 grid h-6 w-6 shrink-0 place-items-center rounded-full border ${
            selected ? "border-accent bg-accent text-white" : "border-line"
          }`}
        >
          {selected && <Icon name="check" size={14} />}
        </span>
      )}
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-[7px]">
          <b className="min-w-0 text-base text-text">{p.name}</b>
          <StockBadge qty={p.stock_qty} low={p.is_low_stock} />
        </p>
        <small className="mt-[5px] block text-sm text-muted">
          {p.category} ·{" "}
          {p.price_centavos !== null ? (
            `${formatPeso(p.price_centavos)}/${unitLabel(p.base_unit)}`
          ) : canEdit ? (
            <span className="font-bold text-accent-text">Add price</span>
          ) : (
            formatPeso(null)
          )}
        </small>
      </div>
      <div className="min-w-[62px] shrink-0 text-right">
        <strong className={`block text-[26px] leading-none font-bold ${isOutOfStock(p.stock_qty) ? "text-red" : "text-text"}`}>
          {formatAvailableQty(p.stock_qty)}
        </strong>
        <span className="text-[13px] text-muted">{unitLabel(p.base_unit)} left</span>
      </div>
    </Card>
  );

  if (selected !== null) {
    return (
      <li>
        <button
          type="button"
          aria-pressed={selected}
          onClick={onToggle}
          className={`block w-full rounded-card text-left ${selected ? "ring-2 ring-text" : ""}`}
        >
          {card}
        </button>
      </li>
    );
  }
  return (
    <li>
      <Link
        href={`/stock/${p.id}`}
        draggable={false}
        className={`block rounded-card hover:bg-surface ${press ? "select-none [-webkit-touch-callout:none]" : ""}`}
        {...press}
      >
        {card}
      </Link>
    </li>
  );
}

function count(n: number) {
  return `${n} ${n === 1 ? "item" : "items"}`;
}

const pillClass =
  "inline-flex h-9 shrink-0 items-center gap-1.5 overflow-hidden rounded-button border px-3 text-[13px] font-bold";

const noticeButtonClass =
  "mt-2 inline-flex h-10 items-center gap-1.5 rounded-button border border-line bg-background px-3 text-sm font-bold text-text hover:bg-border/40 disabled:opacity-45";

function DeleteResult({
  result,
  busy,
  onArchive,
}: {
  result: ProductDeleteResult;
  busy: boolean;
  onArchive?: (ids: string[]) => void;
}) {
  const shown = result.kept.slice(0, 3).join(", ");
  const more = result.kept.length - 3;
  return (
    <Notice icon="check" title={`Deleted ${count(result.deleted)}`} className="mb-4">
      {result.kept.length > 0 && (
        <>
          Kept because of sales or stock history: {shown}
          {more > 0 && ` and ${more} more`}.
          {onArchive && (
            <span className="block">
              <button
                type="button"
                disabled={busy}
                onClick={() => onArchive(result.kept_ids)}
                className={noticeButtonClass}
              >
                <Icon name="box" size={18} />
                Archive {result.kept.length === 1 ? "it" : `these ${result.kept.length}`}
              </button>
            </span>
          )}
        </>
      )}
    </Notice>
  );
}

function FilterPill({
  on,
  colors,
  onClick,
  children,
}: {
  on: boolean;
  colors: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick} className={`${pillClass} ${colors}`}>
      <Icon name={on ? "close" : "alert"} size={16} />
      {children}
    </button>
  );
}

function ArchivedPill({ ids, busy, onUndo }: { ids: string[]; busy: boolean; onUndo: (ids: string[]) => void }) {
  if (ids.length === 0)
    return (
      <Link href="/stock/archived" className={`${pillClass} border-line bg-surface text-text hover:bg-border/40`}>
        <Icon name="box" size={16} />
        Archived
        <Icon name="chevron" size={14} className="-mr-1 text-muted" />
      </Link>
    );
  return (
    <span className={`${pillClass} border-line bg-surface pr-0 text-text`}>
      <Link href="/stock/archived" className="flex h-full items-center gap-1.5">
        <Icon name="box" size={16} />
        Archived {count(ids.length)}
      </Link>
      <button
        type="button"
        disabled={busy}
        onClick={() => onUndo(ids)}
        className="flex h-full items-center gap-1 border-l border-line px-3 hover:bg-border/40 disabled:opacity-45"
      >
        <Icon name="restore" size={16} />
        Undo
      </button>
    </span>
  );
}
