import type { Metadata } from "next";

import { AppPage } from "@/components/app-page";

import { StockList } from "./stock-list";
import { StockSkeleton } from "./stock-skeleton";

export const metadata: Metadata = { title: "Stock · Sukat" };

export default function StockPage() {
  return (
    <AppPage tab="stock" fallback={<StockSkeleton />}>
      <StockList />
    </AppPage>
  );
}
