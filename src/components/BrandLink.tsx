"use client";

import Link from "next/link";
import type { ReactNode } from "react";

type BrandLinkProps = {
  href: string;
  ariaLabel: string;
  className?: string;
  children: ReactNode;
};

const BrandLink = ({
  href,
  ariaLabel,
  className,
  children,
}: BrandLinkProps) => {
  return (
    <Link
      href={href}
      aria-label={ariaLabel}
      className={className}
      onClick={(event) => {
        if (window.location.pathname === "/" && href === "/") {
          event.preventDefault();
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
      }}
    >
      {children}
    </Link>
  );
}

export default BrandLink;