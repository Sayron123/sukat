import type { ComponentProps, ReactNode } from "react";

import { Icon, type IconName } from "./icons";
import { Mascot, type Emote } from "./mascot";
import { SukatMascot } from "./sukat-mascot";

/** White card with a light border (product rows, review lines, lists). */
export function Card({
  className = "",
  padded = true,
  ...props
}: ComponentProps<"div"> & { padded?: boolean }) {
  return (
    <div
      className={`rounded-card border border-border bg-surface ${padded ? "p-4" : ""} ${className}`}
      {...props}
    />
  );
}

/** Info box with an optional icon or mascot and bold title. */
export function Notice({
  icon,
  mascot,
  title,
  children,
  className = "",
  ...props
}: Omit<ComponentProps<"div">, "title"> & { icon?: IconName; mascot?: Emote; title?: ReactNode }) {
  return (
    <div className={`flex gap-3 rounded-card bg-surface p-4 text-sm ${mascot ? "items-center" : ""} ${className}`} {...props}>
      {mascot ? (
        <Mascot emote={mascot} size={52} alt="" className="-my-1" />
      ) : (
        icon && <Icon name={icon} size={20} className="mt-px" />
      )}
      <div className="min-w-0">
        {title && <p className="font-bold text-text">{title}</p>}
        {children && <div className={`leading-snug text-muted ${title ? "mt-1" : ""}`}>{children}</div>}
      </div>
    </div>
  );
}

const BADGE_TONES = {
  red: "border-red-edge bg-red-soft text-red",
  amber: "border-amber-edge bg-amber-soft text-amber-text",
  green: "border-green-edge bg-green-soft text-green-text",
  neutral: "border-border bg-surface text-muted",
  accent: "border-accent bg-surface text-accent-text",
} as const;

export function Badge({
  tone = "neutral",
  className = "",
  ...props
}: ComponentProps<"span"> & { tone?: keyof typeof BADGE_TONES }) {
  return (
    <span
      className={`inline-flex min-h-6 shrink-0 items-center justify-center whitespace-nowrap rounded-full border px-2.5 text-[13px] leading-none font-bold ${BADGE_TONES[tone]} ${className}`}
      {...props}
    />
  );
}

export function isOutOfStock(qty: string): boolean {
  return Number(qty) <= 0;
}

export function StockBadge({ qty, low }: { qty: string; low: boolean }) {
  if (isOutOfStock(qty)) return <Badge tone="red">Out of stock</Badge>;
  if (low) return <Badge tone="red">Low</Badge>;
  return null;
}

export function SavedStatus({ show, children = "Saved" }: { show: boolean; children?: ReactNode }) {
  if (!show) return null;
  return (
    <p
      role="status"
      className="inline-flex min-h-9 w-fit items-center gap-1.5 rounded-button border border-green-edge bg-green-soft py-1 pr-3 pl-1.5 text-[13px] leading-snug font-bold text-green-text motion-safe:animate-pop-in"
    >
      <Mascot emote="success" size={28} alt="" />
      {children}
    </p>
  );
}

const BUTTON_COLORS = {
  primary: "bg-accent shadow-[0_2px_4px_rgba(124,45,18,0.15)] hover:bg-accent-pressed active:bg-accent-pressed",
  danger: "bg-red-fill hover:bg-red-fill/90 active:bg-red-fill/90",
  success: "bg-green",
} as const;

const BUTTON_SIZES = { md: "h-12 text-[15px]", lg: "h-14 text-base" } as const;

/** Class names for a filled button, also used to style links as buttons. */
export function buttonClass(
  variant: keyof typeof BUTTON_COLORS = "primary",
  size: keyof typeof BUTTON_SIZES = "md",
) {
  return `flex w-full items-center justify-center gap-2.5 rounded-button px-4 font-bold text-white press disabled:opacity-45 ${BUTTON_SIZES[size]} ${BUTTON_COLORS[variant]}`;
}

