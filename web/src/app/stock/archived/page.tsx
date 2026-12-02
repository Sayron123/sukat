import type { Metadata } from "next";

import { AppPage } from "@/components/app-page";

import { ArchivedList } from "./archived-list";

export const metadata: Metadata = { title: "Archived products · Sukat" };

export default function ArchivedPage() {
  return (
    <AppPage>
      <ArchivedList />
    </AppPage>
  );
}
