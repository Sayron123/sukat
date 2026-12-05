"use client";

import Link from "next/link";
import { Fragment, useState, useSyncExternalStore, type FormEvent, type ReactNode } from "react";

import { hardNavigate } from "@/lib/hard-navigate";
import { WEAK_PASSWORD, offerToSavePassword, passwordIsStrong } from "@/lib/password";
import { clearSessionData } from "@/lib/session-data";

import { Icon } from "./icons";
import { Mascot, type Emote } from "./mascot";
import { NewPasswordFields } from "./new-password-fields";
import { PasswordField } from "./password-field";
import { GoogleMark } from "./google-mark";
import { SukatMascot, type Motion } from "./sukat-mascot";
import { Button, Field, Notice, textLinkClass } from "./ui";

const noopSubscribe = () => () => {};

type FieldDef = {
  name: string;
  label: string;
  type?: string;
  autoComplete?: string;
  minLength?: number;
  maxLength?: number;
  optional?: boolean;
  locked?: string;
  defaultValue?: string;
  placeholder?: string;
  hint?: string;
  section?: string;
  /** A small link at the right end of the label row ("Forgot password?"). */
  labelLink?: { text: string; href: string };
};

/**
 * Header style for an auth screen (Auth v2 design):
 * - "brand": big mascot over the word "Sukat" (sign in).
 * - "center": mascot over the screen's title (most screens).
 * - "row": small mascot beside the title, for long forms (create store).
 */
export type AuthLayout = "brand" | "center" | "row";

/** Emotes that have an animated version. The others stay as the still picture. */
const MOTION: Partial<Record<Emote, Motion>> = {
  normal: "wave",
  happy: "happy",
  confused: "confused",
  success: "success",
  thinking: "thinking",
};

const MASCOT_SIZE: Record<AuthLayout, number> = { brand: 140, center: 120, row: 76 };

/** Bold accent link used in the auth footers ("Sign in", "Create account"). */
// Always underlined: color alone must not be the only thing marking a link (WCAG 1.4.1).
export const authLinkClass = "inline-flex min-h-11 items-center font-bold text-accent-text underline underline-offset-2";

/** "Already have an account? Sign in" line at the end of an auth screen. */
export function AuthPrompt({ prompt, text, href, className = "" }: { prompt: string; text: string; href: string; className?: string }) {
  return (
    <p className={`text-center text-[15px] text-muted ${className}`}>
      {prompt}{" "}
      <Link href={href} className={authLinkClass}>
        {text}
      </Link>
    </p>
  );
}

function SectionTitle({ number, title, first }: { number: number; title: string; first: boolean }) {
  return (
    <h2 className={`flex items-center gap-2.5 text-lg font-extrabold text-text ${first ? "" : "mt-2"}`}>
      <span
        aria-hidden
        className="grid h-[26px] w-[26px] shrink-0 place-items-center rounded-full bg-text text-[13px] font-extrabold text-inverse"
      >
        {number}
      </span>
      {title}
    </h2>
  );
}

export function useHydrated() {
  return useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
}

const backClass =
  "-ml-2.5 flex h-11 w-fit items-center gap-1 rounded-button px-2.5 text-[15px] font-bold text-text hover:bg-surface";

/** The mascot for a header: animated when the emote has a motion, else the still picture. */
function HeaderMascot({ emote, size }: { emote: Emote; size: number }) {
  const motion = MOTION[emote];
  return motion ? (
    <SukatMascot motion={motion} size={size} glow alt="" />
  ) : (
    <Mascot emote={emote} size={size} glow alt="" />
  );
}

/**
 * Shared frame for every sign-in / sign-up screen: ruler strip, optional Back,
 * mascot header, then the screen's content.
 */
export function AuthShell({
  title,
  subtitle,
  back,
  layout = "center",
  emote = "normal",
  inlineSubmit = false,
  children,
}: {
  title: string;
  subtitle: ReactNode;
  back?: string | (() => void);
  layout?: AuthLayout;
  emote?: Emote;
  inlineSubmit?: boolean;
  children: ReactNode;
}) {
  const size = MASCOT_SIZE[layout];
  return (
    <>
      <div aria-hidden className="ruler-ticks h-2.5 w-full shrink-0" />
      <main
        className={`mx-auto flex w-full max-w-lg flex-1 flex-col px-5 ${inlineSubmit ? "pb-8" : "pb-36"} ${
          back ? "pt-1" : "pt-6"
        }`}
      >
        {typeof back === "string" && (
          <Link href={back} className={backClass}>
            <Icon name="arrow" size={20} />
            Back
          </Link>
        )}
        {typeof back === "function" && (
          <button type="button" onClick={back} className={backClass}>
            <Icon name="arrow" size={20} />
            Back
          </button>
        )}
        {layout === "row" ? (
          <div className="mt-1 mb-6 flex items-center gap-3.5 motion-safe:animate-rise">
            <HeaderMascot emote={emote} size={size} />
            <div className="min-w-0">
              <h1 className="text-[26px] leading-tight font-extrabold tracking-tight text-text">{title}</h1>
              <p className="mt-1 text-[15px] leading-[21px] text-muted">{subtitle}</p>
            </div>
          </div>
        ) : (
          <div className="mb-6 flex flex-col items-center text-center motion-safe:animate-rise">
            <HeaderMascot emote={emote} size={size} />
            <h1
              className={`mt-3 leading-tight font-extrabold tracking-tight text-text ${
                layout === "brand" ? "font-brand text-[36px]" : "text-[26px]"
              }`}
            >
              {layout === "brand" ? "Sukat" : title}
            </h1>
            <p className="mt-1.5 max-w-[310px] text-[15px] leading-[22px] text-muted">{subtitle}</p>
          </div>
        )}
        {children}
      </main>
    </>
  );
}

