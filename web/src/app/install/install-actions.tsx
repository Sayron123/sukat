"use client";

import Image from "next/image";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";

import { Icon, type IconName } from "@/components/icons";
import { CopyLink } from "@/components/install-app";
import { qrMatrix } from "@/lib/qr";
import {
  promptInstall,
  useCanPrompt,
  useInAppBrowser,
  useInstalled,
  usePlatform,
  type Platform,
} from "@/lib/use-install";

/*
 * The parts of /install that depend on the visitor's device. The server renders a
 * neutral placeholder; the right version appears once the browser is checked.
 */

type Phone = "ios" | "android";

// "Using an iPhone?" switches the steps shown to the other phone. Shared by the hero
// link and the steps section, which are separate parts of the page.
let chosen: Phone | null = null;
const chosenListeners = new Set<() => void>();
function subscribeChosen(listener: () => void) {
  chosenListeners.add(listener);
  return () => chosenListeners.delete(listener);
}
function choose(phone: Phone) {
  chosen = phone;
  chosenListeners.forEach((l) => l());
}
function useChosen(): Phone | null {
  return useSyncExternalStore(subscribeChosen, () => chosen, () => null);
}

/** Which steps to show: the visitor's own phone, the one they switched to, or both (computer). */
function useShown(): Platform | null {
  const platform = usePlatform();
  const picked = useChosen();
  if (!platform) return null;
  return picked ?? platform;
}

function scrollToSteps() {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.getElementById("install")?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
}

const mainButton =
  "flex h-[58px] w-full items-center justify-center gap-2.5 rounded-2xl bg-[#C2410C] px-5 text-[17px] font-bold text-white shadow-[0_8px_20px_rgba(194,65,12,0.28)] press hover:bg-[#9A3412] disabled:opacity-60 sm:w-auto sm:min-w-[300px]";

// ---------------------------------------------------------------- key chips

/** A thing to tap, drawn like a small key: white, thin border, icon and/or label. */
function Key({ icon, label, blue = false, iconOnly = false }: { icon?: IconName; label: string; blue?: boolean; iconOnly?: boolean }) {
  return (
    <span
      className={`mx-0.5 inline-flex h-7 items-center gap-1.5 rounded-lg border border-[#D6D3D1] bg-white align-middle text-sm leading-none font-bold whitespace-nowrap shadow-[0_1px_0_#D6D3D1] max-[320px]:h-auto max-[320px]:min-h-7 max-[320px]:py-1 max-[320px]:leading-tight max-[320px]:whitespace-normal ${
        iconOnly ? "px-1.5" : "px-2"
      } ${blue ? "text-[#2563EB]" : "text-[#1C1917]"}`}
    >
      {icon && <Icon name={icon} size={16} />}
      {iconOnly ? <span className="sr-only">{label}</span> : label}
    </span>
  );
}

const IOS_STEPS: ReactNode[] = [
  <>
    In Safari, tap <Key icon="dots-h" label="More" iconOnly /> next to the address bar.
  </>,
  <>
    Tap <Key icon="share" label="Share" blue />
  </>,
  <>
    Scroll down and tap <Key icon="add-square" label="Add to Home Screen" />
  </>,
  <>
    Leave <b>Open as Web App</b> on, then tap <Key label="Add" blue />
  </>,
];

const IOS_OLDER = (
  <>
    Older iPhone? Tap <Key icon="share" label="Share" blue iconOnly /> at the bottom of Safari, then <b>Add to Home Screen</b>.
  </>
);

const ANDROID_STEPS: ReactNode[] = [
  <>
    Tap <b>Install Sukat</b> on this page.
  </>,
  <>
    Tap <Key label="Install" /> in the box that pops up.
  </>,
  <>Open Sukat from your home screen.</>,
];

const ANDROID_FALLBACK = (
  <>
    No pop-up? In Chrome tap <Key icon="dots" label="Menu" iconOnly /> then <b>Install app</b>.
  </>
);

