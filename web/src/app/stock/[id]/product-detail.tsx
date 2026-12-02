"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { ConfirmDialog } from "@/components/confirm-dialog";
import { Icon } from "@/components/icons";
import { MascotMessage } from "@/components/mascot";
import { PageHeader, headerIconClass } from "@/components/page-header";
import { Badge, Card, GhostButton, Pager, StockBadge, isOutOfStock } from "@/components/ui";
import { ApiError, api } from "@/lib/api-client";
import { formatPeso, formatAvailableQty, formatQty, formatShortWhen, unitLabel } from "@/lib/format";
import { KIND_TITLE } from "@/lib/labels";
import { type Me, type MovementPage, type MovementRow, type Product, canEditProducts } from "@/lib/types";

import { MovesSkeleton, ProductSkeleton } from "./product-skeleton";

/** One product: stock, price, low-stock alert, and every stock change (newest first). */
export function ProductDetail({ id }: { id: string }) {
  const [product, setProduct] = useState<Product | null>(null);
  const [me, setMe] = useState<Me | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [history, setHistory] = useState<MovementPage | null | "error">(null);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    api<Me>("auth/me").then(setMe, () => {});
    api<Product>(`products/${encodeURIComponent(id)}`).then(setProduct, (e: unknown) =>
      setError(e instanceof ApiError && (e.status === 404 || e.status === 422) ? "Product not found." : "Could not load product."),
    );
  }, [id]);

  useEffect(() => {
    let stale = false;
    api<MovementPage>(`reports/products/${encodeURIComponent(id)}/history?page=${page}`).then(
      (res) => !stale && setHistory(res),
      () => !stale && setHistory("error"),
    );
    return () => {
      stale = true;
    };
  }, [id, page]);

  async function setArchived(archived: boolean) {
    setBusy(true);
    setActionError(null);
    try {
      const action = archived ? "archive" : "unarchive";
      setProduct(await api<Product>(`products/${encodeURIComponent(id)}/${action}`, { method: "POST" }));
    } catch (e) {
      setActionError(e instanceof ApiError ? e.message : "Could not update this product.");
    }
    setConfirming(false);
    setBusy(false);
  }

  if (error)
    return (
      <>
        <PageHeader title="Product" back="/stock" />
        <p className="text-red">{error}</p>
      </>
    );
  if (!product) return <ProductSkeleton />;
  const canEdit = canEditProducts(me?.role);
  const unit = unitLabel(product.base_unit);
  const inStock = Number(product.stock_qty) > 0;

  return (
    <>
      <PageHeader
        eyebrow={product.category}
        title={product.name}
        back={product.archived ? "/stock/archived" : "/stock"}
        action={
          canEdit && (
            <Link href={`/stock/${product.id}/edit`} aria-label="Edit product" className={headerIconClass}>
              <Icon name="edit" size={22} />
            </Link>
          )
        }
      />

      {product.archived && (
        <p className="mb-3">
          <Badge>Archived</Badge>
        </p>
      )}
      <div className="mb-3 flex rounded-card bg-surface p-4">
        <div className="min-w-0 flex-1">
          <p className="text-sm text-muted">In stock</p>
          <strong
            className={`mt-1 block text-[40px] leading-none font-bold tracking-tight tabular-nums ${
              isOutOfStock(product.stock_qty) ? "text-red" : "text-text"
            }`}
          >
            {formatAvailableQty(product.stock_qty)}
          </strong>
          {(isOutOfStock(product.stock_qty) || product.is_low_stock) && (
            <p className="mt-2.5">
              <StockBadge qty={product.stock_qty} low={product.is_low_stock} />
            </p>
          )}
        </div>
        <div className="ml-4 w-20 shrink-0 border-l border-border pl-4">
          <p className="text-sm text-muted">Unit</p>
          <p className="mt-1 truncate text-2xl leading-[40px] font-bold text-muted">{unit}</p>
        </div>
      </div>
      <div className={`${canEdit ? "mb-3" : "mb-8"} grid grid-cols-2 gap-3`}>
        <Card>
          <p className="text-[13px] text-muted">Price</p>
          {product.price_centavos === null && canEdit ? (
            <Link href={`/stock/${product.id}/edit`} className="mt-1 inline-block font-bold text-accent-text underline">
              Add price
            </Link>
          ) : (
            <p className="mt-1 font-bold text-text">
              {formatPeso(product.price_centavos)}
              {product.price_centavos !== null && <span className="font-normal text-muted">/{unit}</span>}
            </p>
          )}
        </Card>
        <Card>
          <p className="text-[13px] text-muted">Low stock alert</p>
          <p className="mt-1 font-bold text-text">
            {product.low_stock_level === null ? "Off" : `${formatQty(product.low_stock_level)} ${unit}`}
          </p>
        </Card>
      </div>

      {canEdit && (
        <div className="mb-8">
          {actionError && (
            <p role="alert" className="mb-3 text-sm text-red">
              {actionError}
            </p>
          )}
          {product.archived ? (
            <GhostButton type="button" disabled={busy} onClick={() => setArchived(false)} className="w-full text-text">
              <Icon name="restore" size={20} />
              Unarchive
            </GhostButton>
          ) : (
            <GhostButton
              type="button"
              disabled={busy}
              onClick={() => (inStock ? setConfirming(true) : setArchived(true))}
              className="w-full text-text"
            >
              <Icon name="archive" size={20} />
              Archive
            </GhostButton>
          )}
        </div>
      )}

      <h2 className="mb-3 text-lg font-bold text-text">Stock history</h2>
      {history === null ? (
        <MovesSkeleton />
      ) : history === "error" ? (
        <p className="text-red">Could not load the history.</p>
      ) : history.items.length === 0 ? (
        <Card>
          <MascotMessage emote="empty" size={72}>
            No stock changes yet.
          </MascotMessage>
        </Card>
      ) : (
        <>
          <ul className="mb-5 border-t border-border">
            {history.items.map((m) => (
              <MovementLine key={m.id} m={m} />
            ))}
          </ul>
          <Pager page={history.page} pages={history.pages} onPage={setPage} />
        </>
      )}

      <ConfirmDialog
        open={confirming}
        title={`Archive ${product.name}?`}
        confirmLabel="Archive"
        busy={busy}
        onConfirm={() => setArchived(true)}
        onCancel={() => setConfirming(false)}
      >
        It will be hidden from Stock and scans. It still has {formatAvailableQty(product.stock_qty)} {unit}, which
        can&apos;t be sold or adjusted until you unarchive it.
      </ConfirmDialog>
    </>
  );
}

function MovementLine({ m }: { m: MovementRow }) {
  const qty = formatQty(m.qty_change.replace("-", ""));
  const out = m.qty_change.startsWith("-");
  return (
    <li>
      <Link
        href={`/transactions/${m.transaction_id}`}
        className="flex min-h-[72px] items-center gap-2 border-b border-border py-2.5"
      >
        <div className="min-w-0 flex-1">
          <b className="block text-base text-text">{KIND_TITLE[m.kind]}</b>
          <small className="mt-1 block truncate text-sm text-muted">
            {formatShortWhen(m.created_at)}
            {m.created_by_name && ` · ${m.created_by_name}`}
          </small>
        </div>
        <div className="shrink-0 text-right">
          <strong className={`block text-base ${out ? "text-text" : "text-green-text"}`}>
            {out ? "−" : "+"} {qty} {unitLabel(m.base_unit)}
          </strong>
          <small className="mt-1 block text-sm text-muted">
            stock {formatAvailableQty(m.stock_after)}
          </small>
        </div>
      </Link>
    </li>
  );
}
