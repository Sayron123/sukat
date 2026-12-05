"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";

import { promptInstall, useInstallMode } from "@/lib/use-install";

import { Icon } from "./icons";
import { Mascot } from "./mascot";
import { Button, buttonClass, ghostButtonClass } from "./ui";

const noopSubscribe = () => () => {};
const installUrl = () => `${location.origin}/install`;

/** The link to this page, shown in full and copyable, for when the in-app browser has no "Open in browser". */
export function CopyLink() {
  const url = useSyncExternalStore(noopSubscribe, installUrl, () => "/install");
  const [status, setStatus] = useState<"copied" | "failed" | null>(null);

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setStatus("copied");
    } catch {
      // Some in-app browsers block the clipboard. Select the text so a long press copies it.
      document.getElementById("install-link")?.focus();
      setStatus("failed");
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor="install-link" className="text-[13px] font-bold text-text">
        Or copy the link and paste it in Chrome or Safari
      </label>
      <div className="flex flex-wrap gap-2">
        <input
          id="install-link"
          readOnly
          value={url}
          onFocus={(e) => e.currentTarget.select()}
          className="h-12 min-w-0 flex-[1_1_12rem] rounded-button border border-line bg-surface px-3 text-[15px] text-text outline-none focus:border-text focus:ring-1 focus:ring-text"
        />
        <button type="button" onClick={copy} className={`${ghostButtonClass} h-auto min-h-12 flex-[1_1_auto] py-2 text-text`}>
          <Icon name={status === "copied" ? "check" : "copy"} size={20} />
          {status === "copied" ? "Copied" : "Copy link"}
        </button>
      </div>
      <p role="status" className="text-[13px] text-muted">
        {status === "copied" && "Link copied. Open Chrome or Safari and paste it."}
        {status === "failed" && "Could not copy. Press and hold the link to copy it."}
      </p>
    </div>
  );
}

/** Opens the browser's install prompt. Only render it when the mode is "prompt". */
export function InstallButton({ className = "", size = "lg" }: { className?: string; size?: "md" | "lg" }) {
  const [pending, setPending] = useState(false);
  async function install() {
    setPending(true);
    try {
      await promptInstall();
    } finally {
      setPending(false);
    }
  }
  return (
    <Button type="button" icon="install" size={size} onClick={install} disabled={pending} className={className}>
      Install Sukat
    </Button>
  );
}

const CARD_HIDDEN_KEY = "sukat-install-card-hidden";
const cardListeners = new Set<() => void>();

function subscribeCard(listener: () => void) {
  cardListeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    cardListeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

function cardHidden(): boolean {
  try {
    return localStorage.getItem(CARD_HIDDEN_KEY) === "1";
  } catch {
    return false;
  }
}

function hideCard() {
  try {
    localStorage.setItem(CARD_HIDDEN_KEY, "1");
  } catch {}
  cardListeners.forEach((listener) => listener());
}

/**
 * Home: "Install Sukat" tip, until it is closed or the app is installed. Not shown on a
 * computer without an install prompt (Firefox, Safari): the steps there are fiddly, and
 * More › Install app still has them.
 */
export function InstallCard() {
  const mode = useInstallMode();
  // Hidden on the server and until the browser is checked, so it never flashes.
  const hidden = useSyncExternalStore(subscribeCard, cardHidden, () => true);
  if (hidden || mode === "unknown" || mode === "installed" || mode === "desktop") return null;

  return (
    <section
      aria-labelledby="install-card-title"
      className="relative mb-6 flex flex-col gap-3 rounded-[20px] border border-border bg-surface p-3.5 motion-safe:animate-rise [animation-delay:90ms]"
    >
      <div className="flex items-center gap-3 pr-10">
        <Mascot emote="happy" size={56} alt="" />
        <div className="min-w-0">
          <h2 id="install-card-title" className="text-[17px] font-extrabold text-text">
            Install Sukat
          </h2>
          <p className="mt-0.5 text-[13px] leading-snug text-muted">Open it from your home screen, like any app.</p>
        </div>
      </div>
      {mode === "prompt" ? (
        <InstallButton size="md" />
      ) : (
        <Link href="/install" className={buttonClass("primary", "md")}>
          Show me how
        </Link>
      )}
      <button
        type="button"
        onClick={hideCard}
        aria-label="Close install tip"
        className="absolute top-2 right-2 grid h-11 w-11 place-items-center rounded-button text-muted hover:bg-border/40"
      >
        <Icon name="close" size={20} />
      </button>
    </section>
  );
}
