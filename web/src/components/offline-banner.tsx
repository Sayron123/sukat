"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";

import { Mascot } from "./mascot";

function subscribe(onChange: () => void) {
  window.addEventListener("online", onChange);
  window.addEventListener("offline", onChange);
  return () => {
    window.removeEventListener("online", onChange);
    window.removeEventListener("offline", onChange);
  };
}

export function OfflineBanner() {
  const offline = useSyncExternalStore(
    subscribe,
    () => !navigator.onLine,
    () => false,
  );
  const banner = useRef<HTMLDivElement>(null);

  // Publish the banner's height as --offline-h on <html>, so full-height layouts (the
  // empty Ask Sukat screen) can leave room for it. 0px when online or unmounted.
  useEffect(() => {
    const root = document.documentElement.style;
    const el = banner.current;
    if (!offline || !el) {
      root.setProperty("--offline-h", "0px");
      return;
    }
    const observer = new ResizeObserver(() => root.setProperty("--offline-h", `${el.offsetHeight}px`));
    observer.observe(el);
    return () => {
      observer.disconnect();
      root.setProperty("--offline-h", "0px");
    };
  }, [offline]);

  if (!offline) return null;
  return (
    <div ref={banner} role="status" className="sticky top-0 z-30 border-b border-border bg-surface">
      <div className="mx-auto flex max-w-lg items-center gap-3 px-5 py-2 text-sm">
        <Mascot emote="offline" size={44} alt="" />
        <p className="min-w-0 leading-snug">
          <b className="text-text">No internet.</b>{" "}
          <span className="text-muted">Sukat will work again when you are back online.</span>
        </p>
      </div>
    </div>
  );
}
