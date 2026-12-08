"use client";

import SectionCard from "@/components/ui/SectionCard";
import { useRolePermission } from "@/hooks/useRolePermission";
import type {
  DashboardAttendanceDto,
  DashboardChartPointDto,
} from "@/app/api/schemas";

const series = [
  { key: "present", label: "Present", className: "bg-primary" },
  { key: "absent", label: "Absent", className: "bg-danger" },
  { key: "late", label: "Late", className: "bg-secondary" },
] as const;

type SeriesKey = (typeof series)[number]["key"];

function totalMarked(points: DashboardChartPointDto[]) {
  return points.reduce(
    (total, point) => total + point.present + point.absent + point.late,
    0,
  );
}

function Legend() {
  return (
    <div className="flex flex-wrap items-center gap-4">
      {series.map((item) => (
        <span key={item.key} className="flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className={`size-2.5 rounded-full ${item.className}`}
          />
          <span className="text-xs font-semibold text-gray">{item.label}</span>
        </span>
      ))}
    </div>
  );
}

function ChartPanel({
  title,
  points,
  rangeLabel,
}: {
  title: string;
  points: DashboardChartPointDto[];
  rangeLabel: string;
}) {
  const max = points.reduce(
    (highest, point) =>
      Math.max(highest, point.present, point.absent, point.late),
    0,
  );

  if (max === 0) {
    return (
      <div className="flex min-h-44 flex-col items-center justify-center text-sm text-gray">
        No attendance recorded for {rangeLabel.toLowerCase()}.
      </div>
    );
  }

  return (
    <div>
      <div className="mb-3 flex items-baseline justify-between gap-2">
        <h3 className="text-sm font-bold text-dark">{title}</h3>
        <span className="text-xs font-medium text-gray">
          {totalMarked(points).toLocaleString("en-US")} marked
        </span>
      </div>
      <div
        role="img"
        aria-label={`${title} attendance: ${points
          .map(
            (point) =>
              `${point.label} present ${point.present}, absent ${point.absent}, late ${point.late}`,
          )
          .join("; ")}`}
        className="flex h-44 items-end gap-2 border-b border-border sm:gap-3"
      >
        {points.map((point) => (
          <div
            key={point.label}
            className="flex h-full min-w-0 flex-1 flex-col justify-end"
          >
            <div className="flex h-full items-end justify-center gap-1">
              {series.map((item) => {
                const value = point[item.key as SeriesKey];
                const height = max > 0 ? Math.max(2, (value / max) * 100) : 0;

                return (
                  <span
                    key={item.key}
                    title={`${point.label} · ${item.label}: ${value}`}
                    className={`w-full max-w-2.5 rounded-t-sm ${item.className}`}
                    style={{ height: `${height}%` }}
                  />
                );
              })}
            </div>
            <span className="mt-2 truncate text-center text-xs font-medium text-gray">
              {point.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function AttendanceOverviewCard({
  attendance,
  isLoading,
}: {
  attendance?: DashboardAttendanceDto;
  isLoading: boolean;
}) {
  const studentAttendance = useRolePermission("student_attendance");
  const teacherAttendance = useRolePermission("teacher_attendance");

  const showStudent = studentAttendance.canView;
  const showTeacher = teacherAttendance.canView;

  if (!showStudent && !showTeacher) return null;

  const studentPoints = attendance?.student ?? [];
  const teacherPoints = attendance?.teacher ?? [];
  const panels = [
    showStudent
      ? { key: "student", title: "Students", points: studentPoints }
      : null,
    showTeacher
      ? { key: "teacher", title: "Teachers", points: teacherPoints }
      : null,
  ].filter((panel): panel is NonNullable<typeof panel> => panel !== null);

  const rangeLabel =
    panels[0]?.points.length === 1
      ? "Today"
      : panels[0]?.points.length === 7
        ? "This week"
        : "This month";

  return (
    <SectionCard title="Attendance overview" autoHeight>
      <div className="mb-4 -mt-2 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-gray">
          Present, absent and late across {rangeLabel.toLowerCase()}.
        </p>
        <Legend />
      </div>

      {isLoading ? (
        <p className="py-10 text-center text-sm text-gray">
          Loading attendance…
        </p>
      ) : (
        <div
          className={`grid gap-6 ${panels.length > 1 ? "md:grid-cols-2" : ""}`}
        >
          {panels.map((panel) => (
            <ChartPanel
              key={panel.key}
              title={panel.title}
              points={panel.points}
              rangeLabel={rangeLabel}
            />
          ))}
        </div>
      )}
    </SectionCard>
  );
}
