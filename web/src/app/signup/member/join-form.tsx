"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent, type ReactNode } from "react";

import { useHydrated } from "@/components/auth-form";
import { Button, Field } from "@/components/ui";

function tokenFrom(input: string): string {
  const text = input.trim();
  return text.match(/token=([\w-]+)/)?.[1] ?? text;
}

/** Can this browser read the clipboard on a tap? (Needs a secure context.) */
function canPaste(): boolean {
  return typeof navigator !== "undefined" && typeof navigator.clipboard?.readText === "function";
}

/**
 * Invite link box for staff. Sends them to /invite with the token from the link
 * (or the bare token, if that is what they pasted).
 */
export function JoinForm({ children }: { children?: ReactNode }) {
  const router = useRouter();
  const ready = useHydrated();
  const input = useRef<HTMLInputElement>(null);
  const [link, setLink] = useState("");

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const token = tokenFrom(link);
    if (!token) return;
    router.push(`/invite?token=${encodeURIComponent(token)}`);
  }

  async function paste() {
    try {
      setLink((await navigator.clipboard.readText()).trim());
    } catch {
      // Permission denied or nothing to read: let them paste by hand.
      input.current?.focus();
    }
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <Field
        ref={input}
        id="link"
        name="link"
        label="Invite link"
        autoComplete="off"
        inputMode="url"
        placeholder="https://…"
        hint="The link sets your store and your role."
        required
        value={link}
        onChange={(e) => setLink(e.target.value)}
        action={
          ready &&
          canPaste() && (
            <button
              type="button"
              onClick={() => void paste()}
              className="mr-2 h-9 shrink-0 rounded-[10px] bg-border/60 px-3 text-sm font-bold text-text press-sm hover:bg-border"
            >
              Paste
            </button>
          )
        }
      />
      {children}
      <div className="fixed inset-x-0 bottom-0 border-t border-border bg-background">
        <div className="mx-auto max-w-lg px-5 pt-3 pb-6">
          <Button type="submit" size="lg" disabled={!tokenFrom(link)} className="rounded-2xl">
            Continue
          </Button>
        </div>
      </div>
    </form>
  );
}
