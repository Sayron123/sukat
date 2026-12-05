import type { Metadata } from "next";
import Link from "next/link";

import { AuthPrompt, AuthShell } from "@/components/auth-form";
import { Icon, type IconName } from "@/components/icons";

export const metadata: Metadata = { title: "Create an account · Sukat" };

const CHOICES: {
  href: string;
  icon: IconName;
  tile: string;
  title: string;
  detail: string;
  noteIcon: IconName;
  note: string;
}[] = [
  {
    href: "/signup/manager",
    icon: "home",
    tile: "bg-accent-soft text-accent-text",
    title: "Manager",
    detail: "I run the store. I’ll set it up and invite my staff.",
    noteIcon: "clock",
    note: "Takes about 2 minutes",
  },
  {
    href: "/signup/member",
    icon: "users",
    tile: "bg-background text-text",
    title: "Staff",
    detail: "I work at a store. I’ll join with my manager’s invite.",
    noteIcon: "link",
    note: "You need an invite link",
  },
];

export default function SignupPage() {
  return (
    <AuthShell title="Create an account" subtitle="Which one are you?" emote="happy" back="/login" inlineSubmit>
      <div className="flex flex-col gap-3 stagger">
        {CHOICES.map((c) => (
          <Link
            key={c.href}
            href={c.href}
            className="flex items-center gap-3.5 rounded-[20px] border-[1.5px] border-border bg-surface p-4 text-text press hover:bg-border/40"
          >
            <span className={`grid h-12 w-12 shrink-0 place-items-center self-start rounded-[14px] ${c.tile}`}>
              <Icon name={c.icon} size={24} />
            </span>
            <span className="flex min-w-0 flex-1 flex-col gap-1">
              <b className="text-lg font-extrabold">{c.title}</b>
              <span className="text-sm leading-5 text-muted">{c.detail}</span>
              <span className="mt-1 flex items-center gap-1.5 text-[13px] font-bold">
                <Icon name={c.noteIcon} size={16} className="text-muted" />
                {c.note}
              </span>
            </span>
            <Icon name="chevron" size={22} className="text-muted" />
          </Link>
        ))}
      </div>
      <AuthPrompt prompt="Already have an account?" text="Sign in" href="/login" className="mt-auto pt-8" />
    </AuthShell>
  );
}
