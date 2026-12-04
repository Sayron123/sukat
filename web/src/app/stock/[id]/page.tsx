import type { Metadata } from "next";
import { Suspense } from "react";

import { AppPage } from "@/components/app-page";

import { ProductDetail } from "./product-detail";
import { ProductSkeleton } from "./product-skeleton";

export const metadata: Metadata = { title: "Product · Sukat" };

export default function ProductPage({ params }: PageProps<"/stock/[id]">) {
  return (
    <AppPage fallback={<ProductSkeleton />}>
      <Suspense fallback={<ProductSkeleton />}>
        <Loader params={params} />
      </Suspense>
    </AppPage>
  );
}

async function Loader({ params }: { params: PageProps<"/stock/[id]">["params"] }) {
  const { id } = await params;
  return <ProductDetail id={id} />;
}