/** Filled button. Use `variant` for color (passing bg-* classes would conflict). */
export function Button({
  className = "",
  variant = "primary",
  size = "md",
  icon,
  children,
  ...props
}: ComponentProps<"button"> & {
  variant?: keyof typeof BUTTON_COLORS;
  size?: keyof typeof BUTTON_SIZES;
  icon?: IconName;
}) {
  return (
    <button className={`${buttonClass(variant, size)} ${className}`} {...props}>
      {icon && <Icon name={icon} />}
      {children}
    </button>
  );
}

/** Class names for an outlined button, also used to style links as buttons. */
export const ghostButtonClass =
  "flex h-12 items-center justify-center gap-2 rounded-button border border-line bg-surface px-4 text-[15px] font-semibold text-muted press hover:bg-border/40 disabled:opacity-45";

/** Secondary (outlined) button. */
export function GhostButton({ className = "", ...props }: ComponentProps<"button">) {
  return <button className={`${ghostButtonClass} ${className}`} {...props} />;
}

/** Underlined grey text button ("Start over", "New store? Sign up here"). */
export const textLinkClass = "inline-flex min-h-11 items-center text-[13px] text-muted underline";

/**
 * Labelled input. `prefix`/`suffix` show inside the box (₱, units). `compact` is the small
 * style used in review lines (grey label, 42px box).
 */
export function Field({
  label,
  id,
  hint,
  prefix,
  suffix,
  action,
  labelAction,
  invalid,
  compact = false,
  wrapperClassName = "",
  ...props
}: ComponentProps<"input"> & {
  label: string;
  id: string;
  hint?: ReactNode;
  prefix?: string;
  suffix?: string;
  action?: ReactNode;
  /** Shown at the right end of the label row, e.g. a "Forgot password?" link. Keep it one line, short. */
  labelAction?: ReactNode;
  invalid?: boolean;
  compact?: boolean;
  wrapperClassName?: string;
}) {
  return (
    <div className={`flex min-w-0 flex-col ${labelAction ? "relative" : ""} ${wrapperClassName}`}>
      <label
        htmlFor={id}
        className={compact ? "mb-1.5 text-[13px] text-subtle" : "mb-[7px] text-[13px] font-bold text-text"}
      >
        {label}
      </label>
      <div
        className={`flex w-full min-w-0 items-center overflow-hidden rounded-button border bg-surface has-[input:autofill]:bg-autofill focus-within:ring-1 ${
          compact ? "h-[42px]" : "h-12"
        } ${invalid ? "border-red focus-within:ring-red" : "border-line focus-within:border-text focus-within:ring-text"}`}
      >
        {/* ₱ and units: same size as the typed value so they read as one line with it,
            muted so the number stays the main thing, a small gap instead of full padding. */}
        {prefix && (
          <span className={`shrink-0 text-muted select-none ${compact ? "pl-[7px] text-[13px]" : "pl-3"}`}>
            {prefix}
          </span>
        )}
        <input
          id={id}
          aria-invalid={invalid || undefined}
          className={`h-full w-full min-w-0 bg-transparent text-text outline-none placeholder:text-subtle ${
            compact ? "text-[13px] font-semibold" : ""
          } ${prefix ? (compact ? "pl-1" : "pl-1.5") : compact ? "pl-[7px]" : "pl-3"} ${
            suffix ? (compact ? "pr-1" : "pr-1.5") : compact ? "pr-[7px]" : "pr-3"
          }`}
          {...props}
        />
        {suffix && (
          <span
            className={`shrink-0 whitespace-nowrap text-muted select-none ${compact ? "pr-[7px] text-[13px]" : "pr-3"}`}
          >
            {suffix}
          </span>
        )}
        {action}
      </div>
      {hint &&<p className="mt-1.5 text-[13px] leading-snug text-subtle">{hint}</p>}
      {/* After the input in DOM order so Tab goes label → input → link, but drawn at the
          right end of the label row. */}
      {labelAction && <div className="absolute -top-1.5 right-0 flex h-8 items-center">{labelAction}</div>}
    </div>
  );
}

