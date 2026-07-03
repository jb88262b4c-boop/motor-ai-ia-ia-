"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function NavLink({
  href,
  children,
}: {
  href: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const active = pathname.startsWith(href);
  return (
    <Link
      href={href}
      className={`block px-[18px] py-[11px] text-sm font-semibold border-l-[3px] ${
        active
          ? "border-white bg-inksoft text-white"
          : "border-transparent text-[#A7B4C9]"
      }`}
    >
      {children}
    </Link>
  );
}
