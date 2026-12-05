import { cn } from "@/lib/utils";

/** Clearly labelled banner-ad placeholder. No ad network is loaded; no refresh. */
export function AdSlot({ variant, className }: { variant: "side" | "mobile" | "content"; className?: string }) {
  const size = { side: "160 × 600", mobile: "320 × 100", content: "728 × 90" }[variant];
  return (
    <aside
      aria-label="Advertisement placeholder"
      className={cn(
        "flex flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-ad-border bg-ad text-center text-xs text-muted-foreground",
        variant === "side" && "h-[600px] w-[160px]",
        variant === "mobile" && "h-[100px] w-full max-w-[320px]",
        variant === "content" && "h-[90px] w-full max-w-[728px]",
        className,
      )}
    >
      <span className="font-semibold uppercase tracking-widest">Advertisement</span>
      <span>Ad placeholder · {size}</span>
    </aside>
  );
}
