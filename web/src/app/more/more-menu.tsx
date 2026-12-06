"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { Icon, type IconName } from "@/components/icons";
import { SignOutError, useLogout } from "@/components/logout-button";
import { PageHeader } from "@/components/page-header";
import { Avatar, Notice, textLinkClass } from "@/components/ui";
import { ApiError, api } from "@/lib/api-client";
import { promptInstall, useInstallMode, type InstallMode } from "@/lib/use-install";
import { canEditProducts, type Me, type Staff } from "@/lib/types";

import { ApiStatus } from "../api-status";

type Item = {
  href: string;
  icon: IconName;
  title: string;
  detail: string;
  /** Orange tile, for the AI and "add" rows. */
  accent?: boolean;
  writersOnly?: boolean;
  managersOnly?: boolean;
};

type Group = { title: string; items: Item[] };

const GROUPS: Group[] = [
  {
    title: "Store",
    items: [
      { href: "/transactions", icon: "history", title: "History", detail: "Sales and stock movements" },
      { href: "/more/ai-usage", icon: "sparkle", title: "AI usage", detail: "This month’s spending and limit", accent: true, managersOnly: true },
      { href: "/more/export", icon: "download", title: "Download store data", detail: "A copy you can open in Excel", managersOnly: true },
    ],
  },
  {
    title: "Products",
    items: [
      { href: "/stock/add", icon: "plus", title: "Add products", detail: "Type, take a photo, or upload a file", accent: true, writersOnly: true },
      { href: "/stock/archived", icon: "archive", title: "Archived products", detail: "Hidden items you can bring back" },
      { href: "/scans/recycle-bin", icon: "trash", title: "Recycle bin", detail: "Deleted photos stay here for 30 days", writersOnly: true },
    ],
  },
  {
    title: "People",
    items: [
      { href: "/staff", icon: "users", title: "Staff", detail: "People and permissions" },
      { href: "/attendance", icon: "calendar", title: "Attendance", detail: "Mark who came in each day", writersOnly: true },
    ],
  },
  {
    title: "App",
    items: [
      { href: "/more/settings", icon: "sliders", title: "Settings", detail: "Name, store, password" },
      { href: "/privacy", icon: "help", title: "Privacy and terms", detail: "What we store and why" },
    ],
  },
];

const rowClass =
  "flex min-h-15 items-center gap-3 px-3.5 py-2 text-left transition-colors duration-150 hover:bg-border/40 active:bg-border/60";

