import {
  LuAlignLeft,
  LuClipboardCheck,
  LuCreditCard,
  LuHouse,
  LuInbox,
  LuPackage,
  LuSchool,
  LuUsers,
} from "react-icons/lu";
import type { NavItem } from "@/types/menu";

export const mobileNavItems: NavItem[] = [
  { label: "Home", href: "/", icon: LuHouse, permission: "dashboard.view" },
  {
    label: "Students",
    href: "/students",
    icon: LuUsers,
    permission: "students.view",
  },
  {
    label: "Attendance",
    href: "/attendance/students",
    icon: LuClipboardCheck,
    permission: "student_attendance.view",
    moduleKey: "student_attendance",
  },
  {
    label: "Fees",
    href: "/fees",
    icon: LuCreditCard,
    permission: "fees.view",
    moduleKey: "fees",
  },
  {
    label: "More",
    href: "/actions",
    icon: LuAlignLeft,
    permission: "settings.view",
  },
];

export const platformNavItems: NavItem[] = [
  { label: "Home", href: "/", icon: LuHouse, permission: "dashboard.view" },
  {
    label: "Schools",
    href: "/schools",
    icon: LuSchool,
    permission: "schools.view",
    platformOnly: true,
  },
  {
    label: "Plans",
    href: "/plans",
    icon: LuPackage,
    permission: "plans.view",
    platformOnly: true,
  },
  {
    label: "Requests",
    href: "/subscription-requests",
    icon: LuInbox,
    permission: "subscriptions.view",
    platformOnly: true,
  },
  {
    label: "More",
    href: "/actions",
    icon: LuAlignLeft,
    permission: "dashboard.view",
  },
];
