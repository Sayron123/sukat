import type { Metadata } from "next";

import { AppPage } from "@/components/app-page";
import { RequireWriter } from "@/components/require-writer";

import { AddOptions } from "./add-options";

export const metadata: Metadata = { title: "Add products · Sukat" };

export default function AddProductsPage() {
  return (
    <AppPage>
      <RequireWriter>
        <AddOptions />
      </RequireWriter>
    </AppPage>
  );
}