const IN_APP_STEPS: ReactNode[] = [
  <>
    Tap <Key icon="dots-h" label="More" iconOnly /> or <Key icon="dots" label="Menu" iconOnly /> at the top.
  </>,
  <>
    Tap <b>Open in browser</b>. It may say Open in Chrome or Open in Safari.
  </>,
];

function Steps({ steps }: { steps: ReactNode[] }) {
  return (
    <ol className="flex flex-col gap-1.5">
      {steps.map((s, i) => (
        <li key={i} className="flex items-baseline gap-3">
          <span aria-hidden className="w-[22px] shrink-0 font-brand text-xl font-extrabold text-[#C2410C]">
            {i + 1}
          </span>
          <span className="sr-only">Step {i + 1}: </span>
          <span className="text-[15px] leading-[30px]">{s}</span>
        </li>
      ))}
    </ol>
  );
}

// ---------------------------------------------------------------- iPhone sheet

function IosSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby="ios-sheet-title"
      aria-describedby="ios-sheet-help"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
      className="mx-auto mt-auto mb-0 max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-t-[26px] bg-white text-[#1C1917] shadow-[0_-10px_40px_rgba(0,0,0,0.2)] backdrop:bg-[#1C1917]/50 open:motion-safe:animate-sheet-up backdrop:motion-safe:animate-fade-in"
    >
      <div className="flex flex-col gap-3.5 px-5 pt-2.5 pb-[calc(26px+env(safe-area-inset-bottom))]">
        <div aria-hidden className="h-[5px] w-10 self-center rounded-full bg-[#D6D3D1]" />
        <div className="flex items-center gap-3">
          <Image src="/icon-192.png" alt="" width={52} height={52} className="shrink-0 rounded-xl max-[320px]:hidden" />
          <div className="min-w-0 flex-1">
            <h2 id="ios-sheet-title" className="font-brand text-[22px] leading-tight font-extrabold">
              Add Sukat to your Home Screen
            </h2>
            <p id="ios-sheet-help" className="mt-0.5 text-sm text-[#57534E]">
              4 taps in Safari. It opens like an app.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="grid h-11 w-11 shrink-0 self-start place-items-center rounded-full bg-[#F5F5F4] text-[#1C1917] hover:bg-[#E7E5E4]"
          >
            <Icon name="close" size={20} />
          </button>
        </div>
        <ol>
          {IOS_STEPS.map((s, i) => (
            <li key={i} className={`flex min-h-[52px] items-center gap-3.5 py-1 ${i > 0 ? "border-t border-[#D6D3D1]" : ""}`}>
              <span
                aria-hidden
                className="grid h-[30px] w-[30px] shrink-0 place-items-center rounded-full bg-[#1C1917] font-brand text-[15px] font-extrabold text-white"
              >
                {i + 1}
              </span>
              <span className="sr-only">Step {i + 1}: </span>
              <span className="text-[15px] leading-7">{s}</span>
            </li>
          ))}
        </ol>
        <p className="rounded-[14px] bg-[#F5F5F4] px-3.5 py-3 text-[13px] leading-[26px] text-[#57534E]">{IOS_OLDER}</p>
      </div>
    </dialog>
  );
}

// ---------------------------------------------------------------- QR card (computer)

const noopSubscribe = () => () => {};

/** This page's address as a QR code, drawn as one SVG path. */
function QrCode({ size = 132 }: { size?: number }) {
  const url = useSyncExternalStore(noopSubscribe, () => `${location.origin}/install`, () => "");
  const path = useMemo(() => {
    const m = url ? qrMatrix(url) : null;
    if (!m) return null;
    let d = "";
    m.forEach((row, y) => row.forEach((dark, x) => dark && (d += `M${x} ${y}h1v1h-1z`)));
    return { d, n: m.length };
  }, [url]);
  if (!path) return <div style={{ width: size, height: size }} />;
  const quiet = 2;
  return (
    <svg
      role="img"
      aria-label={`QR code for ${url}`}
      width={size}
      height={size}
      viewBox={`${-quiet} ${-quiet} ${path.n + quiet * 2} ${path.n + quiet * 2}`}
      shapeRendering="crispEdges"
      className="block"
    >
      <rect x={-quiet} y={-quiet} width={path.n + quiet * 2} height={path.n + quiet * 2} fill="#FFFFFF" />
      <path d={path.d} fill="#1C1917" />
    </svg>
  );
}