function Tile({ icon, tone = "plain" }: { icon: IconName; tone?: "plain" | "accent" | "red" }) {
  const colors = {
    plain: "bg-tile text-text",
    accent: "bg-accent-soft text-accent-text",
    red: "bg-red-soft text-red",
  }[tone];
  return (
    <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-[10px] ${colors}`}>
      <Icon name={icon} size={20} />
    </span>
  );
}

function VerifyEmailNotice({ email }: { email: string }) {
  const [status, setStatus] = useState<string | null>(null);

  async function resend() {
    try {
      await api("auth/resend-verification", { method: "POST" });
      setStatus(`Link sent to ${email}.`);
    } catch (e) {
      setStatus(e instanceof ApiError ? e.message : "Could not send the link.");
    }
  }

  return (
    <Notice title="Confirm your email" className="mt-4">
      Photo reading and the AI assistant unlock after you confirm.
      {status ? (
        <p className="mt-1">{status}</p>
      ) : (
        <button type="button" onClick={resend} className={`${textLinkClass} block`}>
          Resend the link
        </button>
      )}
    </Notice>
  );
}

/**
 * "Install app": opens the browser's prompt when there is one, else the steps on /install.
 * Not shown once installed, or before the browser is checked.
 */
function InstallRow({ mode }: { mode: InstallMode }) {
  const content = (
    <>
      <Tile icon="phone" tone="accent" />
      <span className="min-w-0 flex-1">
        <b className="block text-base">Install app</b>
        <small className="mt-0.5 block text-[13px] text-muted">Open Sukat from your home screen</small>
      </span>
      <Icon name="chevron" size={20} className="text-muted" />
    </>
  );
  return (
    <li>
      {mode === "prompt" ? (
        <button type="button" onClick={() => void promptInstall()} className={`${rowClass} w-full text-text`}>
          {content}
        </button>
      ) : (
        <Link href="/install" className={`${rowClass} text-text`}>
          {content}
        </Link>
      )}
    </li>
  );
}

/** More tab: who is signed in, links to the other screens, and Sign out. */
export function MoreMenu() {
  const [me, setMe] = useState<Me | null>(null);
  const [staffCount, setStaffCount] = useState<number | null>(null);
  const signOut = useLogout();
  const installMode = useInstallMode();
  const showInstall = installMode !== "installed" && installMode !== "unknown";
  useEffect(() => {
    api<Me>("auth/me").then(setMe, () => {});
    api<Staff[]>("staff").then((s) => setStaffCount(s.length), () => {});
  }, []);

  const groups = GROUPS.map((g) => ({
    ...g,
    items: g.items.filter(
      (i) => (!i.writersOnly || canEditProducts(me?.role)) && (!i.managersOnly || me?.role === "manager"),
    ),
  })).filter((g) => g.items.length > 0);

  function detailFor(i: Item) {
    if (i.href === "/staff" && staffCount !== null) return `${staffCount} ${staffCount === 1 ? "person" : "people"}`;
    return i.detail;
  }

  return (
    <>
      <PageHeader title="More" />
      {me && (
        <Link
          href="/more/settings"
          aria-label={`${me.full_name}, ${me.role}. Open settings`}
          className="flex items-center gap-3 rounded-[18px] border border-border bg-surface p-3.5 text-text press hover:bg-border/40 motion-safe:animate-rise"
        >
          <Avatar name={me.full_name} large accent />
          <span className="min-w-0 flex-1">
            <b className="block truncate text-[17px] font-extrabold">{me.full_name}</b>
            <span className="mt-0.5 flex min-w-0 items-center gap-1.5 text-[13px] text-muted">
              <span className="font-bold text-accent-text capitalize">{me.role}</span>
              {me.store_name && (
                <>
                  <span aria-hidden>·</span>
                  <span className="truncate">{me.store_name}</span>
                </>
              )}
            </span>
          </span>
          <Icon name="chevron" size={20} className="text-muted" />
        </Link>
      )}
      {me?.email_confirmation && <VerifyEmailNotice email={me.email ?? ""} />}
      {groups.map((g) => (
        <section key={g.title} className="mt-4.5">
          <h2 className="mb-2 px-1 text-xs font-bold tracking-[0.06em] text-muted uppercase">{g.title}</h2>
          <ul className="stagger overflow-hidden rounded-card border border-border bg-surface">
            {g.title === "App" && showInstall && <InstallRow mode={installMode} />}
            {g.items.map((i, n) => (
              <li key={i.href} className={n > 0 || (g.title === "App" && showInstall) ? "border-t border-border" : ""}>
                <Link href={i.href} className={`${rowClass} text-text`}>
                  <Tile icon={i.icon} tone={i.accent ? "accent" : "plain"} />
                  <span className="min-w-0 flex-1">
                    <b className="block text-base">{i.title}</b>
                    <small className="mt-0.5 block text-[13px] text-muted">{detailFor(i)}</small>
                  </span>
                  <Icon name="chevron" size={20} className="text-muted" />
                </Link>
              </li>
            ))}
            {g.title === "App" && (
              <li className="border-t border-border">
                <button
                  type="button"
                  onClick={() => void signOut.signOut()}
                  disabled={signOut.pending}
                  className={`${rowClass} w-full text-red disabled:opacity-60`}
                >
                  <Tile icon="logout" tone="red" />
                  <b className="flex-1 text-base">{signOut.pending ? "Signing out…" : "Sign out"}</b>
                </button>
                {signOut.failed && (
                  <div className="px-4 pb-3">
                    <SignOutError />
                  </div>
                )}
              </li>
            )}
          </ul>
        </section>
      ))}
      <div className="mt-6 text-sm text-muted">
        <ApiStatus />
      </div>
    </>
  );
}
