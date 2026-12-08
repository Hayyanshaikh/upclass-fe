"use client";

import dayjs from "dayjs";
import type { IconType } from "react-icons";
import {
  LuCalendarClock,
  LuClipboardCheck,
  LuUserPlus,
} from "react-icons/lu";
import MobileSection from "@/components/mobile/ui/MobileSection";
import { useRolePermission } from "@/hooks/useRolePermission";
import type {
  DashboardActivityDto,
  DashboardActivityDtoType,
} from "@/app/api/schemas";

const activityMeta: Record<
  DashboardActivityDtoType,
  { icon: IconType; tone: string }
> = {
  admission: { icon: LuUserPlus, tone: "bg-info/10 text-info" },
  attendance: { icon: LuClipboardCheck, tone: "bg-primary/10 text-primary" },
  leave: { icon: LuCalendarClock, tone: "bg-secondary/20 text-warning" },
};

export default function MobileSchoolActivities({
  activities,
  isLoading,
}: {
  activities?: DashboardActivityDto[];
  isLoading: boolean;
}) {
  const students = useRolePermission("students");
  const studentAttendance = useRolePermission("student_attendance");
  const leaveRequests = useRolePermission("leave_requests");

  const visibleTypes = new Set<DashboardActivityDtoType>();

  if (students.canView) visibleTypes.add("admission");
  if (studentAttendance.canView) visibleTypes.add("attendance");
  if (leaveRequests.canView) visibleTypes.add("leave");

  if (visibleTypes.size === 0) return null;

  const rows = (activities ?? []).filter((activity) =>
    visibleTypes.has(activity.type),
  );

  return (
    <MobileSection title="Recent activity">
      {isLoading ? (
        <p className="text-xs text-gray">Loading activity…</p>
      ) : rows.length === 0 ? (
        <p className="text-xs text-gray">No recent activity to show.</p>
      ) : (
        <ul className="divide-y divide-border">
          {rows.map((activity) => {
            const meta = activityMeta[activity.type];
            const Icon = meta.icon;

            return (
              <li
                key={activity.id}
                className="flex items-start gap-3 py-3 first:pt-0 last:pb-0"
              >
                <span
                  aria-hidden="true"
                  className={`flex size-9 shrink-0 items-center justify-center rounded-sm ${meta.tone}`}
                >
                  <Icon size={16} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-dark">
                    {activity.title}
                  </p>
                  <p className="truncate text-[10px] text-gray">
                    {activity.description}
                  </p>
                </div>
                <time
                  dateTime={activity.date}
                  className="shrink-0 text-[10px] font-medium tabular-nums text-gray"
                >
                  {dayjs(activity.date).format("DD MMM")}
                </time>
              </li>
            );
          })}
        </ul>
      )}
    </MobileSection>
  );
}
