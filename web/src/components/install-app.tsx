"use client";

import Link from "next/link";
import { useState, useSyncExternalStore, type ReactNode } from "react";

import { promptInstall, useInstallMode, useIsIos } from "@/lib/use-install";

import { Icon, type IconName } from "./icons";
import { Mascot } from "./mascot";
import { Button, buttonClass, ghostButtonClass } from "./ui";

type Step = { icon: IconName; text: ReactNode; hint?: ReactNode };

const IOS_STEPS: Step[] = [
  {
    icon: "share",
    text: (
      <>
        Tap <b>Share</b>
      </>
    ),
    hint: "In Safari it is in the bar at the bottom. On newer iPhones, tap ··· first.",
  },
  {
    icon: "add-square",
    text: (
      <>
        Tap <b>Add to Home Screen</b>
      </>
    ),
    hint: "Scroll down the list if you don’t see it.",
  },
  {
    icon: "check",
    text: (
      <>
        Tap <b>Add</b>
      </>
    ),
    hint: "Sukat is now on your home screen.",
  },
];

const ANDROID_STEPS: Step[] = [
  {
    icon: "dots",
    text: (
      <>
        Tap the menu <b>⋮</b>
      </>
    ),
    hint: "At the top right of Chrome.",
  },
  {
    icon: "phone",
    text: (
      <>
        Tap <b>Install app</b> or <b>Add to Home screen</b>
      </>
    ),
    hint: "In Samsung Internet, tap ☰, then Add page to, then Home screen.",
  },
  {
    icon: "check",
    text: (
      <>
        Tap <b>Install</b>
      </>
    ),
    hint: "Sukat is now on your home screen.",
  },
];

const DESKTOP_STEPS: Step[] = [
  {
    icon: "install",
    text: (
      <>
        Click <b>Install</b> in the address bar
      </>
    ),
    hint: "Works in Chrome and Edge. On a Mac in Safari, use File, then Add to Dock.",
  },
  {
    icon: "dots",
    text: (
      <>
        Or open the menu <b>⋮</b> and choose <b>Install Sukat</b>
      </>
    ),
  },
];

const IN_APP_STEPS: Step[] = [
  {
    icon: "dots-h",
    text: (
      <>
        Tap <b>···</b> or <b>⋮</b> at the top
      </>
    ),
  },
  {
    icon: "forward",
    text: (
      <>
        Tap <b>Open in browser</b>
      </>
    ),
    hint: "It may say Open in Chrome or Open in Safari.",
  },
];

/** Numbered steps, each with the button to look for. */
export function StepList({ steps }: { steps: Step[] }) {
  return (
    <ol className="@container flex flex-col gap-2">
      {steps.map((s, i) => (
        <li key={i} className="flex items-center gap-3 rounded-[14px] bg-background px-3 py-2.5">
          <span
            aria-hidden
            className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-text text-sm font-extrabold text-background"
          >
            {i + 1}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[15px] text-text">{s.text}</span>
            {s.hint && <small className="mt-0.5 block text-[13px] leading-snug text-muted">{s.hint}</small>}
          </span>
          {/* Dropped when the list is very narrow (big text, 200% zoom) so the words keep their room. */}
          <span className="hidden h-10 w-10 shrink-0 place-items-center rounded-[10px] bg-tile text-text @[16rem]:grid">
            <Icon name={s.icon} size={22} />
          </span>
        </li>
      ))}
    </ol>
  );
}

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

/** The right way to install for this visitor's device, for the /install page. */
export function InstallGuide() {
  const mode = useInstallMode();
  const ios = useIsIos();

  if (mode === "unknown") {
    return <p className="text-sm text-muted">Checking your browser…</p>;
  }

  if (mode === "installed") {
    return (
      <div className="flex items-center gap-3">
        <Mascot emote="success" size={56} alt="" />
        <p className="text-[15px] leading-snug text-text">
          <b>Sukat is installed.</b> <span className="text-muted">Open it from your home screen.</span>
        </p>
      </div>
    );
  }

  if (mode === "prompt") {
    return (
      <div className="flex flex-col gap-2">
        <InstallButton />
        <p className="text-center text-[13px] text-muted">Your browser will ask you to confirm.</p>
      </div>
    );
  }

  if (mode === "in-app") {
    return (
      <div className="flex flex-col gap-4">
        <p className="text-[15px] leading-snug text-text">
          This app’s browser can’t install Sukat. Open this page in <b>{ios ? "Safari" : "Chrome"}</b> first.
        </p>
        <StepList steps={IN_APP_STEPS} />
        <CopyLink />
      </div>
    );
  }

  const steps = mode === "ios" ? IOS_STEPS : mode === "android" ? ANDROID_STEPS : DESKTOP_STEPS;
  return <StepList steps={steps} />;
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
