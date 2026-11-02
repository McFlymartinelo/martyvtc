"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type OptionRowProps = {
  id: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  title: ReactNode;
  description?: ReactNode;
  className?: string;
};

export function OptionRow({ id, checked, onChange, title, description, className }: OptionRowProps) {
  return (
    <label
      htmlFor={id}
      className={cn(
        "flex cursor-pointer items-start gap-3 rounded-2xl border p-4 transition-colors",
        checked ? "border-accent/60 bg-accent/5" : "border-line bg-surface hover:border-line-strong",
        className,
      )}
    >
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="mt-1 h-4 w-4 shrink-0 accent-[var(--aura-accent)]"
      />
      <span className="min-w-0">
        <span className="block text-sm font-semibold text-paper">{title}</span>
        {description ? <span className="mt-0.5 block text-xs leading-relaxed muted">{description}</span> : null}
      </span>
    </label>
  );
}
