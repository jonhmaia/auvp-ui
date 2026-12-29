import { cn } from "@/lib/format";

/** Brand eye emblem tinted dynamically by the active theme tokens (--hero-a / --deep / --hero-ink). */
export function AppLogoMark({ className, iconClassName }: { className?: string; iconClassName?: string }) {
  return (
    <span
      className={cn("brand-mark inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl", className)}
      aria-hidden="true"
    >
      <svg viewBox="0 0 24 24" className={cn("h-[22px] w-[22px]", iconClassName)} fill="none">
        <path
          d="M2.5 12C4.6 7.8 8 5.6 12 5.6C16 5.6 19.4 7.8 21.5 12C19.4 16.2 16 18.4 12 18.4C8 18.4 4.6 16.2 2.5 12Z"
          fill="#ffffff"
        />
        <circle cx="12" cy="12" r="4.1" fill="var(--deep)" />
        <circle cx="12" cy="12" r="2.05" fill="var(--hero-ink)" />
        <circle cx="13.45" cy="10.45" r="1.05" fill="#ffffff" />
      </svg>
    </span>
  );
}