export function Select({
  label,
  id,
  children,
  hideLabel = false,
  icon,
  wrapperClassName = "",
  ...props
}: ComponentProps<"select"> & {
  label: string;
  id: string;
  hideLabel?: boolean;
  icon?: IconName;
  wrapperClassName?: string;
}) {
  return (
    <div className={`flex min-w-0 flex-col ${wrapperClassName}`}>
      <label htmlFor={id} className={hideLabel ? "sr-only" : "mb-[7px] text-[13px] font-bold text-text"}>
        {label}
      </label>
      <div className="relative">
        {icon && (
          <Icon name={icon} size={19} className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted" />
        )}
        <select
          id={id}
          className={`h-12 w-full min-w-0 rounded-button border border-line bg-surface pr-3 text-text outline-none focus:border-text focus:ring-1 focus:ring-text ${
            icon ? "pl-10.5" : "pl-3"
          }`}
          {...props}
        >
          {children}
        </select>
      </div>
    </div>
  );
}

/** Search input with a magnifier icon. */
export function SearchBox({ className = "", ...props }: ComponentProps<"input">) {
  return (
    <div
      className={`flex h-12 items-center gap-2.5 rounded-button border border-line bg-surface px-3.5 text-muted focus-within:border-text focus-within:ring-1 focus-within:ring-text ${className}`}
    >
      <Icon name="search" size={19} />
      <input
        type="search"
        className="h-full w-full min-w-0 bg-transparent text-[15px] text-text outline-none placeholder:text-subtle"
        {...props}
      />
    </div>
  );
}

export function Chip({
  selected,
  className = "",
  ...props
}: ComponentProps<"button"> & { selected: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={`h-10 shrink-0 whitespace-nowrap rounded-button border-[1.5px] px-4 text-sm font-bold press-sm ${
        selected ? "border-text bg-text text-inverse" : "border-line bg-background text-text hover:bg-surface"
      } ${className}`}
      {...props}
    />
  );
}

/** Round grey circle with initials. */
export function Avatar({
  name,
  large = false,
  accent = false,
  text,
}: {
  name: string;
  large?: boolean;
  accent?: boolean;
  text?: string;
}) {
  return (
    <span
      aria-hidden
      className={`grid shrink-0 place-items-center rounded-full font-bold ${
        accent ? "bg-accent text-[15px] font-extrabold text-white" : "bg-border text-[13px] text-text"
      } ${large ? "h-12 w-12" : "h-[42px] w-[42px]"}`}
    >
      {text ?? initials(name)}
    </span>
  );
}

/** "Juan dela Cruz" -> "JC" (first and last word). */
export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "?";
  const first = words[0][0];
  const last = words.length > 1 ? words[words.length - 1][0] : "";
  return (first + last).toUpperCase();
}

/** Previous / Page x of y / Next row. */
export function Pager({
  page,
  pages,
  onPage,
}: {
  page: number;
  pages: number;
  onPage: (page: number) => void;
}) {
  if (pages <= 1) return null;
  return (
    <div className="flex items-center justify-between gap-2">
      <GhostButton type="button" disabled={page <= 1} onClick={() => onPage(page - 1)}>
        Previous
      </GhostButton>
      <span className="text-sm text-muted">
        Page {page} of {pages}
      </span>
      <GhostButton type="button" disabled={page >= pages} onClick={() => onPage(page + 1)}>
        Next
      </GhostButton>
    </div>
  );
}

export function Loading({ text = "Loading…" }: { text?: string }) {
  return (
    <div role="status" className="flex animate-loading-in flex-col items-center pt-[18vh] text-center">
      <SukatMascot motion="walk" size={72} alt="" />
      <p className="mt-3 text-sm text-muted">{text}</p>
    </div>
  );
}

export function Skeleton({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div role="status" className={`animate-loading-in ${className}`}>
      <span className="sr-only">Loading…</span>
      {children}
    </div>
  );
}

export function Bar({ className = "" }: { className?: string }) {
  return <span aria-hidden className={`block rounded-md bg-border motion-safe:animate-pulse ${className}`} />;
}