export function AuthForm({
  title,
  subtitle,
  endpoint,
  fields,
  submitLabel,
  footer,
  back,
  altLink,
  extra,
  done,
  agreement = false,
  layout = "center",
  emote = "normal",
  signedOutText,
  createAccount,
  google,
  alert,
}: {
  title: string;
  subtitle: string;
  endpoint: string;
  fields: FieldDef[];
  submitLabel: string;
  /** Link after the form. With `prompt` it is drawn as "Prompt? Link" centered. */
  footer?: { text: string; href: string; prompt?: string };
  back?: string;
  altLink?: { text: string; href: string };
  extra?: Record<string, string>;
  done?: string;
  agreement?: boolean;
  layout?: AuthLayout;
  emote?: Emote;
  signedOutText?: string;
  createAccount?: { prompt: string; text: string; href: string };
  google?: { mode: "login" | "signup" | "invite"; token?: string };
  alert?: string;
}) {
  const sections = [...new Set(fields.flatMap((f) => (f.section ? [f.section] : [])))];
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [finished, setFinished] = useState(false);
  // Keep submit disabled until JavaScript has loaded, so the browser never falls back to a
  // plain form submit. (method="post" below also keeps fields out of the URL either way.)
  // false during server render and before hydration, true once the page is interactive.
  const ready = useHydrated();
  const signedOut =
    useSyncExternalStore(
      noopSubscribe,
      () => new URLSearchParams(window.location.search).has("expired"),
      () => false,
    ) && signedOutText !== undefined;

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const body: Record<string, unknown> = {
      ...Object.fromEntries(new FormData(e.currentTarget)),
      ...extra,
    };
    if (agreement) body.accept_terms = body.accept_terms === "on";
    const newPassword = fields.find((f) => f.type === "new-password")?.name;
    if (newPassword) {
      if (!passwordIsStrong(String(body[newPassword]))) {
        setError(WEAK_PASSWORD);
        return;
      }
      if (body[newPassword] !== body.confirm_password) {
        setError("The passwords do not match");
        return;
      }
      delete body.confirm_password;
    }
    setPending(true);
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        setError(data?.error ?? "Something went wrong");
        return;
      }
      if (done) {
        setFinished(true);
        return;
      }
      const account = body.username ?? body.email;
      if (newPassword && typeof account === "string") {
        await offerToSavePassword(account, String(body[newPassword]));
      }
      // Also covers a previous person who never signed out (e.g. their session expired).
      clearSessionData();
      hardNavigate("/");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setPending(false);
    }
  }

  const orLine = (
    <div className="-my-1 flex items-center gap-3 text-[13px] text-muted">
      <span aria-hidden className="h-px flex-1 bg-border" />
      or
      <span aria-hidden className="h-px flex-1 bg-border" />
    </div>
  );
  // Submits the hidden #google-start form below. Only its look changed in Auth v2.
  const googleButton = google && (
    <button
      type="submit"
      form="google-start"
      disabled={!ready || pending}
      className="flex h-[52px] items-center justify-center gap-2.5 rounded-2xl border-[1.5px] border-border bg-surface px-4 text-base font-bold text-text press hover:bg-border/40 disabled:opacity-45"
    >
      <GoogleMark />
      Continue with Google
    </button>
  );
  const footerLink =
    footer &&
    footer.href !== back &&
    (footer.prompt ? (
      <AuthPrompt prompt={footer.prompt} text={footer.text} href={footer.href} />
    ) : (
      <Link href={footer.href} className={`${textLinkClass} self-start`}>
        {footer.text}
      </Link>
    ));

  return (
    <AuthShell
      title={title}
      subtitle={signedOut && signedOutText ? signedOutText : subtitle}
      back={back}
      layout={layout}
      emote={finished ? "success" : signedOut ? "sleeping" : emote}
      inlineSubmit={createAccount !== undefined}
    >
      {finished ? (
        <>
          <Notice title="Done">{done}</Notice>
          {footer && (
            <Link href={footer.href} className={`${textLinkClass} mt-3`}>
              {footer.text}
            </Link>
          )}
        </>
      ) : (
        <form
          method="post"
          onSubmit={onSubmit}
          onChange={() => setError(null)}
          className={`flex flex-col gap-[22px] ${createAccount ? "flex-1" : ""}`}
        >
          {alert && (
            <p role="alert" className="rounded-button border border-red-edge bg-red-soft p-3 text-sm text-red">
              {alert}
            </p>
          )}
          {googleButton && !createAccount && (
            <>
              {googleButton}
              {orLine}
            </>
          )}
          {fields.map((f, i) => {
            const startsSection = f.section !== undefined && f.section !== fields[i - 1]?.section;
            let input: ReactNode;
            if (f.type === "new-password") {
              input = <NewPasswordFields name={f.name} label={f.label} onSuggest={() => setError(null)} />;
            } else {
              const locked = f.locked
                ? { defaultValue: f.locked, readOnly: true, hint: f.hint ?? "This comes from your invite." }
                : {};
              const shared = {
                id: f.name,
                name: f.name,
                label: f.label,
                autoComplete: f.autoComplete,
                minLength: f.minLength,
                maxLength: f.maxLength,
                required: !f.optional,
                placeholder: f.placeholder,
                defaultValue: f.defaultValue,
                hint: f.hint,
                labelAction: f.labelLink && (
                  <Link href={f.labelLink.href} className="inline-flex min-h-8 items-center text-sm font-bold text-accent-text underline underline-offset-2">
                    {f.labelLink.text}
                  </Link>
                ),
                ...locked,
              };
              input =
                f.type === "password" ? <PasswordField {...shared} /> : <Field type={f.type ?? "text"} {...shared} />;
            }
            return (
              <Fragment key={f.name}>
                {startsSection && f.section && (
                  <SectionTitle number={sections.indexOf(f.section) + 1} title={f.section} first={i === 0} />
                )}
                {input}
              </Fragment>
            );
          })}
          {altLink && (
            <Link
              href={altLink.href}
              className={
                createAccount
                  ? "-mt-4 inline-flex min-h-11 items-center self-start text-[13px] font-semibold text-accent-text underline"
                  : `${textLinkClass} -mt-4 self-start`
              }
            >
              {altLink.text}
            </Link>
          )}
          {agreement && (
            <label htmlFor="accept_terms" className="flex cursor-pointer items-start gap-3 text-[15px] leading-6 text-text">
              {/* Real checkbox (keeps required, keyboard and form value), drawn as the design's
                  rounded box; the check mark shows through when it is ticked. */}
              <span className="relative grid h-6 w-6 shrink-0 place-items-center">
                <input
                  id="accept_terms"
                  name="accept_terms"
                  type="checkbox"
                  required
                  className="peer h-6 w-6 cursor-pointer appearance-none rounded-[7px] border-2 border-muted bg-surface transition-colors duration-150 checked:border-accent checked:bg-accent"
                />
                <Icon
                  name="check"
                  size={16}
                  className="pointer-events-none absolute text-white opacity-0 peer-checked:opacity-100 peer-checked:motion-safe:animate-pop-in"
                />
              </span>
              <span>
                I agree to the{" "}
                <Link href="/terms" target="_blank" className="font-bold text-accent-text underline">
                  Terms
                </Link>{" "}
                and{" "}
                <Link href="/privacy" target="_blank" className="font-bold text-accent-text underline">
                  Privacy Policy
                </Link>
                .
              </span>
            </label>
          )}
          {error && (
            <p role="alert" className="text-sm text-red">
              {error}
            </p>
          )}
          {!createAccount && (
            <>
              <div className="fixed inset-x-0 bottom-0 border-t border-border bg-background">
                <div className="mx-auto max-w-lg px-5 pt-3 pb-6">
                  <Button type="submit" size="lg" disabled={!ready || pending} className="rounded-2xl">
                    {pending ? "Please wait…" : submitLabel}
                  </Button>
                </div>
              </div>
            </>
          )}
          {footerLink}
          {createAccount && (
            <>
              <Button type="submit" size="lg" disabled={!ready || pending} className="-mt-1 rounded-2xl">
                {pending ? "Please wait…" : submitLabel}
              </Button>
              {googleButton && (
                <>
                  {orLine}
                  {googleButton}
                </>
              )}
              <AuthPrompt
                prompt={createAccount.prompt}
                text={createAccount.text}
                href={createAccount.href}
                className="mt-auto pt-4"
              />
            </>
          )}
        </form>
      )}
      {google && (
        <form id="google-start" method="post" action="/api/auth/google/start" hidden>
          <input type="hidden" name="mode" value={google.mode} />
          {google.token && <input type="hidden" name="token" value={google.token} />}
        </form>
      )}
    </AuthShell>
  );
}
