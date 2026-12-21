"use client";

import Link from "next/link";
import { LuChevronRight } from "react-icons/lu";
import MobileSection from "@/components/mobile/ui/MobileSection";
import { useRolePermission } from "@/hooks/useRolePermission";
import type { DashboardClassDistributionDto } from "@/app/api/schemas";

export default function MobileSchoolClasses({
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

  return (
    <MobileSection
      title="Class-wise students"
      hint={
        classes.canView ? (
          <Link
            href="/classes"
            className="inline-flex items-center gap-0.5 text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            See all
            <LuChevronRight size={14} aria-hidden="true" />
          </Link>
        ) : undefined
      }
    >
      {isLoading ? (
        <p className="text-xs text-gray">Loading distribution…</p>
      ) : rows.length === 0 ? (
        <p className="text-xs text-gray">
          No students are assigned to classes yet.
        </p>
      ) : (
        <ul className="space-y-2.5">
          {rows.map((row) => (
            <li key={row.label} className="flex items-center gap-2.5">
              <span className="w-16 shrink-0 truncate text-xs font-semibold text-gray">
                {row.label}
              </span>
              <span className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-foreground">
                <span
                  className="block h-full rounded-full bg-primary"
                  style={{
                    width: `${max > 0 ? (row.value / max) * 100 : 0}%`,
                  }}
                />
              </span>
              <span className="w-8 shrink-0 text-right text-xs font-extrabold tabular-nums text-dark">
                {row.value.toLocaleString("en-US")}
              </span>
            </li>
          ))}
        </ul>
      )}
    </MobileSection>
  );
}
