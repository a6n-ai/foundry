import type { LucideIcon } from "lucide-react";
import { Link } from "@foundry/ui/navigation";
import { cn } from "@foundry/ui/cn";

const BTN = cn(
  "inline-flex size-8 items-center justify-center rounded-md text-muted-foreground",
  "hover:bg-accent hover:text-foreground",
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
);

/**
 * Consistent table row action: an icon button with a hover colour change.
 * Use in the LAST column of any table. `stopPropagation` so it doesn't trigger
 * a clickable row's navigation. Renders a Link (href) or a button (onClick).
 */
export function RowActionButton({
  icon: Icon,
  label,
  href,
  onClick,
}: {
  icon: LucideIcon;
  label: string;
  href?: string;
  onClick?: () => void;
}) {
  const inner = <Icon className="size-4" />;
  if (href) {
    return (
      <Link href={href} aria-label={label} title={label} className={BTN} onClick={(e) => e.stopPropagation()}>
        {inner}
      </Link>
    );
  }
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={BTN}
      onClick={(e) => {
        e.stopPropagation();
        onClick?.();
      }}
    >
      {inner}
    </button>
  );
}

export function RowActions({ children }: { children: React.ReactNode }) {
  return <div className="flex items-center justify-end gap-1">{children}</div>;
}
