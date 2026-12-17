import type { NavItem } from "@/types/menu";
import {
  LuLayoutDashboard,
  LuUsers,
  LuUserRound,
  LuBookOpen,
  LuClipboardCheck,
  LuUsersRound,
  LuCalendarDays,
  LuFileText,
  LuCreditCard,
  LuReceiptText,
  LuBell,
  LuSettings,
  LuClock,
  LuUserCog,
  LuStar,
  LuSchool,
  LuLayoutGrid,
  LuPackage,
  LuInbox,
  LuCrown,
  LuClipboardList,
} from "react-icons/lu";

export const menuItems: NavItem[] = [
  // Overview
  {
    group: "Overview",
    label: "Dashboard",
    href: "/",
    icon: LuLayoutDashboard,
    permission: "dashboard.view",
  },

  // Platform Management
  {
    group: "Platform",
    label: "Schools",
    href: "/schools",
    icon: LuSchool,
    permission: "schools.view",
    platformOnly: true,
  },
  {
    group: "Platform",
    label: "Plans",
    href: "/plans",
    icon: LuPackage,
    permission: "plans.view",
    platformOnly: true,
  },
  {
    group: "Platform",
    label: "Subscription Requests",
    href: "/subscription-requests",
    icon: LuInbox,
    permission: "subscriptions.view",
    platformOnly: true,
  },

  // People
  {
    group: "People",
    label: "Students",
    href: "/students",
    icon: LuUsers,
    permission: "students.view",
  },
  {
    group: "People",
    label: "Teachers",
    href: "/teachers",
    icon: LuUserRound,
    permission: "teachers.view",
  },
  {
    group: "People",
    label: "Subjects",
    href: "/subjects",
    icon: LuBookOpen,
    permission: "subjects.view",
  },
  {
    group: "People",
    label: "Sections",
    href: "/sections",
    icon: LuLayoutGrid,
    permission: "sections.view",
  },
  {
    group: "People",
    label: "Classes",
    href: "/classes",
    icon: LuBookOpen,
    permission: "classes.view",
  },

  // Attendance
  {
    group: "Attendance",
    label: "Student Attendance",
    href: "/attendance/students",
    icon: LuClipboardCheck,
    permission: "student_attendance.view",
    moduleKey: "student_attendance",
  },
  {
    group: "Attendance",
    label: "Teacher Attendance",
    href: "/attendance/teachers",
    icon: LuUsersRound,
    permission: "teacher_attendance.view",
    moduleKey: "teacher_attendance",
  },
  {
    group: "Attendance",
    label: "Mark Attendance",
    href: "/mark-attendance",
    icon: LuClock,
    permission: "mark_attendance.create",
    moduleKey: "mark_attendance",
  },

  // Academics
  {
    group: "Academics",
    label: "Timetable",
    href: "/timetable",
    icon: LuCalendarDays,
    permission: "timetable.view",
    moduleKey: "timetable",
  },
  {
    group: "Academics",
    label: "Exams & Results",
    href: "/exams",
    icon: LuFileText,
    permission: "exams_results.view",
    moduleKey: "exams_results",
  },
  {
    group: "Academics",
    label: "Work Management",
    href: "/work-management",
    icon: LuClipboardList,
    permission: "work_management.view",
    moduleKey: "work_management",
  },

  // Finance
  {
    group: "Finance",
    label: "Fees",
    href: "/fees",
    icon: LuCreditCard,
    permission: "fees.view",
    moduleKey: "fees",
  },
  {
    group: "Finance",
    label: "Fee Structure",
    href: "/fee-structure",
    icon: LuReceiptText,
    permission: "fee_structure.view",
    moduleKey: "fee_structure",
  },

  // Communication
  {
    group: "Communication",
    label: "Notices",
    href: "/notices",
    icon: LuBell,
    permission: "notices.view",
    moduleKey: "notices",
  },

  // System
  {
    group: "System",
    label: "Leave Requests",
    href: "/leave-requests",
    icon: LuCalendarDays,
    permission: "leave_requests.view",
    moduleKey: "leave_requests",
  },
  {
    group: "System",
    label: "Teacher Leaves",
    href: "/teacher-leaves",
    icon: LuCalendarDays,
    permission: "teacher_leaves.view",
    moduleKey: "teacher_leaves",
  },
  {
    group: "System",
    label: "My Plan",
    href: "/my-plan",
    icon: LuCrown,
    permission: "subscriptions.view",
    schoolOnly: true,
  },
  {
    group: "System",
    label: "Users",
    href: "/users",
    icon: LuUserCog,
    permission: "users.view",
  },
  {
    group: "System",
    label: "Roles",
    href: "/roles",
    icon: LuStar,
    permission: "roles.view",
  },
  {
    group: "System",
    label: "Settings",
    href: "/settings",
    icon: LuSettings,
    permission: "settings.view",
  },
];
