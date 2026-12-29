import Link from "next/link";
import { cn } from "@/lib/utils";

interface ReachUsLogoProps {
  href?: string;
  subtitle?: string;
  size?: "sm" | "md";
  className?: string;
}

export function ReachUsLogo({
  href = "/",
  subtitle = "Prototype Showcase",
  size = "md",
  className,
}: ReachUsLogoProps) {
  const content = (
    <span className={cn("inline-flex items-center gap-2.5 group select-none", className)}>
      <span
        className={cn(
          "relative flex items-center justify-center rounded-lg bg-slate-900 text-white shadow-2xs transition-colors group-hover:bg-blue-700",
          size === "sm" ? "h-8 w-8" : "h-9 w-9"
        )}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className={size === "sm" ? "h-4 w-4" : "h-5 w-5"}
        >
          <path
            d="M5 17.5V7.5C5 6.67157 5.67157 6 6.5 6H12.5C14.7091 6 16.5 7.79086 16.5 10C16.5 12.2091 14.7091 14 12.5 14H8.5"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M12.5 14L17.5 18"
            stroke="#60A5FA"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
          <circle cx="18.25" cy="6.75" r="2" fill="#60A5FA" />
        </svg>
      </span>
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            "font-semibold tracking-tight text-slate-900",
            size === "sm" ? "text-[15px]" : "text-base"
          )}
          style={{ fontFamily: "var(--font-display)" }}
        >
          Reach<span className="text-blue-700">Us</span>
        </span>
        {subtitle ? (
          <span className="mt-1 text-[10px] font-medium uppercase tracking-[0.12em] text-slate-500">
            {subtitle}
          </span>
        ) : null}
      </span>
    </span>
  );

  if (!href) return content;
  return (
    <Link href={href} className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600/20 rounded-lg">
      {content}
    </Link>
  );
}
