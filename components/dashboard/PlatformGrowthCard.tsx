"use client";

import SectionCard from "@/components/ui/SectionCard";
import { useRolePermission } from "@/hooks/useRolePermission";
import type { PlatformGrowthPointDto } from "@/app/api/schemas";

export default function PlatformGrowthCard({
  points,
  isLoading,
}: {
  points?: PlatformGrowthPointDto[];
  isLoading: boolean;
}) {
  const { canView } = useRolePermission("schools");

  if (!canView) return null;

  const rows = points ?? [];
  const maxRegistrations = rows.reduce(
    (highest, row) => Math.max(highest, row.registrations),
    0,
  );
  const maxTotal = rows.reduce(
    (highest, row) => Math.max(highest, row.totalSchools),
    0,
  );
  const hasData = rows.some((row) => row.totalSchools > 0);
  const linePoints = rows
    .map((row, index) => {
      const x = rows.length === 1 ? 50 : (index / (rows.length - 1)) * 100;
      const y = maxTotal > 0 ? 100 - (row.totalSchools / maxTotal) * 100 : 100;

      return `${x},${y}`;
    })
    .join(" ");

  return (
    <SectionCard title="Platform growth" autoHeight>
      <div className="mb-4 -mt-2 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-gray">
          New school registrations with cumulative platform size.
        </p>
        <div className="flex flex-wrap items-center gap-4">
          <span className="flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="size-2.5 rounded-sm bg-primary"
            />
            <span className="text-xs font-semibold text-gray">
              Registrations
            </span>
          </span>
          <span className="flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="h-0.5 w-4 rounded-full bg-secondary"
            />
            <span className="text-xs font-semibold text-gray">
              Total schools
            </span>
          </span>
        </div>
      </div>

      {isLoading ? (
        <p className="py-16 text-center text-sm text-gray">Loading growth…</p>
      ) : !hasData ? (
        <p className="py-16 text-center text-sm text-gray">
          No schools registered yet.
        </p>
      ) : (
        <>
          <div className="relative flex h-48 items-end gap-2 border-b border-border">
            {rows.map((row) => {
              const height =
                maxRegistrations > 0
                  ? Math.max(1.5, (row.registrations / maxRegistrations) * 100)
                  : 1.5;

              return (
                <div
                  key={row.label}
                  className="flex h-full min-w-0 flex-1 items-end justify-center"
                  title={`${row.label}: ${row.registrations} new · ${row.totalSchools} total`}
                >
                  <span
                    className="w-full max-w-12 rounded-t-sm bg-primary/80 transition hover:bg-primary"
                    style={{ height: `${height}%` }}
                  />
                </div>
              );
            })}
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 h-full w-full"
            >
              <polyline
                points={linePoints}
                fill="none"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray="4 3"
                vectorEffect="non-scaling-stroke"
                className="stroke-secondary"
              />
            </svg>
          </div>
          <div className="mt-2 flex gap-2">
            {rows.map((row) => (
              <span
                key={row.label}
                className="min-w-0 flex-1 truncate text-center text-xs font-medium text-gray"
              >
                {row.label}
              </span>
            ))}
          </div>
        </>
      )}
    </SectionCard>
  );
}
