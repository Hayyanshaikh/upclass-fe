"use client";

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
import MetricTile from "@/components/mobile/ui/MetricTile";
import { useRolePermission } from "@/hooks/useRolePermission";
import { formatRupees } from "@/constants/fees";
import type { DashboardFeesDto, DashboardStatsDto } from "@/app/api/schemas";
import type { MobileMetric } from "@/types/mobile-dashboard";

function formatCount(value: number | undefined) {
  return value === undefined ? "—" : value.toLocaleString("en-US");
}

function formatPercent(value: number | null | undefined) {
  return value === undefined || value === null ? "—" : `${value}%`;
}

export default function MobileSchoolStats({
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

  const metrics: MobileMetric[] = [];

  if (students.canView) {
    metrics.push({
      label: "Students",
      value: formatCount(stats?.students),
      icon: LuUsers,
      tone: "primary",
    });
  }

  if (teachers.canView) {
    metrics.push({
      label: "Teachers",
      value: formatCount(stats?.teachers),
      icon: LuUserRound,
      tone: "info",
    });
  }

  if (classes.canView) {
    metrics.push({
      label: "Classes",
      value: formatCount(stats?.classes),
      icon: LuLayoutGrid,
      tone: "primary",
    });
  }

  if (studentAttendance.canView) {
    metrics.push({
      label: "Student attendance",
      value: formatPercent(stats?.studentAttendancePercent),
      icon: LuClipboardCheck,
      tone: "success",
    });
  }

  if (teacherAttendance.canView) {
    metrics.push({
      label: "Teacher attendance",
      value: formatPercent(stats?.teacherAttendancePercent),
      icon: LuUsersRound,
      tone: "success",
    });
  }

  if (feesPermission.canView && (fees || isLoading)) {
    metrics.push(
      {
        label: "Fees expected",
        value: formatRupees(fees?.expected ?? 0),
        icon: LuFileText,
        tone: "info",
      },
      {
        label: "Fees collected",
        value: formatRupees(fees?.collected ?? 0),
        icon: LuWallet,
        tone: "success",
      },
      {
        label: "Fees outstanding",
        value: formatRupees(fees?.outstanding ?? 0),
        icon: LuCircleAlert,
        tone: "warning",
      },
      {
        label: "Students overdue",
        value: (fees?.overdueStudents ?? 0).toLocaleString("en-US"),
        icon: LuUserX,
        tone: "warning",
      },
      {
        label: "Collection rate",
        value: `${fees?.collectionRate ?? 0}%`,
        icon: LuPercent,
        tone: "primary",
      },
    );
  }

  if (metrics.length === 0) return null;

  return (
    <section aria-label="School statistics" className="grid grid-cols-3 gap-2">
      {metrics.map((metric) => (
        <MetricTile
          key={metric.label}
          {...metric}
          value={isLoading ? "…" : metric.value}
        />
      ))}
    </section>
  );
}
