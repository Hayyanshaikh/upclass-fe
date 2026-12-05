"use client";

import Link from "next/link";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import timezone from "dayjs/plugin/timezone";
import { LuChevronRight } from "react-icons/lu";
import StatusBadge from "@/components/ui/StatusBadge";
import MobileSection from "@/components/mobile/ui/MobileSection";
import {
  usePeriodsControllerFindAll,
  useSubjectsControllerLookup,
  useTimetableControllerFindAll,
  useTimetableControllerFindClassSections,
} from "@/app/api/endpoints";
import { PeriodsControllerFindAllStatus } from "@/app/api/schemas";
import { useAcademicTermDropdown } from "@/hooks/useAcademicTermDropdown";
import { useRolePermission } from "@/hooks/useRolePermission";

dayjs.extend(utc);
dayjs.extend(timezone);

const MAX_LESSONS = 5;

const statusVariants = {
  Ongoing: "warning",
  Next: "neutral",
} as const;

export default function UpcomingTimetable() {
  const { canView } = useRolePermission("timetable");
  const { options: termOptions, isLoading: isTermsLoading } =
    useAcademicTermDropdown();
  const academicTermId = termOptions[0]?.value;
  const entriesEnabled = canView && Boolean(academicTermId);

  const entriesQuery = useTimetableControllerFindAll(
    { academicTermId },
    { query: { enabled: entriesEnabled } },
  );
  const periodsQuery = usePeriodsControllerFindAll(
    { status: PeriodsControllerFindAllStatus.ACTIVE, limit: 100 },
    { query: { enabled: canView } },
  );
  const subjectsQuery = useSubjectsControllerLookup({
    query: { enabled: canView },
  });
  const classSectionsQuery = useTimetableControllerFindClassSections({
    query: { enabled: canView },
  });

  if (!canView) return null;

  const now = dayjs().tz("Asia/Karachi");
  const currentTime = now.format("HH:mm");
  const today = now.format("dddd").toUpperCase();

  const entries = entriesQuery.data?.data ?? [];
  const periods = periodsQuery.data?.data ?? [];
  const subjects = subjectsQuery.data?.data ?? [];
  const classSections = classSectionsQuery.data?.data ?? [];

  const lessons = entries
    .flatMap((entry) => {
      if (entry.day !== today) return [];

      const period = periods.find((item) => item.id === entry.periodId);
      if (!period || currentTime > period.endTime) return [];

      return [
        {
          id: entry.id,
          time: period.startTime,
          subject:
            subjects.find((item) => item.id === entry.subjectId)?.name ??
            "Subject",
          className:
            classSections.find((item) => item.id === entry.classSectionId)
              ?.name ?? "Class",
          status:
            currentTime >= period.startTime
              ? ("Ongoing" as const)
              : ("Next" as const),
          sortOrder: period.sortOrder,
        },
      ];
    })
    .sort((first, second) => first.sortOrder - second.sortOrder);

  const upcoming = lessons.slice(0, MAX_LESSONS);

  const isLoading =
    isTermsLoading ||
    entriesQuery.isLoading ||
    periodsQuery.isLoading ||
    subjectsQuery.isLoading ||
    classSectionsQuery.isLoading;
  const isError =
    entriesQuery.isError ||
    periodsQuery.isError ||
    subjectsQuery.isError ||
    classSectionsQuery.isError;

  function retry() {
    void entriesQuery.refetch();
    void periodsQuery.refetch();
    void subjectsQuery.refetch();
    void classSectionsQuery.refetch();
  }

  return (
    <MobileSection
      title="Upcoming timetable"
      hint={
        <Link
          href="/timetable"
          className="inline-flex items-center gap-0.5 text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          See all
          <LuChevronRight size={14} aria-hidden="true" />
        </Link>
      }
    >
      {isLoading ? (
        <p className="text-xs text-gray">Loading timetable…</p>
      ) : isError ? (
        <div className="flex items-center gap-2 text-xs text-danger">
          <span>Unable to load timetable.</span>
          <button
            type="button"
            className="font-semibold underline"
            onClick={retry}
          >
            Retry
          </button>
        </div>
      ) : !academicTermId ? (
        <p className="text-xs text-gray">No academic terms are configured yet.</p>
      ) : upcoming.length === 0 ? (
        <p className="text-xs text-gray">No upcoming periods today.</p>
      ) : (
        <ul className="divide-y divide-border">
          {upcoming.map((lesson) => (
            <li
              key={lesson.id}
              className="flex items-center gap-3 py-3 first:pt-0 last:pb-0"
            >
              <div className="w-16 shrink-0 rounded-sm border border-border bg-foreground py-1.5 text-center">
                <time className="text-sm leading-tight font-extrabold tabular-nums text-dark">
                  {lesson.time}
                </time>
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-dark">
                  {lesson.subject}
                </p>
                <p className="truncate text-xs text-gray">{lesson.className}</p>
              </div>
              <StatusBadge variant={statusVariants[lesson.status]}>
                {lesson.status}
              </StatusBadge>
            </li>
          ))}
        </ul>
      )}
    </MobileSection>
  );
}
