import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";

import { Icon, type IconName } from "@/components/icons";
import { SukatLogo } from "@/components/sukat-logo";
import { getToken } from "@/lib/server/backend";

import { HeroActions, InstallSteps } from "./install-actions";

export const metadata: Metadata = {
  title: "Install Sukat",
  description: "Snap a receipt or a supplier list. Sukat reads it and updates your stock. Free, no app store needed.",
};

const STEPS: { icon: IconName; title: string; text: string }[] = [
  { icon: "camera", title: "Take a photo", text: "Snap a delivery receipt or your supplier’s list. Blurry is fine, Sukat will ask." },
  { icon: "scan-text", title: "Sukat reads it", text: "Items, quantities and prices are picked out for you to check in one tap." },
  { icon: "check", title: "Your stock is updated", text: "Counts change right away, so you see what’s low before a customer asks." },
];

const FAQ: { q: string; a: string }[] = [
  { q: "Do I need the Play Store or App Store?", a: "No. Sukat installs from this page and updates itself." },
  { q: "Can my staff use it?", a: "Yes. Invite them from More, then Staff. Each person gets their own sign-in and role." },
  { q: "Can I use it on a computer?", a: "Yes. Open this site in any browser and sign in, or install it from the top of this page." },
];

const outlineLink =
  "grid h-10 place-items-center rounded-xl border-[1.5px] whitespace-nowrap border-[#1C1917] px-3.5 text-sm font-bold text-[#1C1917] hover:bg-white lg:h-[42px] lg:px-[18px] lg:text-[15px]";

/**
 * Public landing page (no sign-in): what Sukat does, then how to install it on the
 * visitor's own device. Fixed paper-and-ink palette, whatever the app theme.
 */
export default function InstallPage() {
  return (
    <div className="install-page flex min-h-dvh flex-col font-sans">
      <header className="mx-auto flex w-full max-w-[1440px] flex-wrap items-center justify-between gap-x-4 gap-y-2 px-5 py-3.5 lg:px-[72px] lg:py-[22px]">
        <Link href="/install" aria-label="Sukat" className="rounded-lg">
          <SukatLogo height={32} />
        </Link>
        <nav aria-label="Main" className="flex items-center gap-2 text-[15px] font-semibold">
          <a href="#how" className="hidden px-3.5 py-2.5 hover:text-[#C2410C] lg:block">
            How it works
          </a>
          <a href="#install" className="hidden px-3.5 py-2.5 hover:text-[#C2410C] lg:block">
            Install
          </a>
          <Suspense fallback={<span className="h-10 w-[78px]" />}>
            <AccountLink />
          </Suspense>
        </nav>
      </header>

      <main className="flex-1">
        <section className="mx-auto grid max-w-[1440px] items-center gap-4 px-5 pt-[18px] lg:grid-cols-[1fr_440px] lg:gap-10 xl:grid-cols-[1fr_520px] lg:px-[72px] lg:pt-7">
          <div className="flex flex-col gap-4 motion-safe:animate-rise lg:gap-[26px] lg:pb-[72px]">
            <h1 className="max-w-[680px] font-brand text-[44px] leading-none font-extrabold tracking-[-0.02em] lg:text-[clamp(56px,5.85vw,84px)] lg:leading-[0.98] lg:tracking-[-0.025em]">
              Your stock, counted for you.
            </h1>
            <p className="max-w-[540px] text-[17px] leading-[26px] text-[#57534E] lg:text-xl lg:leading-[31px]">
              Snap a receipt or a supplier list. Sukat reads it and updates your stock
              <span className="hidden lg:inline">, so you always know what’s on the shelf</span>.
            </p>
            <div className="mt-1.5 lg:mt-0">
              <HeroActions />
            </div>
          </div>
          <Showcase />
        </section>

        <HowItWorks />

        <InstallSteps />

        <section aria-label="Questions" className="mx-auto grid max-w-[1440px] px-5 pb-6 lg:grid-cols-3 lg:gap-8 lg:px-[72px] lg:pb-16">
          {FAQ.map((f) => (
            <div key={f.q} className="flex flex-col gap-1.5 border-t-2 border-[#1C1917] py-4 lg:pt-[18px]">
              <h3 className="text-base font-extrabold lg:text-[17px]">{f.q}</h3>
              <p className="text-[15px] leading-[23px] text-[#57534E]">{f.a}</p>
            </div>
          ))}
        </section>
      </main>

      <footer className="install-footer bg-[#1C1917] text-[13px] text-[#A8A29E] lg:text-sm">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-3 px-5 pt-6 pb-8 lg:flex-row lg:items-center lg:justify-between lg:px-[72px]">
          <span className="inline-flex items-center gap-2">
            <Image src="/mascot/sukat-icon.svg" alt="" width={35} height={32} />
            <span className="font-brand text-2xl font-extrabold tracking-tight text-[#F5F5F4]">Sukat</span>
          </span>
          <span>Made for hardware and construction supply stores in the Philippines</span>
          <span className="flex gap-4">
            <Link href="/signup" className="underline underline-offset-2 hover:text-white">
              Create account
            </Link>
            <Link href="/privacy" className="underline underline-offset-2 hover:text-white">
              Privacy
            </Link>
            <Link href="/terms" className="underline underline-offset-2 hover:text-white">
              Terms
            </Link>
          </span>
        </div>
      </footer>
    </div>
  );
}

