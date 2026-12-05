import type { Metadata } from "next";

import { AuthShell } from "@/components/auth-form";
import { Icon } from "@/components/icons";

import { JoinForm } from "./join-form";

export const metadata: Metadata = { title: "Join your store · Sukat" };

export default function MemberSignupPage() {
  return (
    <AuthShell title="Join your store" subtitle="Paste the invite link your manager sent you." emote="happy" back="/signup">
      <JoinForm>
        <details open className="rounded-[14px] border border-border bg-surface px-3.5">
          <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2.5 text-[15px] font-bold text-text [&::-webkit-details-marker]:hidden">
            <Icon name="info" size={20} className="text-muted" />
            No invite link yet?
          </summary>
          <ol className="mb-3.5 list-decimal pl-[50px] text-sm leading-[22px] text-muted">
            <li>
              Ask your manager to open <b className="text-text">More → Staff</b>.
            </li>
            <li>
              They tap <b className="text-text">Invite</b> and send you the link.
            </li>
            <li>Open the link on this phone.</li>
          </ol>
        </details>
      </JoinForm>
    </AuthShell>
  );
}
