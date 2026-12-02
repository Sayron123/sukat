"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { ConfirmDialog } from "@/components/confirm-dialog";
import { Icon } from "@/components/icons";
import { MascotMessage } from "@/components/mascot";
import { PageHeader } from "@/components/page-header";
import { Card, Loading, Notice, Pager } from "@/components/ui";
import { ApiError, api } from "@/lib/api-client";
import { formatAvailableQty, unitLabel } from "@/lib/format";
import { canEditProducts, type Me, type Product, type ProductDeleteResult, type ProductPage } from "@/lib/types";

export function ArchivedList() {
  const [me, setMe] = useState<Me | null>(null);
  const [page, setPage] = useState(1);
  const [data, setData] = useState<ProductPage | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [removing, setRemoving] = useState<Product | "all" | null>(null);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    api<Me>("auth/me").then(setMe, () => {});
  }, []);

  useEffect(() => {
    let stale = false;
    api<ProductPage>(`products?archived=true&page=${page}`).then(
      (res) => {
        if (stale) return;
        if (res.items.length === 0 && page > 1) setPage(page - 1);
        else setData(res);
      },
      () => !stale && setError("Could not load archived products."),
    );
    return () => {
      stale = true;
    };
  }, [page, reload]);

  async function unarchive(p: Product) {
    setBusy(p.id);
    setError(null);
    try {
      await api(`products/${p.id}/unarchive`, { method: "POST" });
      setNotice(`${p.name} is back in Stock`);
      setReload((n) => n + 1);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not unarchive it. Please try again.");
    }
    setBusy(null);
  }

  async function remove() {
    if (!removing) return;
    setBusy("delete");
    setError(null);
    try {
      const ids =
        removing === "all" ? await api<string[]>("products/ids?archived=true") : [removing.id];
      const res = await api<ProductDeleteResult>("products/bulk-delete", {
        method: "POST",
        body: JSON.stringify({ ids }),
      });
      setNotice(removing === "all" ? `Deleted ${products(res.deleted)}` : `Deleted ${removing.name}`);
      setReload((n) => n + 1);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not delete. Please try again.");
    }
    setRemoving(null);
    setBusy(null);
  }

  const canEdit = canEditProducts(me?.role);
  const canDelete = me?.role === "manager";

  return (
    <>
      <PageHeader
        eyebrow={data ? products(data.total) : " "}
        title="Archived products"
        back="/more"
        action={
          canDelete &&
          data !== null &&
          data.total > 0 && (
            <button
              type="button"
              disabled={busy !== null}
              onClick={() => setRemoving("all")}
              className="min-h-11 shrink-0 px-1 text-sm font-bold text-red disabled:opacity-45"
            >
              Delete all
            </button>
          )
        }
      />
      <p className="mb-5 text-sm text-muted">
        Hidden from Stock and scans. Their sales and stock history is kept. Unarchive one to sell it again.
      </p>
      {notice && <Notice icon="check" title={notice} className="mb-4" />}
      {error && (
        <p role="alert" className="mb-4 text-sm text-red">
          {error}
        </p>
      )}
      {!data ? (
        !error && <Loading />
      ) : data.items.length === 0 ? (
        <Card>
          <MascotMessage emote="empty">No archived products.</MascotMessage>
        </Card>
      ) : (
        <>
          <ul className="mb-5 border-t border-border">
            {data.items.map((p) => (
              <li key={p.id} className="flex min-h-[88px] items-center gap-3 border-b border-border py-3">
                <Link href={`/stock/${p.id}`} className="min-w-0 flex-1">
                  <b className="block text-base text-text">{p.name}</b>
                  <small className="mt-[5px] block text-sm text-muted">
                    {p.category} · {formatAvailableQty(p.stock_qty)} {unitLabel(p.base_unit)} left
                  </small>
                </Link>
                {canEdit && (
                  <button
                    type="button"
                    disabled={busy !== null}
                    onClick={() => unarchive(p)}
                    className="flex h-10 shrink-0 items-center gap-1.5 rounded-button border border-line bg-surface px-3 text-sm font-bold text-text hover:bg-border/40 disabled:opacity-45"
                  >
                    <Icon name="restore" size={18} />
                    Unarchive
                  </button>
                )}
                {canDelete && (
                  <button
                    type="button"
                    aria-label={`Delete ${p.name}`}
                    disabled={busy !== null}
                    onClick={() => setRemoving(p)}
                    className="grid size-10 shrink-0 place-items-center rounded-button border border-red-edge bg-red-soft text-red hover:bg-red-edge/60 disabled:opacity-45"
                  >
                    <Icon name="trash" size={18} />
                  </button>
                )}
              </li>
            ))}
          </ul>
          <Pager page={data.page} pages={data.pages} onPage={setPage} />
        </>
      )}

      <ConfirmDialog
        open={removing !== null}
        title={
          removing === "all"
            ? data?.total === 1
              ? "Delete the 1 archived product?"
              : `Delete all ${data?.total ?? 0} archived products?`
            : `Delete ${removing?.name ?? ""}?`
        }
        confirmLabel={removing === "all" ? "Delete all" : "Delete"}
        danger
        busy={busy === "delete"}
        onConfirm={remove}
        onCancel={() => setRemoving(null)}
      >
        {removing === "all" ? "They disappear" : "It disappears"} from Sukat for good. Past sales and stock
        history keep {removing === "all" ? "their names" : "its name"}. This can&apos;t be undone.
      </ConfirmDialog>
    </>
  );
}

function products(n: number) {
  return `${n} product${n === 1 ? "" : "s"}`;
}
