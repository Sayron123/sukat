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
  new: null,
  exists: null,
  archived: { tone: "amber", text: "Archived" },
  error: { tone: "red", text: "Fix in file" },
} as const;

const LEGEND = [
  { status: "new", text: "New", dot: "bg-green" },
  { status: "archived", text: "Archived", dot: "bg-amber" },
  { status: "error", text: "Fix in file", dot: "bg-red" },
] as const;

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

  function reset() {
    setResult(null);
    setRows(null);
    setFileName(null);
    setError(null);
    setKind("selling");
  }

  const ready = rows?.filter((r) => r.status === "new") ?? [];
  const errors = rows?.filter((r) => r.status === "error").length ?? 0;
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
        <Card className="animate-rise text-center">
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
          <div className="mt-4 flex flex-col gap-2">
            <Link href="/stock" className={`${buttonClass()} press`}>
              Go to Stock
            </Link>
            <button type="button" onClick={reset} className={`${ghostButtonClass} press`}>
              <Icon name="upload" size={20} />
              Upload another file
            </button>
          </div>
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
          <div className="mb-4 flex animate-rise items-center gap-3 rounded-card border border-border bg-surface py-2 pr-2 pl-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-button bg-background text-accent-text">
              <Icon name="file" size={20} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[15px] font-bold text-text">{fileName}</p>
              <p className="text-[13px] text-muted">
                {rows.length} row{rows.length === 1 ? "" : "s"}
              </p>
            </div>
            <button
              type="button"
              onClick={() => input.current?.click()}
              disabled={busy}
              className="h-11 shrink-0 rounded-button px-3 text-sm font-bold text-accent-text press-sm hover:bg-background disabled:opacity-50"
            >
              {busy ? "Reading…" : "Change upload"}
            </button>
          </div>

          <ul className="mb-4 flex flex-wrap gap-2" aria-label="Rows in this file">
            {LEGEND.map(({ status, text, dot }) => {
              const count = rows.filter((r) => r.status === status).length;
              return (
                <li
                  key={status}
                  className={`flex h-9 animate-rise items-center gap-2 rounded-full border border-border bg-surface px-3 text-sm font-semibold ${
                    count ? "text-text" : "text-subtle"
                  }`}
                >
                  <span className={`h-2.5 w-2.5 rounded-full ${dot} ${count ? "" : "opacity-40"}`} />
                  {count} {text}
                </li>
              );
            })}
          </ul>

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

          <ul className="stagger flex flex-col gap-2">
            {rows.map((r) => (
              <li key={r.row}>
                <FileRowCard row={r} />
              </li>
            ))}
          </ul>

          <div className="sticky bottom-0 -mx-5 mt-4 bg-background px-5 pt-3 pb-5">
            {errors > 0 && (
              <p role="status" className="mb-2 text-center text-sm text-red">
                Fix the {errors} red row{errors === 1 ? "" : "s"} in your file first.
              </p>
            )}
            {ready.length === 0 && errors === 0 ? (
              <p className="text-center text-sm text-muted">Nothing new to add.</p>
            ) : (
              <Button type="button" size="lg" disabled={busy || errors > 0 || ready.length === 0} onClick={save}>
                {busy ? "Adding…" : `Add ${ready.length} product${ready.length === 1 ? "" : "s"}`}
              </Button>
            )}
          </div>
        </>
      )}
    </>
  );
}

function FileRowCard({ row: r }: { row: FileRow }) {
  const badge = STATUS_BADGE[r.status];
  const price = r.price_centavos !== null ? `${formatPeso(r.price_centavos)}/${unitLabel(r.base_unit)}` : "No price";
  return (
    <Card
      className={`flex min-h-[88px] items-center gap-2 ${
        r.status === "error" ? "border-red-edge" : r.status === "new" ? "" : "opacity-60"
      }`}
    >
      <div className="min-w-0 flex-1">
        <b className="block text-base leading-snug text-text">{r.name}</b>
        <small className="mt-[5px] flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted">
          {badge && <Badge tone={badge.tone}>{badge.text}</Badge>}
          {r.status === "new" && <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-green" aria-label="New" />}
          {r.status === "error" ? (
            <span>
              Row {r.row}: {r.message}
            </span>
          ) : (
            <span>
              {r.category} · {price}
            </span>
          )}
        </small>
      </div>
      {r.status !== "error" && (
        <div className="min-w-[62px] shrink-0 text-right">
          <strong className="block text-[26px] leading-none font-bold text-text">
            {r.qty !== null ? formatQty(r.qty) : "0"}
          </strong>
          <span className="text-[13px] text-muted">{unitLabel(r.base_unit)}</span>
        </div>
      )}
    </Card>
  );
}
