import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type Tone = "danger" | "success" | "info" | "warn";

const TONES: Record<Tone, string> = {
  danger: "border-danger/40 bg-danger/10 text-danger",
  success: "border-success/40 bg-success/10 text-success",
  info: "border-line-strong bg-surface text-paper",
  warn: "border-warn/40 bg-warn/10 text-warn",
};

export function Alert({
  tone = "info",
  children,
  className,
}: {
  tone?: Tone;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      role={tone === "danger" ? "alert" : "status"}
      className={cn("rounded-2xl border px-4 py-3 text-sm", TONES[tone], className)}
    >
      {children}
    </div>
  );
}
