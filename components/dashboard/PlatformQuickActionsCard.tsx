"use client";

import Link from "next/link";
import type { IconType } from "react-icons";
import { LuInbox, LuPackage, LuSchool, LuUserCog } from "react-icons/lu";
import SectionCard from "@/components/ui/SectionCard";
import { useRolePermission } from "@/hooks/useRolePermission";

type QuickAction = {
  label: string;
  href: string;
  icon: IconType;
  allowed: boolean;
  featured?: boolean;
};

export default function PlatformQuickActionsCard() {
  const schools = useRolePermission("schools");
  const plans = useRolePermission("plans");
  const subscriptions = useRolePermission("subscriptions");
  const users = useRolePermission("users");

  const actions: QuickAction[] = [
    {
      label: "Add school",
      href: "/schools/add",
      icon: LuSchool,
      allowed: schools.canCreate,
      featured: true,
    },
    {
      label: "Create plan",
      href: "/plans",
      icon: LuPackage,
      allowed: plans.canCreate,
    },
    {
      label: "Manage subscriptions",
      href: "/subscription-requests",
      icon: LuInbox,
      allowed: subscriptions.canView,
    },
    {
      label: "Manage users",
      href: "/users",
      icon: LuUserCog,
      allowed: users.canView,
    },
  ];

  const allowed = actions.filter((action) => action.allowed);

  if (allowed.length === 0) return null;

  return (
    <SectionCard title="Quick actions" autoHeight>
      <ul className="grid grid-cols-2 gap-3">
        {allowed.map((action) => {
          const Icon = action.icon;

          return (
            <li key={action.href}>
              <Link
                href={action.href}
                className="flex h-full flex-col items-center gap-2 rounded-md border border-border p-3 text-center transition hover:border-primary/40 hover:bg-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <span
                  aria-hidden="true"
                  className={`flex size-11 items-center justify-center rounded-md ${
                    action.featured
                      ? "bg-primary text-background"
                      : "bg-primary/10 text-primary"
                  }`}
                >
                  <Icon size={20} />
                </span>
                <span className="text-xs leading-4 font-semibold text-dark">
                  {action.label}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </SectionCard>
  );
}
