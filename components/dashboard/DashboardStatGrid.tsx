"use client";

import Link from "next/link";
import type { IconType } from "react-icons";
import {
  LuCircleAlert,
  LuClipboardCheck,
  LuFileText,
  LuLayoutGrid,
  LuPercent,
  LuUserRound,
  LuUserX,
  LuUsers,
  LuUsersRound,
  LuWallet,
} from "react-icons/lu";
import SectionCard from "@/components/ui/SectionCard";
import { useRolePermission } from "@/hooks/useRolePermission";
import { formatRupees } from "@/constants/fees";
import type { DashboardFeesDto, DashboardStatsDto } from "@/app/api/schemas";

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
  fees,
  isLoading,
}: {
  stats?: DashboardStatsDto;
  fees?: DashboardFeesDto | null;
  isLoading: boolean;
}) {
  const students = useRolePermission("students");
  const teachers = useRolePermission("teachers");
  const classes = useRolePermission("classes");
  const studentAttendance = useRolePermission("student_attendance");
  const teacherAttendance = useRolePermission("teacher_attendance");
  const feesPermission = useRolePermission("fees");

  const pending = isLoading ? "…" : undefined;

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

  if (feesPermission.canView && (fees || isLoading)) {
    tiles.push(
      {
        key: "fee-expected",
        label: "Fees expected",
        value: pending ?? formatRupees(fees?.expected ?? 0),
        hint: "Billed this month",
        href: "/fees",
        icon: LuFileText,
        tone: "bg-info/10 text-info",
      },
      {
        key: "fee-collected",
        label: "Fees collected",
        value: pending ?? formatRupees(fees?.collected ?? 0),
        hint: `${fees?.fullyPaid ?? 0}/${fees?.students ?? 0} fully paid`,
        href: "/fees",
        icon: LuWallet,
        tone: "bg-success/10 text-success",
      },
      {
        key: "fee-outstanding",
        label: "Fees outstanding",
        value: pending ?? formatRupees(fees?.outstanding ?? 0),
        hint: "Balance to collect",
        href: "/fees",
        icon: LuCircleAlert,
        tone: "bg-secondary/20 text-warning",
      },
      {
        key: "fee-overdue",
        label: "Students overdue",
        value: isLoading
          ? "…"
          : (fees?.overdueStudents ?? 0).toLocaleString("en-US"),
        hint:
          (fees?.overdueStudents ?? 0) > 0
            ? `${formatRupees(fees?.overdueAmount ?? 0)} to recover`
            : "Nothing overdue",
        href: "/fees",
        icon: LuUserX,
        tone:
          (fees?.overdueStudents ?? 0) > 0
            ? "bg-danger/10 text-danger"
            : "bg-success/10 text-success",
      },
      {
        key: "fee-rate",
        label: "Collection rate",
        value: isLoading ? "…" : `${fees?.collectionRate ?? 0}%`,
        hint: "Collected vs expected",
        href: "/fees",
        icon: LuPercent,
        tone: "bg-primary/10 text-primary",
      },
    );
  }

  if (tiles.length === 0) return null;

  return (
    <section
      className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5"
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
            <SectionCard
              size="sm"
              className="h-full transition group-hover:border-primary/40 group-hover:shadow-sm"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-gray">
                    {tile.label}
                  </p>
                  <p className="mt-2 text-lg leading-none font-extrabold tracking-tight tabular-nums text-dark">
                    {isLoading ? "…" : tile.value}
                  </p>
                  <p className="mt-1.5 truncate text-[11px] font-medium text-gray">
                    {tile.hint}
                  </p>
                </div>
                <span
                  aria-hidden="true"
                  className={`flex size-8 shrink-0 items-center justify-center rounded-md ${tile.tone}`}
                >
                  <Icon size={15} />
                </span>
              </div>
            </SectionCard>
          </Link>
        );
      })}
    </section>
  );
}
