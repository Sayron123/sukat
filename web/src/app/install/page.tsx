import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { Icon, type IconName } from "@/components/icons";
import { InstallGuide } from "@/components/install-app";
import { Mascot } from "@/components/mascot";
import { buttonClass, ghostButtonClass } from "@/components/ui";
import { getToken } from "@/lib/server/backend";

export const metadata: Metadata = {
  title: "Install Sukat",
  description: "Put Sukat on your home screen. It opens like any app.",
};

const REASONS: { icon: IconName; title: string; text: string }[] = [
  { icon: "phone", title: "One tap to open", text: "Sukat sits on your home screen with your other apps." },
  { icon: "monitor", title: "More room on screen", text: "No address bar or browser tabs in the way." },
  { icon: "clock", title: "No app store", text: "It takes a few seconds and almost no space." },
];

/**
 * Public page (no sign-in): why to install Sukat, and the steps for this visitor's
 * phone or computer. Share it with store owners, e.g. in a Messenger chat.
 */
export default function InstallPage() {
  return (
    <>
      <div aria-hidden className="tape-ruler h-2.5 w-full shrink-0" />
      <main className="mx-auto flex w-full max-w-lg flex-1 flex-col px-5 pt-6 pb-16">
        <div className="mb-6 flex flex-col items-center text-center motion-safe:animate-rise">
          <Mascot emote="happy" size={120} glow alt="" />
          <h1 className="mt-3 text-[26px] leading-tight font-extrabold tracking-tight text-text">Install Sukat</h1>
          <p className="mt-1.5 max-w-[310px] text-[15px] leading-[22px] text-muted">
            Put Sukat on your home screen. It opens like any app.
          </p>
        </div>

        <ul className="stagger overflow-hidden rounded-card border border-border bg-surface">
          {REASONS.map((r, n) => (
            <li key={r.title} className={`flex items-center gap-3 px-3.5 py-3 ${n > 0 ? "border-t border-border" : ""}`}>
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[10px] bg-accent-soft text-accent-text">
                <Icon name={r.icon} size={20} />
              </span>
              <span className="min-w-0 flex-1">
                <b className="block text-base text-text">{r.title}</b>
                <small className="mt-0.5 block text-[13px] text-muted">{r.text}</small>
              </span>
            </li>
          ))}
        </ul>
        <p className="mt-2.5 flex items-start gap-2 px-1 text-[13px] leading-snug text-muted">
          <Icon name="info" size={18} className="mt-px" />
          You still need internet to use Sukat, the same as in the browser.
        </p>

        <section aria-labelledby="install-steps" className="mt-6 rounded-[20px] border border-border bg-surface p-3.5">
          <h2 id="install-steps" className="mb-3 text-[17px] font-extrabold text-text">
            How to install
          </h2>
          <InstallGuide />
        </section>

        <Suspense fallback={null}>
          <AccountLinks />
        </Suspense>
      </main>
    </>
  );
}

/** Signed in: back to the app. Signed out: sign in or create an account. */
async function AccountLinks() {
  if (await getToken()) {
    return (
      <div className="mt-8">
        <Link href="/" className={`${ghostButtonClass} text-text`}>
          Back to Sukat
        </Link>
      </div>
    );
  }
  return (
    <div className="mt-8 flex flex-col gap-2.5">
      <Link href="/login" className={buttonClass("primary", "lg")}>
        Sign in
      </Link>
      <p className="mt-2 text-center text-sm text-muted">New to Sukat?</p>
      <Link href="/signup" className={`${ghostButtonClass} text-text`}>
        Create account
      </Link>
    </div>
  );
}
