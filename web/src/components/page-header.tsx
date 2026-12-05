import Link from "next/link";
import type { ReactNode } from "react";

import { Icon } from "./icons";

export const backClass = "-ml-2 grid h-11 w-11 shrink-0 place-items-center rounded-button text-text hover:bg-surface";

/**
 * Sticky screen header: small uppercase line above a bold title, optional back arrow
 * (a link `back`, or a button `onBack`) and an optional action on the right.
 * Must sit directly inside AppPage's padded column.
 */
export function PageHeader({
  title,
  eyebrow,
  wrap = false,
  back,
  onBack,
  action,
}: {
  title: ReactNode;
  eyebrow?: ReactNode;
  wrap?: boolean;
  back?: string;
  onBack?: () => void;
  action?: ReactNode;
}) {
  return (
    <header className="sticky top-(--ruler-h,0px) z-10 -mx-5 mb-5 flex min-h-[88px] items-center justify-between gap-3 bg-background px-5 pt-[22px] pb-3.5">
      <div className="flex min-w-0 items-center gap-2.5">
        {back && (
          <Link href={back} aria-label="Go back" className={backClass}>
            <Icon name="arrow" />
          </Link>
        )}
        {onBack && !back && (
          <button type="button" onClick={onBack} aria-label="Go back" className={backClass}>
            <Icon name="arrow" />
          </button>
        )}
        <div className="min-w-0">
          {eyebrow && (
            <p className="truncate text-xs font-bold tracking-[0.06em] text-muted uppercase">{eyebrow}</p>
          )}
          <h1 className={`mt-0.5 text-2xl leading-tight font-extrabold text-text ${wrap ? "line-clamp-3 break-words" : "truncate"}`}>{title}</h1>
        </div>
      </div>
      {action}
    </header>
  );
}

/** Round 44px icon button for the header's right side. */
export const headerIconClass = "grid h-11 w-11 shrink-0 place-items-center rounded-button text-text hover:bg-surface";

export const headerTextActionClass =
  "-mr-2 flex h-11 shrink-0 items-center gap-1.5 rounded-button px-2 text-[15px] font-semibold text-text hover:bg-surface";
