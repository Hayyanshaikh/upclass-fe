"use client";

import Link from "next/link";
import { LuChevronRight } from "react-icons/lu";
import MobileSection from "@/components/mobile/ui/MobileSection";
import { useRolePermission } from "@/hooks/useRolePermission";
import type { DashboardTimetableLessonDto } from "@/app/api/schemas";

export default function MobileSchoolTimetable({
  lessons,
  isLoading,
}: {
  lessons?: DashboardTimetableLessonDto[];
  isLoading: boolean;
}) {
  const { canView } = useRolePermission("timetable");

  if (!canView) return null;

  const rows = lessons ?? [];

  return (
    <MobileSection
      title="Today's timetable"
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
      ) : rows.length === 0 ? (
        <p className="text-xs text-gray">
          No timetable entries are scheduled for today.
        </p>
      ) : (
        <ul className="divide-y divide-border">
          {rows.map((lesson) => (
            <li
              key={lesson.id}
              className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0"
            >
              <div className="w-14 shrink-0 rounded-sm border border-border bg-foreground py-1 text-center">
                <time className="text-xs leading-tight font-extrabold tabular-nums text-dark">
                  {lesson.time}
                </time>
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-dark">
                  {lesson.subject}
                </p>
                <p className="truncate text-[10px] text-gray">
                  {lesson.className}
                  {lesson.teacher ? ` · ${lesson.teacher}` : ""}
                </p>
              </div>
              {lesson.room && (
                <span className="shrink-0 rounded-sm border border-border px-1.5 py-0.5 text-[10px] font-semibold text-gray">
                  {lesson.room}
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
    </MobileSection>
  );
}
