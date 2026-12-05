import { Suspense, type CSSProperties, type ReactNode } from "react";

import { BottomNav, type Tab } from "./app-nav";
import { RequireSession } from "./require-session";
import { Loading } from "./ui";

/**
 * Layout for signed-in pages: session check + centered phone-width column. Pass `tab` on
 * the main screens to show the tape-measure strip on top and the bottom tab bar. Bottom
 * padding leaves room for the bars.
 */
export function AppPage({ tab, fallback, children }: { tab?: Tab; fallback?: ReactNode; children: ReactNode }) {
  const style = { "--nav-h": tab ? "68px" : "0px", "--ruler-h": tab ? "10px" : "0px" } as CSSProperties;
  return (
    <div style={style} className="flex flex-1 flex-col">
      {tab && <div aria-hidden className="tape-ruler sticky top-0 z-20 h-2.5 w-full shrink-0" />}
      <main className="mx-auto w-full max-w-lg flex-1 px-5 pb-[calc(var(--nav-h)+104px)]">
        <Suspense fallback={fallback ?? <Loading />}>
          <RequireSession>{children}</RequireSession>
        </Suspense>
      </main>
      {tab && <BottomNav active={tab} />}
    </div>
  );
}
