import { brand } from "@/config/brand";
import { cn } from "@/lib/utils";

type LogoProps = {
  className?: string;
  showWordmark?: boolean;
};

export function Logo({ className, showWordmark = true }: LogoProps) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <span aria-hidden className="grid h-9 w-9 shrink-0 place-items-center text-accent">
        <svg viewBox="0 0 48 48" className="h-8 w-8" fill="currentColor" focusable="false">
          <path d="M0 0L10 0L24 14L38 0L48 0L48 33L38 33L38 24.14L24 38.14L10 24.14L10 33L0 33ZM0 43a5 5 0 1 0 10 0a5 5 0 1 0 -10 0ZM38 38h10v10h-10Z" />
        </svg>
      </span>
      {showWordmark ? (
        <span className="font-display text-[17px] font-semibold tracking-[-0.035em] text-paper">
          {brand.name}
        </span>
      ) : (
        <span className="sr-only">{brand.name}</span>
      )}
    </span>
  );
}
