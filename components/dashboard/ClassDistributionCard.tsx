"use client";

import Link from "next/link";
import { LuChevronRight } from "react-icons/lu";
import SectionCard from "@/components/ui/SectionCard";
import { useRolePermission } from "@/hooks/useRolePermission";
import type { DashboardClassDistributionDto } from "@/app/api/schemas";

export default function ClassDistributionCard({
  data,
  isLoading,
}: {
  data?: DashboardClassDistributionDto[];
  isLoading: boolean;
}) {
  const students = useRolePermission("students");
  const classes = useRolePermission("classes");

  if (!students.canView && !classes.canView) return null;

  const rows = data ?? [];
  const max = rows.reduce((highest, row) => Math.max(highest, row.value), 0);
  const canOpenClasses = classes.canView;

  return (
    <SectionCard autoHeight>
      <div className="mb-4 flex items-center justify-between gap-4">
        <h2 className="text-base font-extrabold text-dark">
          Class-wise students
        </h2>
        {canOpenClasses && (
          <Link
            href="/classes"
            className="inline-flex items-center gap-0.5 text-sm font-semibold text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            See all
            <LuChevronRight size={16} aria-hidden="true" />
          </Link>
        )}
      </div>

      {isLoading ? (
        <p className="text-sm text-gray">Loading distribution…</p>
      ) : rows.length === 0 ? (
        <p className="text-sm text-gray">
          No students are assigned to classes yet.
        </p>
      ) : (
        <ul className="space-y-3">
          {rows.map((row) => (
            <li key={row.label} className="flex items-center gap-3">
              <span className="w-20 shrink-0 truncate text-sm font-semibold text-gray">
                {row.label}
              </span>
              <div className="h-2.5 min-w-0 flex-1 overflow-hidden rounded-full bg-foreground">
                <div
                  className="h-full rounded-full bg-primary"
                  style={{
                    width: `${max > 0 ? (row.value / max) * 100 : 0}%`,
                  }}
                />
              </div>
              <span className="w-10 shrink-0 text-right text-sm font-extrabold tabular-nums text-dark">
                {row.value.toLocaleString("en-US")}
              </span>
            </li>
          ))}
        </ul>
      )}
    </SectionCard>
  );
}
