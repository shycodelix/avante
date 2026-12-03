import Link from "next/link";

import { cn } from "@/lib/cn";

const BASE =
  "inline-flex items-center justify-center gap-2 px-4 py-2.5 text-[12px] font-medium transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-50";

const VARIANTS = {
  solid: "bg-bone text-ink hover:bg-cobalt hover:text-white",
  ghost: "border border-bone/30 text-bone/84 hover:border-bone/60 hover:text-bone",
} as const;

/**
 * One button surface for both actions and links, so the two never drift apart.
 * Renders an `<a>` for `href` and a `<button>` otherwise, keeping the right
 * semantics (and keyboard behaviour) in both cases.
 */
export function Button({
  children,
  href,
  variant = "solid",
  className,
  ...rest
}: {
  children: React.ReactNode;
  href?: string;
  variant?: keyof typeof VARIANTS;
  className?: string;
} & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  const classes = cn(BASE, VARIANTS[variant], className);

  if (href) {
    return (
      <Link href={href} className={classes}>
        {children}
      </Link>
    );
  }

  return (
    <button type="button" className={classes} {...rest}>
      {children}
    </button>
  );
}
