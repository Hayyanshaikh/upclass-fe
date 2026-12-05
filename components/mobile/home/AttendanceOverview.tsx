"use client";

import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import timezone from "dayjs/plugin/timezone";
import MobileSection from "@/components/mobile/ui/MobileSection";
import { useTeacherAttendanceControllerFindAll } from "@/app/api/endpoints";
import { useRolePermission } from "@/hooks/useRolePermission";

dayjs.extend(utc);
dayjs.extend(timezone);

const ringRadius = 40;
const ringCircumference = 2 * Math.PI * ringRadius;

export default function AttendanceOverview() {
  const { canView } = useRolePermission("teacher_attendance");
  const today = dayjs().tz("Asia/Karachi").format("YYYY-MM-DD");
  const enabled = { query: { enabled: canView } };

  const presentQuery = useTeacherAttendanceControllerFindAll(
    { date: today, status: "PRESENT", limit: 1 },
    enabled,
  );
  const lateQuery = useTeacherAttendanceControllerFindAll(
    { date: today, status: "LATE", limit: 1 },
    enabled,
  );
  const absentQuery = useTeacherAttendanceControllerFindAll(
    { date: today, status: "ABSENT", limit: 1 },
    enabled,
  );
  const leaveQuery = useTeacherAttendanceControllerFindAll(
    { date: today, status: "LEAVE", limit: 1 },
    enabled,
  );

  if (!canView) return null;

  const present = (presentQuery.data?.total ?? 0) + (lateQuery.data?.total ?? 0);
  const absent = absentQuery.data?.total ?? 0;
  const onLeave = leaveQuery.data?.total ?? 0;
  const total = present + absent + onLeave;

  const isLoading =
    presentQuery.isLoading ||
    lateQuery.isLoading ||
    absentQuery.isLoading ||
    leaveQuery.isLoading;
  const isError =
    presentQuery.isError ||
    lateQuery.isError ||
    absentQuery.isError ||
    leaveQuery.isError;

  const percent = total > 0 ? Math.round((present / total) * 100) : 0;
  const absentPercent = total > 0 ? (absent / total) * 100 : 0;
  const leavePercent = total > 0 ? (onLeave / total) * 100 : 0;
  const presentDash = (percent / 100) * ringCircumference;

  function retry() {
    void presentQuery.refetch();
    void lateQuery.refetch();
    void absentQuery.refetch();
    void leaveQuery.refetch();
  }

  return (
    <MobileSection title="Teacher attendance" hint="Today">
      {isLoading ? (
        <p className="text-xs text-gray">Loading attendance…</p>
      ) : isError ? (
        <div className="flex items-center gap-2 text-xs text-danger">
          <span>Unable to load attendance.</span>
          <button
            type="button"
            className="font-semibold underline"
            onClick={retry}
          >
            Retry
          </button>
        </div>
      ) : total === 0 ? (
        <p className="text-xs text-gray">
          No teacher attendance has been marked today yet.
        </p>
      ) : (
        <>
          <div className="flex items-center gap-4">
            <div
              className="relative size-24 shrink-0"
              role="img"
              aria-label={`${percent}% of teachers present today`}
            >
              <svg viewBox="0 0 100 100" className="size-full -rotate-90">
                <circle
                  cx="50"
                  cy="50"
                  r={ringRadius}
                  fill="none"
                  strokeWidth="8"
                  className="stroke-border"
                />
                <circle
                  cx="50"
                  cy="50"
                  r={ringRadius}
                  fill="none"
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={`${presentDash} ${ringCircumference}`}
                  className="stroke-primary"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-xl leading-none font-extrabold tabular-nums text-dark">
                  {percent}%
                </span>
                <span className="mt-1 text-xs font-medium text-gray">
                  Present
                </span>
              </div>
            </div>

            <dl className="min-w-0 flex-1 space-y-2.5">
              <div className="flex items-center gap-2">
                <span
                  className="size-2 shrink-0 rounded-full bg-primary"
                  aria-hidden="true"
                />
                <dt className="text-xs font-semibold text-gray">Present</dt>
                <dd className="ml-auto text-sm font-extrabold tabular-nums text-dark">
                  {present.toLocaleString("en-US")}
                </dd>
              </div>
              <div className="flex items-center gap-2">
                <span
                  className="size-2 shrink-0 rounded-full bg-secondary"
                  aria-hidden="true"
                />
                <dt className="text-xs font-semibold text-gray">Absent</dt>
                <dd className="ml-auto text-sm font-extrabold tabular-nums text-dark">
                  {absent}
                </dd>
              </div>
              <div className="flex items-center gap-2">
                <span
                  className="size-2 shrink-0 rounded-full bg-light"
                  aria-hidden="true"
                />
                <dt className="text-xs font-semibold text-gray">On leave</dt>
                <dd className="ml-auto text-sm font-extrabold tabular-nums text-dark">
                  {onLeave}
                </dd>
              </div>
            </dl>
          </div>

          <svg
            viewBox="0 0 100 6"
            preserveAspectRatio="none"
            className="mt-4 h-1.5 w-full"
            aria-hidden="true"
          >
            <rect width="100" height="6" className="fill-border" />
            <rect width={percent} height="6" className="fill-primary" />
            <rect
              x={percent}
              width={absentPercent}
              height="6"
              className="fill-secondary"
            />
            <rect
              x={percent + absentPercent}
              width={leavePercent}
              height="6"
              className="fill-light"
            />
          </svg>
        </>
      )}
    </MobileSection>
  );
}
