"use client";

import MobileSection from "@/components/mobile/ui/MobileSection";
import { useRolePermission } from "@/hooks/useRolePermission";
import type {
  DashboardAttendanceDto,
  DashboardChartPointDto,
} from "@/app/api/schemas";

const series = [
  { key: "present", label: "Present", dot: "bg-primary" },
  { key: "absent", label: "Absent", dot: "bg-danger" },
  { key: "late", label: "Late", dot: "bg-secondary" },
] as const;

type SeriesKey = (typeof series)[number]["key"];

function summarise(points: DashboardChartPointDto[]) {
  return points.reduce(
    (summary, point) => ({
      present: summary.present + point.present,
      absent: summary.absent + point.absent,
      late: summary.late + point.late,
    }),
    { present: 0, absent: 0, late: 0 },
  );
}

export default function MobileSchoolAttendance({
  attendance,
  rangeLabel,
  isLoading,
}: {
  attendance?: DashboardAttendanceDto;
  rangeLabel: string;
  isLoading: boolean;
}) {
  const studentAttendance = useRolePermission("student_attendance");
  const teacherAttendance = useRolePermission("teacher_attendance");

  const panels = [
    studentAttendance.canView
      ? { key: "student", title: "Students", points: attendance?.student ?? [] }
      : null,
    teacherAttendance.canView
      ? { key: "teacher", title: "Teachers", points: attendance?.teacher ?? [] }
      : null,
  ].filter((panel): panel is NonNullable<typeof panel> => panel !== null);

  if (panels.length === 0) return null;

  const hasData = panels.some((panel) => {
    const summary = summarise(panel.points);
    return summary.present + summary.absent + summary.late > 0;
  });

  return (
    <MobileSection title="Attendance" hint={rangeLabel}>
      {isLoading ? (
        <p className="text-xs text-gray">Loading attendance…</p>
      ) : !hasData ? (
        <p className="text-xs text-gray">
          No attendance recorded for this period.
        </p>
      ) : (
        panels.map((panel, index) => {
          const summary = summarise(panel.points);
          const total = summary.present + summary.absent + summary.late;
          const percent =
            total > 0
              ? Math.round(((summary.present + summary.late) / total) * 100)
              : 0;
          const presentWidth = total > 0 ? (summary.present / total) * 100 : 0;
          const lateWidth = total > 0 ? (summary.late / total) * 100 : 0;
          const absentWidth = total > 0 ? (summary.absent / total) * 100 : 0;

          return (
            <div
              key={panel.key}
              className={
                index > 0 ? "mt-4 border-t border-border pt-4" : undefined
              }
            >
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-xs font-bold text-dark">
                  {panel.title}
                </span>
                <span className="text-xs font-semibold text-gray">
                  <span className="font-extrabold tabular-nums text-dark">
                    {percent}%
                  </span>{" "}
                  present
                </span>
              </div>

              <svg
                viewBox="0 0 100 6"
                preserveAspectRatio="none"
                className="mt-2 h-1.5 w-full"
                aria-hidden="true"
              >
                <rect width="100" height="6" className="fill-border" />
                <rect
                  width={presentWidth}
                  height="6"
                  className="fill-primary"
                />
                <rect
                  x={presentWidth}
                  width={lateWidth}
                  height="6"
                  className="fill-secondary"
                />
                <rect
                  x={presentWidth + lateWidth}
                  width={absentWidth}
                  height="6"
                  className="fill-danger"
                />
              </svg>

              <dl className="mt-2.5 grid grid-cols-3 gap-2">
                {series.map((item) => (
                  <div key={item.key} className="flex items-center gap-1.5">
                    <span
                      aria-hidden="true"
                      className={`size-2 shrink-0 rounded-full ${item.dot}`}
                    />
                    <dt className="text-[10px] font-semibold text-gray">
                      {item.label}
                    </dt>
                    <dd className="ml-auto text-xs font-extrabold tabular-nums text-dark">
                      {summary[item.key as SeriesKey].toLocaleString("en-US")}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          );
        })
      )}
    </MobileSection>
  );
}
