import { PageHeader } from "@/components/page-header";
import { Bar, Card, Skeleton } from "@/components/ui";

const NAMES = ["w-2/5", "w-3/5", "w-1/2", "w-2/3", "w-2/5"];
const CHIPS = ["w-14", "w-20", "w-24", "w-20"];

function Rows() {
  return (
    <ul className="flex flex-col gap-3">
      {NAMES.map((width, i) => (
        <li key={i}>
          <Card className="flex min-h-[88px] items-center gap-2">
            <div className="min-w-0 flex-1">
              <Bar className={`h-4 ${width}`} />
              <Bar className="mt-2.5 h-3 w-1/3" />
            </div>
            <div className="flex shrink-0 flex-col items-end">
              <Bar className="h-6 w-10" />
              <Bar className="mt-2 h-3 w-12" />
            </div>
          </Card>
        </li>
      ))}
    </ul>
  );
}

export function StockRowsSkeleton() {
  return (
    <Skeleton>
      <Rows />
    </Skeleton>
  );
}

export function StockSkeleton() {
  return (
    <>
      <PageHeader eyebrow=" " title="Stock" />
      <Skeleton>
        <Bar className="h-12 rounded-button" />
        <div className="mt-4 mb-3 flex gap-2">
          {CHIPS.map((width, i) => (
            <Bar key={i} className={`h-10 rounded-button ${width}`} />
          ))}
        </div>
        <Bar className="mb-[22px] h-9 w-28 rounded-button" />
        <Rows />
      </Skeleton>
    </>
  );
}
