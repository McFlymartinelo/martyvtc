import { brand } from "@/config/brand";
import { MartyLogo, MartySymbol } from "@/components/brand/MartySymbol";
import { cn } from "@/lib/utils";

type LogoProps = {
  className?: string;
  showWordmark?: boolean;
};

export function Logo({ className, showWordmark = true }: LogoProps) {
  const Trace = showWordmark ? MartyLogo : MartySymbol;
  return (
    <span className={cn("inline-flex items-center", className)}>
      <Trace className="h-8 w-auto" title={brand.name} />
    </span>
  );
}
