import {
  LuBanknote,
  LuBookOpen,
  LuCalendarClock,
  LuCircleCheck,
  LuInbox,
  LuLayers,
  LuLayoutGrid,
  LuPackage,
  LuSchool,
  LuStar,
  LuUserCog,
  LuUserPlus,
  LuUserRound,
  LuUsers,
} from "react-icons/lu";
import type { MobileActivity } from "@/types/mobile-dashboard";
import type { NavItem } from "@/types/menu";

export const quickActions: NavItem[] = [
  {
    label: "Students",
    href: "/students",
    icon: LuUsers,
    permission: "students.view",
  },
  {
    label: "Teachers",
    href: "/teachers",
    icon: LuUserRound,
    permission: "teachers.view",
  },
  {
    label: "Classes",
    href: "/classes",
    icon: LuLayoutGrid,
    permission: "classes.view",
  },
  {
    label: "Sections",
    href: "/sections",
    icon: LuLayers,
    permission: "sections.view",
  },
  {
    label: "Subjects",
    href: "/subjects",
    icon: LuBookOpen,
    permission: "subjects.view",
  },
  {
    label: "Mark att.",
    href: "/mark-attendance",
    icon: LuCalendarClock,
    permission: "mark_attendance.create",
    moduleKey: "mark_attendance",
  },
];

export const platformQuickActions: NavItem[] = [
  {
    label: "Add School",
    href: "/schools/add",
    icon: LuSchool,
    permission: "schools.create",
    platformOnly: true,
  },
  {
    label: "Create Plan",
    href: "/plans",
    icon: LuPackage,
    permission: "plans.create",
    platformOnly: true,
  },
  {
    label: "Subscriptions",
    href: "/subscription-requests",
    icon: LuInbox,
    permission: "subscriptions.view",
    platformOnly: true,
  },
  {
    label: "Manage Users",
    href: "/users",
    icon: LuUserCog,
    permission: "users.view",
    platformOnly: true,
  },
  {
    label: "Roles",
    href: "/roles",
    icon: LuStar,
    permission: "roles.view",
    platformOnly: true,
  },
];

export const recentActivities: MobileActivity[] = [
  {
    id: "fee",
    title: "Fee payment received",
    meta: "Ayesha Khan · Class 6-B · Rs. 12,500",
    time: "9:24",
    icon: LuBanknote,
    tone: "success",
  },
  {
    id: "enrolled",
    title: "New student enrolled",
    meta: "Hamza Ali · Class 8-A",
    time: "8:40",
    icon: LuUserPlus,
    tone: "info",
  },
  {
    id: "leave",
    title: "Leave request approved",
    meta: "Bilal Ahmed · Sick leave",
    time: "8:05",
    icon: LuCircleCheck,
    tone: "warning",
  },
];
