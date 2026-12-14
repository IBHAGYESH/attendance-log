import { cn } from "@/lib/utils";

export function Logo({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "relative flex size-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 via-violet-500 to-teal-400 text-white shadow-lg shadow-indigo-500/25",
        className
      )}
    >
      <svg viewBox="0 0 24 24" fill="none" className="size-[58%]" aria-hidden="true">
        <circle cx="12" cy="12.5" r="8" stroke="currentColor" strokeWidth="1.8" opacity="0.95" />
        <path
          d="M12 8.2v4.6l3 1.8"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="18.2" cy="5.8" r="2.2" fill="#fbbf24" stroke="currentColor" strokeWidth="0.8" />
      </svg>
    </div>
  );
}

export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <Logo />
      {!compact && (
        <div className="leading-tight">
          <div className="font-display text-[0.98rem] font-bold tracking-tight">Attendance Log</div>
          <div className="text-[0.68rem] font-medium uppercase tracking-[0.16em] text-muted-foreground">
            Time ledger
          </div>
        </div>
      )}
    </div>
  );
}
