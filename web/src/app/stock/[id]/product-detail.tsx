"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { ConfirmDialog } from "@/components/confirm-dialog";
import { Icon } from "@/components/icons";
import { MascotMessage } from "@/components/mascot";
import { PageHeader, headerIconClass } from "@/components/page-header";
import { Badge, Card, GhostButton, Loading, Pager, StockBadge, isOutOfStock } from "@/components/ui";
import { ApiError, api } from "@/lib/api-client";
import { formatPeso, formatAvailableQty, formatQty, formatShortWhen } from "@/lib/format";
import { KIND_TITLE } from "@/lib/labels";
import { type Me, type MovementPage, type MovementRow, type Product, canEditProducts } from "@/lib/types";

/** One product: stock, price, low-stock alert, and every stock change (newest first). */
export function ProductDetail({ id }: { id: string }) {
  const [product, setProduct] = useState<Product | null>(null);
  const [me, setMe] = useState<Me | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [history, setHistory] = useState<MovementPage | null | "error">(null);
  const router = useRouter();
  const [confirming, setConfirming] = useState<"delete" | "archive" | "blocked" | null>(null);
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

  async function deleteProduct() {
    setBusy(true);
    setActionError(null);
    try {
      await api(`products/${encodeURIComponent(id)}`, { method: "DELETE" });
      router.replace("/stock");
    } catch (e) {
      setActionError(e instanceof ApiError ? e.message : "Could not delete this product.");
      setConfirming(null);
      setBusy(false);
    }
  }

  async function setArchived(archived: boolean) {
    setBusy(true);
    setActionError(null);
    try {
      const action = archived ? "archive" : "unarchive";
      setProduct(await api<Product>(`products/${encodeURIComponent(id)}/${action}`, { method: "POST" }));
    } catch (e) {
      setActionError(e instanceof ApiError ? e.message : "Could not update this product.");
    }
    setConfirming(null);
    setBusy(false);
  }

  if (error)
    return (
      <>
        <PageHeader title="Product" back="/stock" />
        <p className="text-red">{error}</p>
      </>
    );
  if (!product) return <Loading />;
  const canEdit = canEditProducts(me?.role);
  const canDelete = me?.role === "manager";
  const inStock = Number(product.stock_qty) > 0;
  const stockNote = inStock
    ? ` It still has ${formatAvailableQty(product.stock_qty)} ${product.base_unit}, which can't be sold or adjusted until you unarchive it.`
    : "";

  return (
    <>
      <PageHeader
        eyebrow={product.category}
        title={product.name}
        back={product.archived ? "/stock/archived" : "/stock"}
        action={
          canEditProducts(me?.role) && (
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
      <div className="mb-3 rounded-card bg-surface p-4">
        <span className="flex items-center justify-between text-sm text-muted">
          <span>In stock</span>
          <StockBadge qty={product.stock_qty} low={product.is_low_stock} />
        </span>
        <strong
          className={`mt-3 block text-[32px] leading-tight ${isOutOfStock(product.stock_qty) ? "text-red" : "text-text"}`}
        >
          {formatAvailableQty(product.stock_qty)}{" "}
          <span className="text-base font-semibold text-muted">{product.base_unit} left</span>
        </strong>
      </div>
      <div className={`${canEdit ? "mb-3" : "mb-8"} grid grid-cols-2 gap-3`}>
        <Card>
          <p className="text-[13px] text-muted">Price</p>
          {product.price_centavos === null && canEditProducts(me?.role) ? (
            <Link href={`/stock/${product.id}/edit`} className="mt-1 inline-block font-bold text-accent-text underline">
              Add price
            </Link>
          ) : (
            <p className="mt-1 font-bold text-text">
              {formatPeso(product.price_centavos)}
              {product.price_centavos !== null && <span className="font-normal text-muted">/{product.base_unit}</span>}
            </p>
          )}
        </Card>
        <Card>
          <p className="text-[13px] text-muted">Low stock alert</p>
          <p className="mt-1 font-bold text-text">
            {product.low_stock_level === null ? "Off" : `${formatQty(product.low_stock_level)} ${product.base_unit}`}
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
          <div className="flex gap-3">
            {product.archived ? (
              <GhostButton type="button" disabled={busy} onClick={() => setArchived(false)} className="flex-1 text-text">
                <Icon name="restore" size={20} />
                Unarchive
              </GhostButton>
            ) : (
              <GhostButton
                type="button"
                disabled={busy}
                onClick={() => (inStock ? setConfirming("archive") : setArchived(true))}
                className="flex-1 text-text"
              >
                <Icon name="box" size={20} />
                Archive
              </GhostButton>
            )}
            {canDelete && (
              <button
                type="button"
                disabled={busy}
                onClick={() => setConfirming(product.deletable ? "delete" : "blocked")}
                className="flex h-12 flex-1 items-center justify-center gap-2 rounded-button border border-red-edge bg-red-soft px-4 text-[15px] font-bold text-red hover:bg-red-edge/60 disabled:opacity-45"
              >
                <Icon name="trash" size={20} />
                Delete
              </button>
            )}
          </div>
        </div>
      )}

      <h2 className="mb-3 text-lg font-bold text-text">Stock history</h2>
      {history === null ? (
        <p className="text-muted">Loading…</p>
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
        open={confirming === "delete"}
        title={`Delete ${product.name}?`}
        confirmLabel="Delete"
        danger
        busy={busy}
        onConfirm={deleteProduct}
        onCancel={() => setConfirming(null)}
      >
        This can&apos;t be undone.
      </ConfirmDialog>

      <ConfirmDialog
        open={confirming === "blocked"}
        title={`${product.name} can't be deleted`}
        confirmLabel={product.archived ? "OK" : "Archive"}
        busy={busy}
        onConfirm={() => (product.archived ? setConfirming(null) : setArchived(true))}
        onCancel={() => setConfirming(null)}
      >
        {product.archived ? (
          "It has sales or stock history, and deleting it would break your past reports. It stays archived, hidden from Stock and scans."
        ) : (
          <>
            It has sales or stock history, and deleting it would break your past reports. Archive it instead to
            hide it. You can unarchive it any time.{stockNote}
          </>
        )}
      </ConfirmDialog>

      <ConfirmDialog
        open={confirming === "archive"}
        title={`Archive ${product.name}?`}
        confirmLabel="Archive"
        busy={busy}
        onConfirm={() => setArchived(true)}
        onCancel={() => setConfirming(null)}
      >
        It will be hidden from Stock and scans.{stockNote}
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
            {out ? "−" : "+"} {qty} {m.base_unit}
          </strong>
          <small className="mt-1 block text-sm text-muted">
            stock {formatAvailableQty(m.stock_after)}
          </small>
        </div>
      </Link>
    </li>
  );
}
