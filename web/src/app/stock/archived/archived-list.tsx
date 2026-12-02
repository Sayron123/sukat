"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { Icon } from "@/components/icons";
import { MascotMessage } from "@/components/mascot";
import { PageHeader } from "@/components/page-header";
import { Card, Loading, Notice, Pager } from "@/components/ui";
import { ApiError, api } from "@/lib/api-client";
import { formatAvailableQty, unitLabel } from "@/lib/format";
import { canEditProducts, type Me, type Product, type ProductPage } from "@/lib/types";

export function ArchivedList() {
  const [me, setMe] = useState<Me | null>(null);
  const [page, setPage] = useState(1);
  const [data, setData] = useState<ProductPage | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [restored, setRestored] = useState<string | null>(null);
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
      setRestored(p.name);
      setReload((n) => n + 1);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not unarchive it. Please try again.");
    }
    setBusy(null);
  }

  const canEdit = canEditProducts(me?.role);

  return (
    <>
      <PageHeader
        eyebrow={data ? `${data.total} product${data.total === 1 ? "" : "s"}` : " "}
        title="Archived products"
        back="/more"
      />
      <p className="mb-5 text-sm text-muted">
        Hidden from Stock and scans. Their sales and stock history is kept. Unarchive one to sell it again.
      </p>
      {restored && (
        <Notice icon="check" title={`${restored} is back in Stock`} className="mb-4" />
      )}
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
              </li>
            ))}
          </ul>
          <Pager page={data.page} pages={data.pages} onPage={setPage} />
        </>
      )}
    </>
  );
}
