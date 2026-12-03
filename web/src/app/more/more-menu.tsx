"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { Icon, type IconName } from "@/components/icons";
import { LogoutButton } from "@/components/logout-button";
import { PageHeader, headerIconClass } from "@/components/page-header";
import { Avatar, Notice, textLinkClass } from "@/components/ui";
import { ApiError, api } from "@/lib/api-client";
import { canEditProducts, type Me, type Staff } from "@/lib/types";

import { ApiStatus } from "../api-status";

type Item = {
  href: string;
  icon: IconName;
  title: string;
  detail: string;
  writersOnly?: boolean;
  managersOnly?: boolean;
};

type Group = { title?: string; items: Item[] };

const GROUPS: Group[] = [
  {
    title: "Store",
    items: [
      { href: "/transactions", icon: "history", title: "History", detail: "Sales and stock movements" },
      { href: "/scans/recycle-bin", icon: "trash", title: "Recycle bin", detail: "Deleted photos stay here for 30 days", writersOnly: true },
      { href: "/more/export", icon: "download", title: "Download store data", detail: "Save a copy you can open in Excel", managersOnly: true },
      { href: "/more/ai-usage", icon: "sukat", title: "AI usage", detail: "This month's spending and limit", managersOnly: true },
    ],
  },
  {
    title: "Products",
    items: [
      { href: "/stock/new", icon: "plus", title: "Add product", detail: "Add one new item to your stock", writersOnly: true },
      { href: "/stock/import", icon: "box", title: "Import starter items", detail: "Pick from a ready-made list", writersOnly: true },
      { href: "/stock/archived", icon: "archive", title: "Archived products", detail: "Hidden items you can bring back" },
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
    items: [{ href: "/privacy", icon: "check", title: "Privacy and terms", detail: "What we store and why" }],
  },
];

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
    <Notice title="Confirm your email" className="mt-6">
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

/** More tab: who is signed in, links to the other screens, and Sign out. */
export function MoreMenu() {
  const [me, setMe] = useState<Me | null>(null);
  const [staffCount, setStaffCount] = useState<number | null>(null);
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
      <PageHeader eyebrow={me?.store_name ?? " "} title="More" />
      {me && (
        <div className="flex items-center gap-3 rounded-card border border-border bg-surface px-4 py-3">
          <Avatar name={me.full_name} large accent />
          <div className="min-w-0 flex-1">
            <b className="block truncate text-base text-text">{me.full_name}</b>
            <span className="mt-0.5 block truncate text-[13px] text-muted capitalize">{me.role}</span>
          </div>
          <Link href="/more/settings" aria-label="Settings" title="Settings" className={`${headerIconClass} -mr-2`}>
            <Icon name="settings" />
          </Link>
        </div>
      )}
      {me?.email_confirmation && <VerifyEmailNotice email={me.email ?? ""} />}
      {groups.map((g) => (
        <section key={g.title ?? g.items[0].href} className="mt-4">
          {g.title && (
            <h2 className="mb-2 px-1 text-xs font-bold tracking-[0.06em] text-muted uppercase">{g.title}</h2>
          )}
          <ul className="stagger overflow-hidden rounded-card border border-border bg-surface">
            {g.items.map((i, n) => (
              <li key={i.href} className={n > 0 ? "border-t border-border" : ""}>
                <Link href={i.href} className="flex min-h-15 items-center gap-3.5 px-4 py-2.5 text-text transition-colors duration-150 hover:bg-border/40 active:bg-border/60">
                  <Icon name={i.icon} size={22} />
                  <span className="min-w-0 flex-1">
                    <b className="block text-base">{i.title}</b>
                    <small className="mt-0.5 block text-[13px] text-muted">{detailFor(i)}</small>
                  </span>
                  <Icon name="chevron" size={20} className="text-muted" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <div className="mt-6">
        <LogoutButton />
      </div>
      <div className="mt-6 text-sm text-muted">
        <ApiStatus />
      </div>
    </>
  );
}
