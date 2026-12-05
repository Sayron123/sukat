"use client";

import { useSyncExternalStore } from "react";

/**
 * Installing Sukat as an app (the manifest makes it installable; there is no service worker).
 *
 * Chrome and Edge fire `beforeinstallprompt` once per page load, often before any screen
 * mounts, so the listener is added when this module loads. <InstallListener /> in the root
 * layout makes sure that happens on every page. Safari (iPhone, iPad) never fires it: there
 * the visitor adds the app from the Share menu by hand.
 */

/** Chrome's event; not in TypeScript's DOM types. */
type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

/**
 * What to show this visitor:
 * - installed: running as the installed app, or just installed from this tab. Show nothing.
 * - in-app: inside Facebook, Messenger, Instagram or TikTok. Open the link in a real browser first.
 * - prompt: the browser gave us an install prompt. Show an Install button.
 * - ios: iPhone or iPad. Share, then Add to Home Screen.
 * - android: no prompt (yet). Browser menu, then Install app.
 * - desktop: no prompt. Install icon in the address bar, or the browser menu.
 * - unknown: server render, before the browser is checked. Show nothing.
 */
export type InstallMode = "installed" | "in-app" | "prompt" | "ios" | "android" | "desktop" | "unknown";

const INSTALLED_KEY = "sukat-installed";
const STANDALONE = "(display-mode: standalone)";

let deferred: BeforeInstallPromptEvent | null = null;
const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((listener) => listener());
}

function remember(installed: boolean) {
  try {
    if (installed) localStorage.setItem(INSTALLED_KEY, "1");
    else localStorage.removeItem(INSTALLED_KEY);
  } catch {}
}

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (event) => {
    // Keep Chrome's mini bar away; we show our own button at the right moment.
    event.preventDefault();
    deferred = event as BeforeInstallPromptEvent;
    // The browser only offers this when the app is not installed, so an old
    // "installed" note (the app was removed since) no longer holds.
    remember(false);
    notify();
  });
  window.addEventListener("appinstalled", () => {
    deferred = null;
    remember(true);
    notify();
  });
}

function subscribe(listener: () => void) {
  const media = matchMedia(STANDALONE);
  listeners.add(listener);
  media.addEventListener("change", listener);
  return () => {
    listeners.delete(listener);
    media.removeEventListener("change", listener);
  };
}

function isStandalone(): boolean {
  return matchMedia(STANDALONE).matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
}

function installedHere(): boolean {
  try {
    return localStorage.getItem(INSTALLED_KEY) === "1";
  } catch {
    return false;
  }
}

/** Facebook, Messenger, Instagram and TikTok open links in their own browser, which cannot install apps. */
export function isInAppBrowser(ua: string): boolean {
  return /FBAN|FBAV|FB_IAB|FBIOS|FB4A|Messenger|Instagram|musical_ly|TikTok|BytedanceWebview|trill_/i.test(ua);
}

/** iPhone, iPod, or iPad (iPadOS says "Macintosh" but has a touch screen). */
export function isIos(ua: string, touchPoints: number): boolean {
  return /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && touchPoints > 1);
}

function mode(): InstallMode {
  if (isStandalone() || installedHere()) return "installed";
  const ua = navigator.userAgent;
  if (isInAppBrowser(ua)) return "in-app";
  if (deferred) return "prompt";
  if (isIos(ua, navigator.maxTouchPoints)) return "ios";
  if (/Android/i.test(ua)) return "android";
  return "desktop";
}

/**
 * Open the browser's install prompt. The event works once: after this the mode falls back
 * to menu steps until the browser offers the prompt again (on a later visit).
 */
export async function promptInstall(): Promise<"accepted" | "dismissed" | "unavailable"> {
  const event = deferred;
  if (!event) return "unavailable";
  deferred = null;
  await event.prompt();
  const { outcome } = await event.userChoice;
  if (outcome === "accepted") remember(true);
  notify();
  return outcome;
}

export function useInstallMode(): InstallMode {
  return useSyncExternalStore(subscribe, mode, () => "unknown");
}

export type Platform = "ios" | "android" | "desktop";

function platform(): Platform {
  const ua = navigator.userAgent;
  if (isIos(ua, navigator.maxTouchPoints)) return "ios";
  if (/Android/i.test(ua)) return "android";
  return "desktop";
}

/** iPhone/iPad, Android, or a computer. null on the server, before the browser is checked. */
export function usePlatform(): Platform | null {
  return useSyncExternalStore(noopSubscribe, platform, () => null);
}

/** True when the browser has handed us an install prompt (Chrome, Edge, Samsung Internet). */
export function useCanPrompt(): boolean {
  return useSyncExternalStore(subscribe, () => deferred !== null, () => false);
}

/** Running as the installed app, or installed from this browser. */
export function useInstalled(): boolean {
  return useSyncExternalStore(subscribe, () => isStandalone() || installedHere(), () => false);
}

/** Inside Facebook, Messenger, Instagram or TikTok. */
export function useInAppBrowser(): boolean {
  return useSyncExternalStore(noopSubscribe, () => isInAppBrowser(navigator.userAgent), () => false);
}

const noopSubscribe = () => () => {};

/** Mount once in the root layout so the prompt listener above is in place on every page. */
export function InstallListener() {
  return null;
}
