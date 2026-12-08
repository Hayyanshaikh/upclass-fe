"use client";

import Link from "next/link";
import { LuChevronRight } from "react-icons/lu";
import SectionCard from "@/components/ui/SectionCard";
import { useRolePermission } from "@/hooks/useRolePermission";
import type { DashboardTimetableLessonDto } from "@/app/api/schemas";

export default function TodayTimetableCard({
  lessons,
  isLoading,
}: {
  lessons?: DashboardTimetableLessonDto[];
  isLoading: boolean;
}) {
  const { canView } = useRolePermission("timetable");
  const rows = lessons ?? [];

  if (!canView) return null;

  return (
    <SectionCard autoHeight>
      <div className="mb-4 flex items-center justify-between gap-4">
        <h2 className="text-base font-extrabold text-dark">
          Today&apos;s timetable
        </h2>
        <Link
          href="/timetable"
          className="inline-flex items-center gap-0.5 text-sm font-semibold text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          See all
          <LuChevronRight size={16} aria-hidden="true" />
        </Link>
      </div>

      {isLoading ? (
        <p className="text-sm text-gray">Loading timetable…</p>
      ) : rows.length === 0 ? (
        <p className="text-sm text-gray">
          No timetable entries are scheduled for today.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[36rem] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-border text-xs font-semibold tracking-wide uppercase text-gray">
                <th scope="col" className="py-2 pr-4 font-semibold">
                  Time
                </th>
                <th scope="col" className="py-2 pr-4 font-semibold">
                  Class
                </th>
                <th scope="col" className="py-2 pr-4 font-semibold">
                  Subject
                </th>
                <th scope="col" className="py-2 pr-4 font-semibold">
                  Teacher
                </th>
                <th scope="col" className="py-2 font-semibold">
                  Room
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map((lesson) => (
                <tr key={lesson.id} className="align-middle">
                  <td className="py-3 pr-4">
                    <span className="inline-flex rounded-sm border border-border bg-foreground px-2 py-1 text-xs font-extrabold tabular-nums text-dark">
                      {lesson.time}
                    </span>
                  </td>
                  <td className="py-3 pr-4 font-bold text-dark">
                    {lesson.className}
                  </td>
                  <td className="py-3 pr-4 text-gray">{lesson.subject}</td>
                  <td className="py-3 pr-4 text-gray">{lesson.teacher}</td>
                  <td className="py-3 text-gray">{lesson.room ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </SectionCard>
  );
}
