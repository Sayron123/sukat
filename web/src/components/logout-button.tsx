"use client";

import { useState } from "react";

import { hardNavigate } from "@/lib/hard-navigate";
import { clearSessionData } from "@/lib/session-data";

import { Icon } from "./icons";

export const SIGN_OUT_FAILED = "Couldn't sign out. Check your connection and try again.";

/**
 * Ends the session and goes to the sign-in screen.
 *
 * @returns false when the request never reached the server (offline, network error). The
 *   session cookie is then still set, so nothing is cleared and the person stays signed in.
 *   On success the page is replaced, so the promise effectively never resolves to true.
 */
export async function logout(): Promise<boolean> {
  try {
    await fetch("/api/auth/logout", { method: "POST" });
  } catch {
    return false;
  }
  clearSessionData(); // the next person on this phone starts with an empty chat
  hardNavigate("/login");
  return true;
}

/** Sign-out state for a button: `pending` while signing out, `failed` after a network error. */
export function useLogout() {
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  async function signOut() {
    if (pending) return;
    setFailed(false);
    setPending(true);
    if (!(await logout())) {
      setFailed(true);
      setPending(false);
    }
    // On success stay "pending": the page is navigating away.
  }

  return { signOut, pending, failed };
}

/** Error line shown under a sign-out button after a failed attempt. */
export function SignOutError() {
  return (
    <p role="alert" className="mt-2 text-sm text-red">
      {SIGN_OUT_FAILED}
    </p>
  );
}

export function LogoutButton() {
  const { signOut, pending, failed } = useLogout();
  return (
    <div>
      <button
        type="button"
        onClick={() => void signOut()}
        disabled={pending}
        className="flex h-12 w-full items-center justify-center gap-2 rounded-button border border-line bg-surface px-4 text-[15px] font-semibold text-red hover:bg-red-soft disabled:opacity-60"
      >
        <Icon name="logout" size={20} />
        {pending ? "Signing out…" : "Sign out"}
      </button>
      {failed && <SignOutError />}
    </div>
  );
}
