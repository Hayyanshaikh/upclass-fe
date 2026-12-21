"use client";

import MobileSection from "@/components/mobile/ui/MobileSection";
import { useRolePermission } from "@/hooks/useRolePermission";
import type { PlatformGrowthPointDto } from "@/app/api/schemas";

export default function MobilePlatformGrowth({
  points,
  isLoading,
  rangeLabel,
}: {
  points?: PlatformGrowthPointDto[];
  isLoading: boolean;
  rangeLabel: string;
}) {
  const { canView } = useRolePermission("schools");

  if (!canView) return null;

  const rows = points ?? [];
  const maxRegistrations = rows.reduce(
    (highest, row) => Math.max(highest, row.registrations),
    0,
  );
  const latestTotal = rows.at(-1)?.totalSchools ?? 0;
  const newRegistrations = rows.reduce(
    (total, row) => total + row.registrations,
    0,
  );
  const hasData = rows.some((row) => row.totalSchools > 0);

  return (
    <MobileSection title="Platform growth" hint={rangeLabel}>
      {isLoading ? (
        <p className="text-xs text-gray">Loading growth…</p>
      ) : !hasData ? (
        <p className="text-xs text-gray">No schools registered yet.</p>
      ) : (
        <>
          <p className="mb-3 text-xs text-gray">
            <span className="font-bold text-dark">
              {latestTotal.toLocaleString("en-US")}
            </span>{" "}
            total schools ·{" "}
            <span className="font-bold text-primary">
              +{newRegistrations.toLocaleString("en-US")}
            </span>{" "}
            new in this period
          </p>

          <div className="flex h-28 items-end gap-1.5 border-b border-border">
            {rows.map((row) => {
              const height =
                maxRegistrations > 0
                  ? Math.max(2, (row.registrations / maxRegistrations) * 100)
                  : 2;

              return (
                <div
                  key={row.label}
                  className="flex h-full min-w-0 flex-1 items-end"
                  title={`${row.label}: ${row.registrations} new · ${row.totalSchools} total`}
                >
                  <span
                    className="w-full rounded-t-sm bg-primary"
                    style={{ height: `${height}%` }}
                  />
                </div>
              );
            })}
          </div>
          <div className="mt-1.5 flex gap-1.5">
            {rows.map((row) => (
              <span
                key={row.label}
                className="min-w-0 flex-1 truncate text-center text-[10px] font-medium text-gray"
              >
                {row.label}
              </span>
            ))}
          </div>
        </>
      )}
    </MobileSection>
  );
}
