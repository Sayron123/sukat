import type { Metadata } from "next";

import { AppPage } from "@/components/app-page";
import { RequireWriter } from "@/components/require-writer";

import { UploadFlow } from "./upload-flow";

export const metadata: Metadata = { title: "Upload a file · Sukat" };

export default function UploadPage() {
  return (
    <AppPage>
      <RequireWriter>
        <UploadFlow />
      </RequireWriter>
    </AppPage>
  );
}
