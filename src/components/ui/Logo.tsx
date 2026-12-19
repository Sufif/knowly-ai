import { cn } from "@/lib/utils";

export function LogoMark({ className, size = 36 }: { className?: string; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      className={cn("shrink-0", className)}
      aria-hidden
    >
      <defs>
        <linearGradient id="lm-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#7cc0ea" />
          <stop offset="1" stopColor="#1f5f95" />
        </linearGradient>
      </defs>
      <rect width="40" height="40" rx="12" fill="url(#lm-bg)" />
      {/* sea */}
      <path d="M0 31 Q10 27 20 31 T40 31 V40 H0Z" fill="#fff" opacity=".22" />
      {/* island */}
      <path d="M7 33 L13 27 H27 L33 33Z" fill="#6fb072" />
      {/* beams */}
      <path d="M20 12 L36 7 V15Z" fill="#fff6c8" opacity=".55" />
      <path d="M20 12 L4 7 V15Z" fill="#fff6c8" opacity=".35" />
      {/* tower */}
      <path d="M16.6 27 L17.8 14 H22.2 L23.4 27Z" fill="#fff" />
      <path d="M17.1 22 H22.9 L23.2 25 H16.8Z" fill="#d9534f" />
      <path d="M17.5 16.6 H22.5 L22.3 19 H17.7Z" fill="#d9534f" />
      <rect x="18.4" y="10.6" width="3.2" height="3.4" rx=".6" fill="#f4c95d" />
      <path d="M17.6 10.8 L20 8 L22.4 10.8Z" fill="#fff" />
    </svg>
  );
}

export function Logo({ className, compact = false }: { className?: string; compact?: boolean }) {
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <LogoMark />
      {!compact && (
        <span className="font-display text-[1.22rem] font-semibold leading-none tracking-tight text-ink">
          KNOWLY <span className="text-ocean-600">AI</span>
        </span>
      )}
    </div>
  );
}
