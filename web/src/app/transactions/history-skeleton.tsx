import { PageHeader } from "@/components/page-header";
import { Bar, Skeleton } from "@/components/ui";

const TITLES = ["w-1/3", "w-2/5", "w-1/4", "w-1/3", "w-2/5"];
const CHIPS = ["w-12", "w-14", "w-20", "w-24"];

function Rows() {
  return (
    <>
      <Bar className="mt-2 mb-2 h-3 w-20" />
      <ul className="border-t border-border">
        {TITLES.map((width, i) => (
          <li key={i} className="flex min-h-[82px] items-center gap-2 border-b border-border py-[11px]">
            <div className="min-w-0 flex-1">
              <Bar className={`h-4 ${width}`} />
              <Bar className="mt-2.5 h-3 w-16" />
            </div>
            <div className="flex shrink-0 flex-col items-end">
              <Bar className="h-4 w-16" />
              <Bar className="mt-2.5 h-3 w-14" />
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}

export function HistoryRowsSkeleton() {
  return (
    <Skeleton>
      <Rows />
    </Skeleton>
  );
}

export function HistorySkeleton() {
  return (
    <>
      <PageHeader eyebrow="Stock movements" title="History" back="/more" />
      <Skeleton>
        <Bar className="mb-3 h-12 rounded-button" />
        <div className="mb-[22px] flex gap-2">
          {CHIPS.map((width, i) => (
            <Bar key={i} className={`h-10 rounded-button ${width}`} />
          ))}
        </div>
        <Rows />
      </Skeleton>
    </>
  );
}
