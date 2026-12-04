"use client";

import Link from "next/link";
import { useRef, useState } from "react";

import { Icon } from "@/components/icons";
import { MascotMessage } from "@/components/mascot";
import { PageHeader } from "@/components/page-header";
import { Badge, Button, Card, Chip, buttonClass, ghostButtonClass } from "@/components/ui";
import { ApiError, api } from "@/lib/api-client";
import { formatPeso, formatQty, unitLabel } from "@/lib/format";
import { newRequestId } from "@/lib/request-id";
import type { FileRow, FileSaveResult } from "@/lib/types";

import { MAX_FILE_BYTES, fileToBase64 } from "./read-file";

type PriceKind = "selling" | "cost";

const STATUS_BADGE = {
  exists: { tone: "neutral", text: "Already added" },
  archived: { tone: "amber", text: "Archived" },
  error: { tone: "red", text: "Fix in file" },
} as const;

const STEPS = [
  "Download the Excel template.",
  "Type your products on the Products sheet. The Example sheet shows how.",
  "Save it, then choose the file here.",
];

export function UploadFlow() {
  const input = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [rows, setRows] = useState<FileRow[] | null>(null);
  const [kind, setKind] = useState<PriceKind>("selling");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<FileSaveResult | null>(null);
  const [requestId, setRequestId] = useState(newRequestId);

  async function pick(file: File | undefined) {
    if (!file) return;
    setError(null);
    setRows(null);
    setResult(null);
    setFileName(file.name);
    if (file.size > MAX_FILE_BYTES) {
      setError("The file is too big. Keep it under 500 KB.");
      return;
    }
    setBusy(true);
    try {
      const data = await fileToBase64(file);
      const res = await api<{ rows: FileRow[] }>("products/file/read", {
        method: "POST",
        body: JSON.stringify({ data }),
      });
      setRows(res.rows);
      setRequestId(newRequestId());
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not read the file. Try again.");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  const ready = rows?.filter((r) => r.status === "new") ?? [];
  const hasPrices = ready.some((r) => r.price_centavos !== null);

  async function save() {
    setBusy(true);
    setError(null);
    try {
      const res = await api<FileSaveResult>("products/file", {
        method: "POST",
        body: JSON.stringify({
          client_request_id: requestId,
          price_kind: kind,
          rows: ready.map((r) => ({
            name: r.name,
            category: r.category,
            base_unit: r.base_unit,
            qty: r.qty,
            price_centavos: r.price_centavos,
          })),
        }),
      });
      setResult(res);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not save. Try again.");
    } finally {
      setBusy(false);
    }
  }

  if (result) {
    return (
      <>
        <PageHeader eyebrow="Products" title="Upload a file" back="/stock/add" />
        <Card className="text-center">
          <MascotMessage emote="success" title={`Added ${result.created} product${result.created === 1 ? "" : "s"}`}>
            {result.stocked > 0 && `${result.stocked} came in with stock. `}
            {result.skipped.length > 0 && `${result.skipped.length} skipped because they were already there.`}
          </MascotMessage>
          {kind === "cost" && hasPrices && (
            <p className="mt-3 text-sm text-muted">
              Prices were saved as your cost. Tap <b className="text-accent-text">Add price</b> on each product to set
              its selling price.
            </p>
          )}
          <Link href="/stock" className={`${buttonClass()} mt-4`}>
            Go to Stock
          </Link>
        </Card>
      </>
    );
  }

  return (
    <>
      <PageHeader eyebrow="Products" title="Upload a file" back="/stock/add" />

      <input
        ref={input}
        type="file"
        accept=".csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        className="hidden"
        onChange={(e) => pick(e.target.files?.[0])}
      />

      {!rows && (
        <Card className="flex flex-col gap-4">
          <ol className="flex flex-col gap-3">
            {STEPS.map((step, i) => (
              <li key={step} className="flex items-start gap-3">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-background text-sm font-bold text-text">
                  {i + 1}
                </span>
                <span className="pt-0.5 text-[15px] text-text">{step}</span>
              </li>
            ))}
          </ol>
          <div>
            <p className="text-xs font-bold tracking-[0.06em] text-muted uppercase">Columns</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {["Name", "Category", "Unit", "Qty", "Price"].map((h) => (
                <span key={h} className="rounded-full bg-background px-3 py-1 text-sm font-semibold text-text">
                  {h}
                </span>
              ))}
            </div>
          </div>
          <p className="-mt-1 text-sm text-muted">
            Only Name is required. You can also upload your own CSV or Excel file with these columns, up to 500
            products.
          </p>
          <a href="/templates/sukat-products.xlsx" download className={ghostButtonClass}>
            <Icon name="download" size={20} />
            Download Excel template
          </a>
          <Button type="button" icon="upload" disabled={busy} onClick={() => input.current?.click()}>
            {busy ? "Reading file…" : "Choose file"}
          </Button>
        </Card>
      )}

      {error && (
        <p role="alert" className="mt-3 text-sm text-red">
          {error}
        </p>
      )}

      {rows && (
        <>
          <div className="mb-4 flex items-center justify-between gap-3">
            <p className="min-w-0 truncate text-sm text-muted">{fileName}</p>
            <button
              type="button"
              onClick={() => input.current?.click()}
              disabled={busy}
              className="min-h-11 shrink-0 px-1 text-sm font-bold text-accent-text"
            >
              Choose another
            </button>
          </div>

          {hasPrices && (
            <section className="mb-4 rounded-card bg-surface p-4" aria-labelledby="price-kind">
              <h2 id="price-kind" className="font-bold text-text">
                The prices in this file are:
              </h2>
              <div className="mt-3 flex gap-2" role="group" aria-labelledby="price-kind">
                <Chip selected={kind === "selling"} onClick={() => setKind("selling")}>
                  Selling price
                </Chip>
                <Chip selected={kind === "cost"} onClick={() => setKind("cost")}>
                  My cost
                </Chip>
              </div>
              <p className="mt-2 text-sm text-muted">
                {kind === "selling"
                  ? "Saved as each product's selling price."
                  : "Saved on the stock-in as what you paid. You add selling prices after."}
              </p>
            </section>
          )}

          <ul className="flex flex-col gap-2">
            {rows.map((r) => {
              const badge = r.status === "new" ? null : STATUS_BADGE[r.status];
              return (
                <li key={r.row}>
                  <Card className={`flex items-center gap-3 ${badge ? "opacity-70" : ""}`}>
                    <div className="min-w-0 flex-1">
                      <b className="block leading-snug text-text">{r.name}</b>
                      <small className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted">
                        {badge && <Badge tone={badge.tone}>{badge.text}</Badge>}
                        <span>
                          {r.status === "error"
                            ? `Row ${r.row}: ${r.message}`
                            : [
                                r.category,
                                r.qty !== null ? `${formatQty(r.qty)} ${unitLabel(r.base_unit)}` : unitLabel(r.base_unit),
                                r.price_centavos !== null ? formatPeso(r.price_centavos) : null,
                              ]
                                .filter(Boolean)
                                .join(" · ")}
                        </span>
                      </small>
                      {r.status === "new" && r.warning && (
                        <p className="mt-2 flex items-start gap-1.5 rounded-button bg-amber-soft px-2.5 py-1.5 text-[13px] font-semibold text-amber-text">
                          <Icon name="alert" size={16} className="mt-px shrink-0" />
                          {r.warning}
                        </p>
                      )}
                    </div>
                  </Card>
                </li>
              );
            })}
          </ul>

          <div className="sticky bottom-0 -mx-5 mt-4 bg-background px-5 pt-3 pb-5">
            {ready.length === 0 ? (
              <p className="text-center text-sm text-muted">Nothing new to add. Fix the file and choose it again.</p>
            ) : (
              <Button type="button" size="lg" disabled={busy} onClick={save}>
                {busy ? "Adding…" : `Add ${ready.length} product${ready.length === 1 ? "" : "s"}`}
              </Button>
            )}
          </div>
        </>
      )}
    </>
  );
}
