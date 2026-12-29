import { Skeleton } from "@foundry/ui/skeleton";
import type { ReactNode } from "react";

const times = (n: number) => Array.from({ length: n }, (_, i) => i);
const BOX = "overflow-hidden rounded-lg border";
const WIDTHS = ["w-2/3", "w-1/2", "w-3/4", "w-2/5"];

export type PageLoadingProps = {
  /** What is known before the data: the page's real title, tabs and buttons. Leave out inside a layout that draws them. */
  header?: ReactNode;
  /** The shape of what is on its way. */
  layout: "list" | "rows" | "inbox" | "form" | "detail" | "cards";
  /** Number tiles above the rest. */
  stats?: number;
  /** A search and filter row above a list. "divided" draws the line under it, across the padding given in `className`. */
  toolbar?: boolean | "divided";
  /** Columns of a list. */
  columns?: number;
  /** Rows of a list or inbox, fields of a form or detail, or number of cards. */
  rows?: number;
  className?: string;
};

function Stats({ count }: { count: number }) {
  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {times(count).map((i) => (
        <div key={i} className={`${BOX} grid gap-3 p-4`}>
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-7 w-16" />
        </div>
      ))}
    </div>
  );
}

function List({ columns, rows }: { columns: number; rows: number }) {
  const grid = { gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` };
  return (
    <div className={`${BOX} divide-y`}>
      {times(rows + 1).map((r) => (
        <div key={r} className={`grid gap-4 px-4 py-3 ${r === 0 ? "bg-muted/40" : ""}`} style={grid}>
          {times(columns).map((c) => (
            <Skeleton key={c} className={`h-4 ${r === 0 ? "w-16" : WIDTHS[(r + c) % WIDTHS.length]}`} />
          ))}
        </div>
      ))}
    </div>
  );
}

// One record per row: a name, a second line and a status, for lists that are not tables.
function Records({ rows }: { rows: number }) {
  return (
    <div className={`${BOX} divide-y`}>
      {times(rows).map((i) => (
        <div key={i} className="flex items-center justify-between gap-4 px-4 py-3">
          <div className="grid flex-1 gap-2">
            <Skeleton className={`h-4 max-w-xs ${WIDTHS[i % WIDTHS.length]}`} />
            <Skeleton className={`h-3 max-w-sm ${WIDTHS[(i + 1) % WIDTHS.length]}`} />
          </div>
          <Skeleton className="h-5 w-16" />
        </div>
      ))}
    </div>
  );
}

// Conversations on the left, the open one beside them; a phone shows the conversations alone.
function Inbox({ rows }: { rows: number }) {
  return (
    <div className={`${BOX} grid md:grid-cols-[20rem_minmax(0,1fr)]`}>
      <div className="divide-y md:border-r">
        {times(rows).map((i) => (
          <div key={i} className="flex gap-3 px-4 py-3">
            <Skeleton className="size-8 shrink-0 rounded-full" />
            <div className="grid flex-1 gap-2">
              <Skeleton className={`h-4 ${WIDTHS[i % WIDTHS.length]}`} />
              <Skeleton className={`h-3 ${WIDTHS[(i + 2) % WIDTHS.length]}`} />
            </div>
          </div>
        ))}
      </div>
      <div className="hidden content-start gap-4 p-6 md:grid">
        <Skeleton className="h-5 w-1/3" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-4 w-2/3" />
      </div>
    </div>
  );
}

function Fields({ rows }: { rows: number }) {
  return (
    <div className={`${BOX} grid gap-5 p-6`}>
      {times(rows).map((i) => (
        <div key={i} className="grid gap-2">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-9 w-full" />
        </div>
      ))}
    </div>
  );
}

function Detail({ rows }: { rows: number }) {
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
      <div className={`${BOX} grid gap-4 p-6`}>
        <Skeleton className="h-5 w-40" />
        <Skeleton className="h-40 w-full" />
      </div>
      <div className={`${BOX} grid gap-4 p-6`}>
        {times(rows).map((i) => (
          <div key={i} className="flex justify-between gap-4">
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-4 w-24" />
          </div>
        ))}
      </div>
    </div>
  );
}

function Cards({ rows }: { rows: number }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {times(rows).map((i) => (
        <div key={i} className={`${BOX} grid gap-3 p-6`}>
          <Skeleton className="h-5 w-1/2" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-3/4" />
        </div>
      ))}
    </div>
  );
}

/**
 * The one loading state for a page that cannot draw itself without its data (when it can, use `loadingState`):
 * `pendingComponent: () => <PageLoading header={<PageHeader title="Orders" />} layout="list" toolbar columns={5} />`.
 */
export function PageLoading({ header, layout, stats = 0, toolbar = false, columns = 4, rows, className }: PageLoadingProps) {
  return (
    <>
      {header}
      <div role="status" className={`grid gap-4 ${className ?? ""}`}>
        <span className="sr-only">Loading…</span>
        {stats ? <Stats count={stats} /> : null}
        {toolbar ? (
          <div className={`flex gap-2 ${toolbar === "divided" ? "-mx-4 border-b px-4 pb-3" : ""}`}>
            <Skeleton className="h-9 w-full max-w-md" />
            <Skeleton className="h-9 w-20" />
          </div>
        ) : null}
        {layout === "list" ? <List columns={columns} rows={rows ?? 8} /> : null}
        {layout === "rows" ? <Records rows={rows ?? 6} /> : null}
        {layout === "inbox" ? <Inbox rows={rows ?? 8} /> : null}
        {layout === "form" ? <Fields rows={rows ?? 4} /> : null}
        {layout === "detail" ? <Detail rows={rows ?? 5} /> : null}
        {layout === "cards" ? <Cards rows={rows ?? 6} /> : null}
      </div>
    </>
  );
}