/** Signed in: back to the app. Signed out: Sign in. */
async function AccountLink() {
  if (await getToken()) {
    return (
      <Link href="/" className={outlineLink}>
        Open Sukat
      </Link>
    );
  }
  return (
    <Link href="/login" className={outlineLink}>
      Sign in
    </Link>
  );
}

/** The real Home screen in a dark phone frame on a soft orange arch, with the waving mascot. */
function Showcase() {
  return (
    <div className="relative mt-[18px] flex h-[380px] items-end justify-center overflow-hidden lg:mt-0 lg:h-[640px] lg:overflow-visible">
      <div aria-hidden className="absolute inset-x-6 top-10 bottom-0 rounded-t-[160px] bg-[#FFEDD5] lg:inset-x-[60px] lg:top-[70px] lg:rounded-t-[260px]" />
      <div className="relative ml-10 w-[271px] max-w-[calc(100%-2.5rem)] lg:ml-0 lg:w-[307px] lg:max-w-none">
        <div className="rounded-t-[39px] bg-[#1C1917] px-[7px] pt-[7px] shadow-[0_24px_60px_rgba(28,25,23,0.18)] lg:rounded-t-[45px] lg:px-[9px] lg:pt-[9px]">
          <div className="h-[343px] w-full overflow-hidden rounded-t-[32px] lg:h-[562px] lg:rounded-t-[36px]">
            <Image
              src="/install/sukat-home.jpg"
              alt="The Sukat Home screen: today’s sales, what needs you, and recent stock deliveries."
              width={780}
              height={1688}
              sizes="(min-width: 1024px) 289px, 257px"
              priority
              className="h-auto w-full"
            />
          </div>
        </div>
      </div>
      <Image
        src="/mascot/sukat-wave-light.svg"
        alt=""
        width={150}
        height={142}
        className="absolute bottom-0 left-2 lg:bottom-1.5 lg:-left-2.5"
      />
    </div>
  );
}

/** A tape-measure blade pulled out of the mascot, with the three steps on it. */
function HowItWorks() {
  return (
    <section id="how" aria-labelledby="how-title" className="scroll-mt-4 border-y-[1.5px] border-[#D6D3D1] bg-white">
      <div className="mx-auto max-w-[1440px] px-5 pt-8 pb-2 lg:px-0 lg:pt-14 lg:pb-16">
        <h2 id="how-title" className="mb-5 font-brand text-[30px] font-extrabold lg:mb-8 lg:px-[72px] lg:text-[40px] lg:tracking-[-0.01em]">
          How it works
        </h2>

        {/* Phone: the blade runs down, the steps sit beside it. Very narrow (200% zoom):
            the blade steps aside so the words keep their room. */}
        <div className="flex gap-4 lg:hidden">
          <div aria-hidden className="flex w-16 shrink-0 flex-col items-center max-[320px]:hidden">
            <Image src="/mascot/sukat-icon.svg" alt="" width={64} height={59} className="relative z-10 -mb-1.5" />
            <div className="blade-y blade-pull-y w-[34px] flex-1 rounded-b-[10px] border-2 border-t-0 border-[#1C1917]" />
          </div>
          <ol className="min-w-0 pt-[70px] max-[320px]:pt-0">
            {STEPS.map((s, i) => (
              <li key={s.title} className="flex flex-col gap-1.5 pb-[30px]">
                <div className="flex items-center gap-2.5">
                  <span aria-hidden className="w-[18px] font-brand text-[22px] font-extrabold text-[#C2410C]">
                    {i + 1}
                  </span>
                  <h3 className="font-brand text-[21px] font-extrabold">
                    <span className="sr-only">Step {i + 1}: </span>
                    {s.title}
                  </h3>
                </div>
                <p className="ml-7 text-[15px] leading-[23px] text-[#57534E]">{s.text}</p>
              </li>
            ))}
          </ol>
        </div>

        {/* Computer: the blade runs across, numbered over the three steps below it. */}
        <div className="hidden lg:block">
          <div className="flex items-center pl-[62px]">
            <Image src="/mascot/sukat-icon.svg" alt="" width={120} height={111} className="relative z-10 -mr-3.5 shrink-0" />
            <div
              aria-hidden
              className="blade-x blade-pull-x grid h-[72px] flex-1 grid-cols-3 items-center rounded-r-[10px] border-2 border-l-0 border-[#1C1917] pr-[72px] pl-[54px] font-brand text-[30px] font-extrabold"
            >
              <span className="pt-4">1</span>
              <span className="pt-4">2</span>
              <span className="pt-4">3</span>
            </div>
          </div>
          <ol className="grid grid-cols-3 pt-7 pr-[72px] pl-[222px]">
            {STEPS.map((s, i) => (
              <li key={s.title} className="flex flex-col gap-2.5 pr-10">
                <div className="flex items-center gap-3">
                  <span aria-hidden className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#1C1917] text-white">
                    <Icon name={s.icon} size={22} />
                  </span>
                  <h3 className="font-brand text-[26px] leading-tight font-extrabold">
                    <span className="sr-only">Step {i + 1}: </span>
                    {s.title}
                  </h3>
                </div>
                <p className="max-w-[340px] text-base leading-[25px] text-[#57534E]">{s.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
