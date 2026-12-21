"use client";

import Link from "next/link";
import type { IconType } from "react-icons";
import {
  LuCalendarClock,
  LuChevronRight,
  LuClipboardX,
  LuPlane,
} from "react-icons/lu";
import MobileSection from "@/components/mobile/ui/MobileSection";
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

export default function MobileSchoolTasks({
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
      description: "Awaiting approval",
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
    <MobileSection title="Pending tasks">
      {isLoading ? (
        <p className="text-xs text-gray">Loading tasks…</p>
      ) : (
        <ul className="divide-y divide-border">
          {items.map((item) => {
            const Icon = item.icon;
            const isDone = item.value === 0;

            return (
              <li
                key={item.key}
                className="py-3 first:pt-0 last:pb-0"
              >
                <Link
                  href={item.href}
                  className="flex items-center gap-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  <span
                    aria-hidden="true"
                    className={`flex size-9 shrink-0 items-center justify-center rounded-sm ${item.tone}`}
                  >
                    <Icon size={16} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-bold text-dark">
                      {item.label}
                    </p>
                    <p className="truncate text-[10px] text-gray">
                      {item.description}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-extrabold tabular-nums ${
                      isDone
                        ? "bg-success/10 text-success"
                        : "bg-secondary/20 text-warning"
                    }`}
                  >
                    {item.value}
                  </span>
                  <LuChevronRight
                    size={14}
                    aria-hidden="true"
                    className="shrink-0 text-gray"
                  />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </MobileSection>
  );
}
