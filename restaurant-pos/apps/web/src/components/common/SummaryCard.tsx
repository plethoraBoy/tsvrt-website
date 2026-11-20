import type { HTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export const summaryCardClass = "card space-y-1 p-4";

export function SummaryCard({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn(summaryCardClass, className)} {...props} />;
}
