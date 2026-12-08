"use client";

import Link from "next/link";
import type { IconType } from "react-icons";
import {
  LuBookOpen,
  LuClipboardCheck,
  LuInbox,
  LuLayers,
  LuLayoutGrid,
  LuUserRound,
  LuUsers,
  LuUsersRound,
} from "react-icons/lu";
import SectionCard from "@/components/ui/SectionCard";
import { useRolePermission } from "@/hooks/useRolePermission";
import type { DashboardStatsDto } from "@/app/api/schemas";

type StatTile = {
  key: string;
  label: string;
  value: string;
  hint: string;
  href: string;
  icon: IconType;
  tone: string;
};

function formatCount(value: number | undefined) {
  return value === undefined ? "—" : value.toLocaleString("en-US");
}

function formatPercent(value: number | null | undefined) {
  return value === undefined || value === null ? "—" : `${value}%`;
}

export default function DashboardStatGrid({
  stats,
  isLoading,
}: {
  stats?: DashboardStatsDto;
  isLoading: boolean;
}) {
  const students = useRolePermission("students");
  const teachers = useRolePermission("teachers");
  const classes = useRolePermission("classes");
  const sections = useRolePermission("sections");
  const subjects = useRolePermission("subjects");
  const studentAttendance = useRolePermission("student_attendance");
  const teacherAttendance = useRolePermission("teacher_attendance");
  const leaveRequests = useRolePermission("leave_requests");

  const tiles: StatTile[] = [];

  if (students.canView) {
    tiles.push({
      key: "students",
      label: "Total students",
      value: formatCount(stats?.students),
      hint: "Active enrolled students",
      href: "/students",
      icon: LuUsers,
      tone: "bg-primary/10 text-primary",
    });
  }

  if (teachers.canView) {
    tiles.push({
      key: "teachers",
      label: "Total teachers",
      value: formatCount(stats?.teachers),
      hint: "Active teaching staff",
      href: "/teachers",
      icon: LuUserRound,
      tone: "bg-info/10 text-info",
    });
  }

  if (classes.canView) {
    tiles.push({
      key: "classes",
      label: "Classes",
      value: formatCount(stats?.classes),
      hint: "Active classes",
      href: "/classes",
      icon: LuLayoutGrid,
      tone: "bg-primary/10 text-primary",
    });
  }

  if (sections.canView) {
    tiles.push({
      key: "sections",
      label: "Sections",
      value: formatCount(stats?.sections),
      hint: "Active sections",
      href: "/sections",
      icon: LuLayers,
      tone: "bg-primary/10 text-primary",
    });
  }

  if (subjects.canView) {
    tiles.push({
      key: "subjects",
      label: "Subjects",
      value: formatCount(stats?.subjects),
      hint: "Active subjects",
      href: "/subjects",
      icon: LuBookOpen,
      tone: "bg-info/10 text-info",
    });
  }

  if (studentAttendance.canView) {
    tiles.push({
      key: "student-attendance",
      label: "Student attendance",
      value: formatPercent(stats?.studentAttendancePercent),
      hint: "Present + late in period",
      href: "/attendance/students",
      icon: LuClipboardCheck,
      tone: "bg-success/10 text-success",
    });
  }

  if (teacherAttendance.canView) {
    tiles.push({
      key: "teacher-attendance",
      label: "Teacher attendance",
      value: formatPercent(stats?.teacherAttendancePercent),
      hint: "Present + late in period",
      href: "/attendance/teachers",
      icon: LuUsersRound,
      tone: "bg-success/10 text-success",
    });
  }

  if (leaveRequests.canView) {
    tiles.push({
      key: "pending-leaves",
      label: "Pending leaves",
      value: formatCount(stats?.pendingLeaveRequests),
      hint: "Awaiting approval",
      href: "/leave-requests",
      icon: LuInbox,
      tone: "bg-secondary/20 text-warning",
    });
  }

  if (tiles.length === 0) return null;

  return (
    <section
      className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4"
      aria-label="School statistics"
    >
      {tiles.map((tile) => {
        const Icon = tile.icon;

        return (
          <Link
            key={tile.key}
            href={tile.href}
            className="group block h-full rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <SectionCard className="h-full transition group-hover:border-primary/40 group-hover:shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-gray">
                    {tile.label}
                  </p>
                  <p className="mt-3 text-3xl leading-none font-extrabold tracking-tight tabular-nums text-dark">
                    {isLoading ? "…" : tile.value}
                  </p>
                  <p className="mt-2 truncate text-xs font-medium text-gray">
                    {tile.hint}
                  </p>
                </div>
                <span
                  aria-hidden="true"
                  className={`flex size-11 shrink-0 items-center justify-center rounded-md ${tile.tone}`}
                >
                  <Icon size={20} />
                </span>
              </div>
            </SectionCard>
          </Link>
        );
      })}
    </section>
  );
}
