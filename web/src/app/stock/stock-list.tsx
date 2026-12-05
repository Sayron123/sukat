"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";

import { ActionDock } from "@/components/action-dock";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Icon, type IconName } from "@/components/icons";
import { MascotMessage } from "@/components/mascot";
import { PageHeader, headerIconClass } from "@/components/page-header";
import { ScanButton } from "@/components/scan-button";
import { Button, Card, Chip, Pager, SearchBox, StockBadge, buttonClass, isOutOfStock } from "@/components/ui";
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
  type ProductPage,
} from "@/lib/types";
import { useLongPress } from "@/lib/use-long-press";

import { StockRowsSkeleton } from "./stock-skeleton";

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
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [archived, setArchived] = useState<string[]>([]);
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
  const filtering = debounced !== "" || category !== null || noPrice || outOfStock;
  const allSelected = selected !== null && data !== null && data.total > 0 && selected.size >= data.total;
  // The store has no products at all (archived ones aside): show the first-run screen
  // instead of the list. Falls back to the unfiltered list total if counts didn't load.
  const firstRun = selected === null && (counts ? counts.total === 0 : data !== null && data.total === 0 && !filtering);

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

  async function run(action: () => Promise<string[]>, failure: string) {
    setBusy(true);
    try {
      setArchived(await action());
      setSelected(null);
      setPage(1);
      setReload((n) => n + 1);
      setError(null);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : failure);
    } finally {
      setBusy(false);
      setConfirming(false);
    }
  }

  function post<T>(path: string, ids: Iterable<string>) {
    return api<T>(path, { method: "POST", body: JSON.stringify({ ids: [...ids] }) });
  }

  function archive(ids: Iterable<string>) {
    run(
      async () => (await post<ProductArchiveResult>("products/bulk-archive", ids)).ids,
      "Could not archive the products",
    );
  }

  function undoArchive(ids: string[]) {
    run(async () => {
      await post<ProductArchiveResult>("products/bulk-unarchive", ids);
      return [];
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
          eyebrow={firstRun ? "Getting started" : data ? `${data.total} product${data.total === 1 ? "" : "s"}` : " "}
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

      {!firstRun && (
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
            className="-mx-5 mt-4 mb-3 flex gap-2 overflow-x-auto px-5 [scrollbar-width:none] [mask-image:linear-gradient(to_right,black_calc(100%-28px),transparent)]"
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

          <div className="-mx-5 mb-[22px] flex items-center gap-2 overflow-x-auto px-5 [scrollbar-width:none] [mask-image:linear-gradient(to_right,black_calc(100%-28px),transparent)]">
            {((counts?.archived ?? 0) > 0 || archived.length > 0) && (
              <ArchivedPill ids={archived} busy={busy} onUndo={undoArchive} />
            )}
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
      )}

      {error && (
        <p role="alert" className="mb-3 text-sm text-red">
          {error}
        </p>
      )}

      {firstRun && me ? (
        <FirstRun canEdit={canEdit} />
      ) : !data || firstRun ? (
        <StockRowsSkeleton />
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
          <ul className="stagger flex flex-col gap-3">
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

      {!firstRun && (
        <ActionDock>
          {selected ? (
            <Button
              type="button"
              size="lg"
              icon="archive"
              disabled={selected.size === 0}
              onClick={() => setConfirming(true)}
            >
              {selected.size > 0 ? `Archive (${selected.size})` : "Archive"}
            </Button>
          ) : (
            <ScanButton />
          )}
        </ActionDock>
      )}

      <ConfirmDialog
        open={confirming}
        title={`Archive ${count(selected?.size ?? 0)}?`}
        confirmLabel="Archive"
        busy={busy}
        onConfirm={() => selected && archive(selected)}
        onCancel={() => setConfirming(false)}
      >
        They&apos;ll be hidden from Stock and scans, and can&apos;t be sold until you unarchive them. Their
        history is kept. Find them in More › Archived products.
      </ConfirmDialog>

    </>
  );
}

/**
 * First-run screen for a store with no products: the ways to add them.
 * Assumes the user's role is already loaded (the parent waits for `me`), so the
 * wording never flips from the staff text to the manager text.
 */
function FirstRun({ canEdit }: { canEdit: boolean }) {
  return (
    // Fills the space between the header and the tab bar so the content sits centered:
    // 212px = header (88) + its margin (20) + AppPage's bottom padding (104).
    <section
      aria-labelledby="first-run-title"
      className="flex min-h-[calc(100dvh-var(--nav-h)-212px)] flex-col justify-center pb-6"
    >
      <div className="flex flex-col items-center text-center">
        {/* The SVGs animate themselves (and stop for reduced motion). */}
        <span className="relative grid h-[220px] w-[220px] place-items-center">
          <span
            aria-hidden
            className="absolute inset-0 rounded-full"
            style={{ backgroundImage: "radial-gradient(closest-side, var(--color-glow), transparent)" }}
          />
          <Image
            src="/mascot/sukat-empty-stock-light.svg"
            alt=""
            width={210}
            height={148}
            className="relative dark:hidden"
          />
          <Image
            src="/mascot/sukat-empty-stock-dark.svg"
            alt=""
            width={210}
            height={148}
            className="relative hidden dark:block"
          />
        </span>
        <h2 id="first-run-title" className="mt-2 text-[22px] leading-tight font-extrabold text-text">
          {canEdit ? "Add your first products" : "No products yet"}
        </h2>
        <p className="mt-2 max-w-[300px] text-[15px] text-muted">
          {canEdit
            ? "Sukat starts counting your stock as soon as your products are in. Pick the easiest way for you."
            : "Your manager hasn't added any products yet. They'll show up here once they do."}
        </p>
      </div>

      {canEdit && (
        <div className="mt-[22px] flex flex-col gap-2.5">
          <StartOption
            primary
            icon="camera"
            title="Scan a receipt or list"
            subtitle="Take a photo. Sukat reads the items for you."
            href="/scan"
          />
          <StartOption icon="edit" title="Type them in" subtitle="Add one product at a time." href="/stock/new" />
          <StartOption
            icon="upload"
            title="Upload a file"
            subtitle="Excel or CSV from your old records."
            href="/stock/upload"
          />
        </div>
      )}
    </section>
  );
}

/** One full-width tappable way to add products; `primary` is the filled orange one. */
function StartOption({
  icon,
  title,
  subtitle,
  href,
  primary = false,
}: {
  icon: IconName;
  title: string;
  subtitle: string;
  href: string;
  primary?: boolean;
}) {
  return (
    <Link
      href={href}
      className={`flex w-full items-center gap-3.5 rounded-[18px] px-3.5 py-3 text-left ${
        primary
          ? "min-h-[76px] bg-accent text-white shadow-[0_6px_16px_rgb(194_65_12/0.3)] hover:bg-accent-pressed"
          : "min-h-[68px] border-[1.5px] border-border bg-surface text-text hover:bg-border/40"
      }`}
    >
      <span
        aria-hidden
        className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${
          primary ? "bg-white/18" : "bg-accent-soft text-accent-text"
        }`}
      >
        <Icon name={icon} size={22} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span className="text-base leading-tight font-bold">{title}</span>
          {primary && (
            <span className="rounded-md bg-white px-1.5 py-0.5 text-[11px] leading-none font-extrabold tracking-[0.04em] text-accent">
              FASTEST
            </span>
          )}
        </span>
        <span className={`mt-[3px] block text-[13px] leading-[18px] ${primary ? "text-white/85" : "text-muted"}`}>
          {subtitle}
        </span>
      </span>
      <Icon name="chevron" size={20} className={primary ? "text-white/85" : "text-muted"} />
    </Link>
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
        <b className="block text-base leading-snug text-text">{p.name}</b>
        <small className="mt-[5px] flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted">
          <StockBadge qty={p.stock_qty} low={p.is_low_stock} />
          <span>
            {p.category} ·{" "}
            {p.price_centavos !== null ? (
              `${formatPeso(p.price_centavos)}/${unitLabel(p.base_unit)}`
            ) : canEdit ? (
              <span className="font-bold text-accent-text">Add price</span>
            ) : (
              formatPeso(null)
            )}
          </span>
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
          className={`block w-full rounded-card text-left press ${selected ? "ring-2 ring-text" : ""}`}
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
        className={`block rounded-card press hover:bg-surface ${press ? "select-none [-webkit-touch-callout:none]" : ""}`}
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
        <Icon name="archive" size={16} />
        Archived
        <Icon name="chevron" size={14} className="-mr-1 text-muted" />
      </Link>
    );
  return (
    <span className={`${pillClass} border-line bg-surface pr-0 text-text`}>
      <Link href="/stock/archived" className="flex h-full items-center gap-1.5">
        <Icon name="archive" size={16} />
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
