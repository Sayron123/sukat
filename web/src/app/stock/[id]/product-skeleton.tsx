import { PageHeader } from "@/components/page-header";
import { Bar, Card, Skeleton } from "@/components/ui";

const MOVES = ["w-1/3", "w-2/5", "w-1/4"];

function Moves() {
  return (
    <ul className="border-t border-border">
      {MOVES.map((width, i) => (
        <li key={i} className="flex min-h-[72px] items-center gap-2 border-b border-border py-2.5">
          <div className="min-w-0 flex-1">
            <Bar className={`h-4 ${width}`} />
            <Bar className="mt-2 h-3 w-28" />
          </div>
          <Bar className="h-4 w-16 shrink-0" />
        </li>
      ))}
    </ul>
  );
}

export function MovesSkeleton() {
  return (
    <Skeleton>
      <Moves />
    </Skeleton>
  );
}

export function ProductSkeleton() {
  return (
    <Skeleton>
      <PageHeader eyebrow={<Bar className="h-3 w-16" />} title={<Bar className="my-1 h-6 w-44" />} back="/stock" />
      <div className="mb-3 flex rounded-card bg-surface p-4">
        <div className="min-w-0 flex-1">
          <Bar className="h-3.5 w-16" />
          <Bar className="mt-2 h-10 w-24" />
        </div>
        <div className="ml-4 w-20 shrink-0 border-l border-border pl-4">
          <Bar className="h-3.5 w-8" />
          <Bar className="mt-2 h-8 w-10" />
        </div>
      </div>
      <div className="mb-8 grid grid-cols-2 gap-3">
        <Card>
          <Bar className="h-3 w-10" />
          <Bar className="mt-2 h-4 w-20" />
        </Card>
        <Card>
          <Bar className="h-3 w-24" />
          <Bar className="mt-2 h-4 w-12" />
        </Card>
      </div>
      <h2 className="mb-3 text-lg font-bold text-text">Stock history</h2>
      <Moves />
    </Skeleton>
  );
}
