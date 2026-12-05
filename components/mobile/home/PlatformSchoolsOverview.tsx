"use client";

import Link from "next/link";
import dayjs from "dayjs";
import { LuChevronRight } from "react-icons/lu";
import StatusBadge from "@/components/ui/StatusBadge";
import MobileSection from "@/components/mobile/ui/MobileSection";
import { DISPLAY_DATE } from "@/constants/date-formats";
import { useSchoolsControllerFindAll } from "@/app/api/endpoints";
import { subscriptionStatusLabel } from "@/utils/subscription";

function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join("")
    .toUpperCase();
}

export default function PlatformSchoolsOverview() {
  const { data, isLoading, isError, refetch } = useSchoolsControllerFindAll({
    limit: 5,
    offset: 0,
  });

  const schools = data?.data ?? [];

  return (
    <MobileSection
      title="Schools & plans"
      hint={
        <Link
          href="/schools"
          className="inline-flex items-center gap-0.5 text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          See all
          <LuChevronRight size={14} aria-hidden="true" />
        </Link>
      }
    >
      {isLoading ? (
        <p className="text-xs text-gray">Loading schools…</p>
      ) : isError ? (
        <div className="flex items-center gap-2 text-xs text-danger">
          <span>Unable to load schools.</span>
          <button
            type="button"
            className="font-semibold underline"
            onClick={() => void refetch()}
          >
            Retry
          </button>
        </div>
      ) : schools.length === 0 ? (
        <p className="text-xs text-gray">No schools yet.</p>
      ) : (
        <ul className="divide-y divide-border">
          {schools.map((school) => {
            const subscription = school.subscription ?? null;

            return (
              <li
                key={school.id}
                className="flex items-center gap-3 py-3 first:pt-0 last:pb-0"
              >
                <span
                  aria-hidden="true"
                  className="flex size-10 shrink-0 items-center justify-center rounded-md bg-primary/10 text-xs font-extrabold text-primary"
                >
                  {initials(school.name)}
                </span>

                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-dark">
                    {school.name}
                  </p>
                  <p className="mt-0.5 truncate text-xs text-gray">
                    {subscription
                      ? `${subscription.planName} · ${subscriptionStatusLabel(subscription.status)} · ${dayjs(subscription.endDate).format(DISPLAY_DATE)}`
                      : "No plan assigned"}
                  </p>
                </div>

                <StatusBadge variant={school.isActive ? "success" : "neutral"}>
                  {school.isActive ? "Active" : "Inactive"}
                </StatusBadge>
              </li>
            );
          })}
        </ul>
      )}
    </MobileSection>
  );
}
