"use client";

import Link from "next/link";
import { LuChevronRight, LuPackage } from "react-icons/lu";
import StatusBadge from "@/components/ui/StatusBadge";
import MobileSection from "@/components/mobile/ui/MobileSection";
import { billingCycleLabels } from "@/constants/plans";
import { usePlansControllerFindAll } from "@/app/api/endpoints";

export default function PlatformPlanUsage() {
  const { data, isLoading, isError, refetch } = usePlansControllerFindAll({
    limit: 10,
    offset: 0,
  });

  const plans = data?.data ?? [];

  return (
    <MobileSection
      title="Plan usage"
      hint={
        <Link
          href="/plans"
          className="inline-flex items-center gap-0.5 text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          See all
          <LuChevronRight size={14} aria-hidden="true" />
        </Link>
      }
    >
      {isLoading ? (
        <p className="text-xs text-gray">Loading plans…</p>
      ) : isError ? (
        <div className="flex items-center gap-2 text-xs text-danger">
          <span>Unable to load plans.</span>
          <button
            type="button"
            className="font-semibold underline"
            onClick={() => void refetch()}
          >
            Retry
          </button>
        </div>
      ) : plans.length === 0 ? (
        <p className="text-xs text-gray">No plans yet.</p>
      ) : (
        <ul className="divide-y divide-border">
          {plans.map((plan) => (
            <li
              key={plan.id}
              className="flex items-center gap-3 py-3 first:pt-0 last:pb-0"
            >
              <span
                aria-hidden="true"
                className="flex size-10 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary"
              >
                <LuPackage size={18} />
              </span>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="truncate text-sm font-semibold text-dark">
                    {plan.name}
                  </p>
                  {!plan.isActive && (
                    <StatusBadge variant="neutral">Inactive</StatusBadge>
                  )}
                </div>
                <p className="mt-0.5 truncate text-xs text-gray">
                  Rs. {plan.price.toLocaleString("en-PK")} ·{" "}
                  {billingCycleLabels[plan.billingCycle] ?? plan.billingCycle}
                </p>
              </div>

              <div className="shrink-0 text-right">
                <p className="text-sm font-extrabold tabular-nums text-dark">
                  {plan.schoolsCount}
                </p>
                <p className="text-xs text-gray">
                  {plan.schoolsCount === 1 ? "school" : "schools"}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </MobileSection>
  );
}
