"use client";

import {
  LuClipboardCheck,
  LuInbox,
  LuLayoutGrid,
  LuUserRound,
  LuUsers,
  LuUsersRound,
} from "react-icons/lu";
import MetricTile from "@/components/mobile/ui/MetricTile";
import { useRolePermission } from "@/hooks/useRolePermission";
import type { DashboardStatsDto } from "@/app/api/schemas";
import type { MobileMetric } from "@/types/mobile-dashboard";

function formatCount(value: number | undefined) {
  return value === undefined ? "—" : value.toLocaleString("en-US");
}

function formatPercent(value: number | null | undefined) {
  return value === undefined || value === null ? "—" : `${value}%`;
}

export default function MobileSchoolStats({
  stats,
  isLoading,
}: {
  stats?: DashboardStatsDto;
  isLoading: boolean;
}) {
  const students = useRolePermission("students");
  const teachers = useRolePermission("teachers");
  const classes = useRolePermission("classes");
  const studentAttendance = useRolePermission("student_attendance");
  const teacherAttendance = useRolePermission("teacher_attendance");
  const leaveRequests = useRolePermission("leave_requests");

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

  if (leaveRequests.canView) {
    metrics.push({
      label: "Pending leaves",
      value: formatCount(stats?.pendingLeaveRequests),
      icon: LuInbox,
      tone: "warning",
    });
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
