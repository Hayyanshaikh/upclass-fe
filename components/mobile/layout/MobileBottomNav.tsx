"use client";

import Link from "next/link";
import { LuAlignLeft, LuHouse } from "react-icons/lu";
import { usePathname } from "next/navigation";
import { useStorageStore } from "@/stores/storage";
import { getAllowedMenuItems } from "@/utils/subscription-access";
import type { LoginResponseUserDto } from "@/app/api/schemas";
import type { NavItem } from "@/types/menu";

const homeItem: NavItem = {
  label: "Home",
  href: "/",
  icon: LuHouse,
  permission: "",
};

const moreItem: NavItem = {
  label: "More",
  href: "/actions",
  icon: LuAlignLeft,
  permission: "",
};

type MobileNavItemProps = {
  item: NavItem;
  pathname: string;
};

function isActivePath(pathname: string, href: string) {
  return href === "/"
    ? pathname === "/"
    : pathname === href || pathname.startsWith(`${href}/`);
}

function MobileNavItem({ item, pathname }: MobileNavItemProps) {
  const Icon = item.icon;
  const active = isActivePath(pathname, item.href);

  return (
    <Link
      href={item.href}
      className={`flex min-h-14 min-w-0 flex-1 flex-col items-center justify-end gap-0.5 px-1 text-[11px] leading-4 font-semibold focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary active:opacity-70 ${
        active ? "text-primary" : "text-gray"
      }`}
    >
      <span
        className={`flex items-center justify-center rounded-full ${
          active ? "bg-primary text-white size-10 p-2" : "size-8"
        }`}
      >
        <Icon size={20} />
      </span>

      <span className="w-full truncate text-center">
        {item.shortLabel ?? item.label}
      </span>
    </Link>
  );
}

export default function MobileBottomNav() {
  const pathname = usePathname();

  const user = useStorageStore((state) => state.values.user) as
    | LoginResponseUserDto
    | undefined;

  const middleItems = getAllowedMenuItems(user)
    .filter((item) => item.href !== "/")
    .slice(0, 3);
  const items = [homeItem, ...middleItems, moreItem];

  return (
    <nav className="shrink-0 border-t pb-2 border-border bg-background">
      <div className="flex min-h-16">
        {items.map((item) => (
          <MobileNavItem key={item.href} item={item} pathname={pathname} />
        ))}
      </div>
    </nav>
  );
}
