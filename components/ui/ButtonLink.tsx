import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type Variant = "primary" | "soft" | "outline" | "ghost" | "danger";
type Size = "sm" | "md" | "lg";

const VARIANTS: Record<Variant, string> = {
  primary: "aura-btn--primary",
  soft: "aura-btn--soft",
  outline: "aura-btn--outline",
  ghost: "aura-btn--ghost",
  danger: "aura-btn--danger",
};

type Props = {
  href: string;
  children: ReactNode;
  variant?: Variant;
  size?: Size;
  block?: boolean;
  className?: string;
  icon?: ReactNode;
  target?: string;
  rel?: string;
  prefetch?: boolean;
  onClick?: () => void;
  "aria-label"?: string;
};

export function ButtonLink({
  href,
  children,
  variant = "primary",
  size = "md",
  block = false,
  className,
  icon,
  target,
  rel,
  prefetch,
  onClick,
  ...rest
}: Props) {
  const classes = cn(
    "aura-btn",
    VARIANTS[variant],
    size !== "md" && `aura-btn--${size}`,
    block && "aura-btn--block",
    className,
  );

  if (target === "_blank" || href.startsWith("http") || href.startsWith("tel:") || href.startsWith("mailto:")) {
    return (
      <a
        href={href}
        target={target}
        rel={rel ?? (target === "_blank" ? "noreferrer" : undefined)}
        className={classes}
        onClick={onClick}
        {...rest}
      >
        {icon}
        {children}
      </a>
    );
  }

  return (
    <Link href={href} prefetch={prefetch} className={classes} onClick={onClick} {...rest}>
      {icon}
      {children}
    </Link>
  );
}
