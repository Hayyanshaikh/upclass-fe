"use client";

import Link from "next/link";
import type { IconType } from "react-icons";
import {
  LuCalendarClock,
  LuChevronRight,
  LuClipboardX,
  LuPlane,
} from "react-icons/lu";
import SectionCard from "@/components/ui/SectionCard";
import { useRolePermission } from "@/hooks/useRolePermission";
import type { DashboardPendingTasksDto } from "@/app/api/schemas";

type PendingTask = {
  key: string;
  label: string;
  description: string;
  value: number;
  href: string;
  icon: IconType;
  tone: string;
};

export default function PendingTasksCard({
  tasks,
  isLoading,
}: {
  tasks?: DashboardPendingTasksDto;
  isLoading: boolean;
}) {
  const studentAttendance = useRolePermission("student_attendance");
  const leaveRequests = useRolePermission("leave_requests");

  const items: PendingTask[] = [];

  if (studentAttendance.canView) {
    items.push({
      key: "student-leaves",
      label: "Student leaves",
      description: "Students on leave today",
      value: tasks?.studentLeaves ?? 0,
      href: "/attendance/students",
      icon: LuPlane,
      tone: "bg-info/10 text-info",
    });
  }

  if (leaveRequests.canView) {
    items.push({
      key: "teacher-leaves",
      label: "Teacher leaves",
      description: "Leave requests awaiting approval",
      value: tasks?.teacherLeaves ?? 0,
      href: "/leave-requests",
      icon: LuCalendarClock,
      tone: "bg-secondary/20 text-warning",
    });
  }

  if (studentAttendance.canView) {
    items.push({
      key: "attendance-not-marked",
      label: "Attendance not marked",
      description: "Classes without attendance today",
      value: tasks?.attendanceNotMarked ?? 0,
      href: "/attendance/students",
      icon: LuClipboardX,
      tone: "bg-danger/10 text-danger",
    });
  }

  if (items.length === 0) return null;

  return (
    <SectionCard title="Pending tasks" autoHeight>
      {isLoading ? (
        <p className="text-sm text-gray">Loading tasks…</p>
      ) : (
        <ul className="space-y-3">
          {items.map((item) => {
            const Icon = item.icon;
            const isDone = item.value === 0;

            return (
              <li key={item.key}>
                <Link
                  href={item.href}
                  className="group flex items-center gap-3 rounded-md border border-border p-3 transition hover:border-primary/40 hover:bg-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  <span
                    aria-hidden="true"
                    className={`flex size-10 shrink-0 items-center justify-center rounded-md ${item.tone}`}
                  >
                    <Icon size={18} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-dark">
                      {item.label}
                    </p>
                    <p className="truncate text-xs text-gray">
                      {item.description}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-extrabold tabular-nums ${
                      isDone
                        ? "bg-success/10 text-success"
                        : "bg-secondary/20 text-warning"
                    }`}
                  >
                    {item.value}
                  </span>
                  <LuChevronRight
                    size={16}
                    aria-hidden="true"
                    className="shrink-0 text-gray transition group-hover:text-primary"
                  />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </SectionCard>
  );
}
