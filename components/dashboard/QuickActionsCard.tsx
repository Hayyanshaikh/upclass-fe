"use client";

import Link from "next/link";
import {
  LuCalendarCheck,
  LuCalendarDays,
  LuClipboardCheck,
  LuUserPlus,
  LuUserRound,
} from "react-icons/lu";
import SectionCard from "@/components/ui/SectionCard";
import { useStorageStore } from "@/stores/storage";
import {
  getSubscriptionModules,
  isNavItemAllowed,
} from "@/utils/subscription-access";
import type { LoginResponseUserDto } from "@/app/api/schemas";
import type { NavItem } from "@/types/menu";

const actions: NavItem[] = [
  {
    label: "Add student",
    href: "/students/add",
    icon: LuUserPlus,
    permission: "students.create",
    featured: true,
  },
  {
    label: "Add teacher",
    href: "/teachers/add",
    icon: LuUserRound,
    permission: "teachers.create",
  },
  {
    label: "Mark attendance",
    href: "/mark-attendance",
    icon: LuClipboardCheck,
    permission: "mark_attendance.create",
    moduleKey: "mark_attendance",
  },
  {
    label: "Create timetable",
    href: "/timetable",
    icon: LuCalendarDays,
    permission: "timetable.create",
    moduleKey: "timetable",
  },
  {
    label: "Manage leaves",
    href: "/leave-requests",
    icon: LuCalendarCheck,
    permission: "leave_requests.edit",
    moduleKey: "leave_requests",
  },
];

export default function QuickActionsCard() {
  const user = useStorageStore((state) => state.values.user) as
    | LoginResponseUserDto
    | undefined;

  const permissionKeys =
    user?.role?.permissions?.map((permission) => permission.key) ?? [];
  const modules = getSubscriptionModules(user);

  const allowed = actions.filter((action) =>
    isNavItemAllowed(action, {
      permissionKeys,
      modules,
      isPlatformUser: false,
    }),
  );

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