function QrCard() {
  return (
    <div className="flex max-w-[520px] items-center gap-5 rounded-[22px] border-[1.5px] border-[#D6D3D1] bg-white py-4 pr-[22px] pl-4">
      <div className="shrink-0 rounded-[14px] border-2 border-[#1C1917] bg-white p-2">
        <QrCode />
      </div>
      <div className="flex min-w-0 flex-col gap-1.5">
        <p className="font-brand text-2xl leading-tight font-extrabold">Install on your phone</p>
        <p className="text-[15px] leading-[23px] text-[#57534E]">
          Point your phone’s camera at this code. Works on Android and iPhone, no app store needed.
        </p>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- hero action

function OtherPhoneLink({ shown }: { shown: Phone }) {
  const other: Phone = shown === "ios" ? "android" : "ios";
  return (
    <button
      type="button"
      onClick={() => {
        choose(other);
        scrollToSteps();
      }}
      className="min-h-11 font-bold text-[#C2410C] underline-offset-2 hover:text-[#9A3412] hover:underline"
    >
      {other === "ios" ? "Using an iPhone?" : "Using Android?"}
    </button>
  );
}

/** The main action under the headline, for this device. */
export function HeroActions() {
  const platform = usePlatform();
  const shown = useShown();
  const canPrompt = useCanPrompt();
  const installed = useInstalled();
  const inApp = useInAppBrowser();
  const [sheet, setSheet] = useState(false);
  const [pending, setPending] = useState(false);

  async function install() {
    setPending(true);
    try {
      await promptInstall();
    } finally {
      setPending(false);
    }
  }

  // Server render and first paint: keep the button's room so nothing jumps.
  if (!platform || !shown) return <div aria-hidden className="h-[106px]" />;

  if (installed) {
    return (
      <p className="flex items-center gap-2.5 rounded-2xl border-[1.5px] border-[#D6D3D1] bg-white px-4 py-3.5 text-[15px] leading-snug">
        <Icon name="check" size={22} className="text-[#15803D]" />
        <span>
          <b>Sukat is installed.</b> Open it from your home screen.
        </span>
      </p>
    );
  }

  if (inApp) {
    return (
      <div className="flex flex-col gap-2.5">
        <button type="button" onClick={scrollToSteps} className={mainButton}>
          <Icon name="forward" size={22} />
          Open in your browser to install
        </button>
        <p className="text-sm text-[#57534E]">This app’s browser can’t install Sukat.</p>
      </div>
    );
  }

  if (platform === "desktop") {
    return (
      <div className="flex flex-col items-start gap-4">
        <QrCard />
        {canPrompt && (
          <button
            type="button"
            onClick={install}
            disabled={pending}
            className="inline-flex h-12 items-center gap-2.5 rounded-[14px] border-[1.5px] border-[#D6D3D1] bg-white pr-[18px] pl-3.5 text-base font-bold press hover:bg-[#F5F5F4] disabled:opacity-60"
          >
            <Icon name="monitor" size={20} />
            Install on this computer
          </button>
        )}
      </div>
    );
  }

  const ios = platform === "ios";
  return (
    <div className="flex flex-col gap-2.5">
      {ios ? (
        <button type="button" onClick={() => setSheet(true)} className={mainButton} aria-haspopup="dialog">
          <Icon name="add-square" size={22} />
          Add to Home Screen
        </button>
      ) : (
        <button type="button" onClick={canPrompt ? install : scrollToSteps} disabled={pending} className={mainButton}>
          <Icon name="download" size={22} />
          Install Sukat
        </button>
      )}
      <div className="flex flex-wrap items-center justify-between gap-x-4 text-sm sm:justify-start">
        <span className="text-[#57534E]">Free. No {ios ? "App Store" : "Play Store"} needed.</span>
        <OtherPhoneLink shown={platform} />
      </div>
      {ios && <IosSheet open={sheet} onClose={() => setSheet(false)} />}
    </div>
  );
}

// ---------------------------------------------------------------- install steps

const h2 = "font-brand text-[30px] leading-tight font-extrabold tracking-[-0.01em] lg:text-[40px]";

function IosSteps() {
  return (
    <div className="flex flex-col gap-4">
      <Steps steps={IOS_STEPS} />
      <p className="text-sm leading-7 text-[#57534E]">{IOS_OLDER}</p>
    </div>
  );
}

function AndroidSteps() {
  return (
    <div className="flex flex-col gap-4">
      <Steps steps={ANDROID_STEPS} />
      <p className="text-sm leading-7 text-[#57534E]">{ANDROID_FALLBACK}</p>
    </div>
  );
}

/** "Install" section: only this device's steps (both phones on a computer). */
export function InstallSteps() {
  const platform = usePlatform();
  const shown = useShown();
  const installed = useInstalled();
  const inApp = useInAppBrowser();

  if (!platform || !shown || installed) return null;

  if (inApp) {
    return (
      <section id="install" aria-labelledby="install-title" className="mx-auto flex max-w-[1440px] scroll-mt-4 flex-col gap-4 px-5 py-8 lg:px-[72px] lg:py-16">
        <h2 id="install-title" className={h2}>
          Open this page in your browser
        </h2>
        <p className="text-[15px] leading-relaxed text-[#57534E]">
          Facebook, Messenger, Instagram and TikTok can’t install apps. Open this page in{" "}
          {platform === "ios" ? "Safari" : "Chrome"} first.
        </p>
        <Steps steps={IN_APP_STEPS} />
        <div className="max-w-md">
          <CopyLink />
        </div>
      </section>
    );
  }

  if (shown === "desktop") {
    return (
      <section
        id="install"
        aria-labelledby="install-title"
        className="mx-auto grid max-w-[1440px] scroll-mt-4 gap-10 px-5 py-8 md:grid-cols-2 lg:grid-cols-[340px_1fr_1fr] lg:gap-12 lg:px-[72px] lg:py-16"
      >
        <div className="flex flex-col gap-3 md:col-span-2 lg:col-span-1">
          <h2 id="install-title" className={h2}>
            Install it in under a minute
          </h2>
          <p className="text-base leading-[25px] text-[#57534E]">
            Open this page on your phone first. Scan the code above, or type the address into your browser.
          </p>
        </div>
        <div className="flex flex-col gap-4">
          <h3 className="text-lg font-extrabold">On Android, in Chrome</h3>
          <AndroidSteps />
        </div>
        <div className="flex flex-col gap-4">
          <h3 className="text-lg font-extrabold">On iPhone, in Safari</h3>
          <IosSteps />
        </div>
      </section>
    );
  }

  const ios = shown === "ios";
  const own = shown === platform;
  return (
    <section id="install" aria-labelledby="install-title" className="mx-auto flex max-w-[1440px] scroll-mt-4 flex-col gap-4 px-5 py-8 lg:px-[72px] lg:py-16">
      <h2 id="install-title" className={h2}>
        {ios ? (own ? "Add it to this iPhone" : "Add it to an iPhone") : own ? "Install on this phone" : "Install on Android"}
      </h2>
      <div className="max-w-xl">{ios ? <IosSteps /> : <AndroidSteps />}</div>
      {!own && platform !== "desktop" && (
        <p className="text-sm">
          <OtherPhoneLink shown={shown} />
        </p>
      )}
    </section>
  );
}
