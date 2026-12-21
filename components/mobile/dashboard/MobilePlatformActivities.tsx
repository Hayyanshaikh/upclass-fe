"use client";

import dayjs from "dayjs";
import type { IconType } from "react-icons";
import {
  LuCircleCheck,
  LuInbox,
  LuPackage,
  LuUserCog,
} from "react-icons/lu";
import MobileSection from "@/components/mobile/ui/MobileSection";
import { useRolePermission } from "@/hooks/useRolePermission";
import type {
  PlatformActivityDto,
  PlatformActivityDtoType,
} from "@/app/api/schemas";

const activityMeta: Record<
  PlatformActivityDtoType,
  { icon: IconType; tone: string }
> = {
  request: { icon: LuInbox, tone: "bg-secondary/20 text-warning" },
  approval: { icon: LuCircleCheck, tone: "bg-success/10 text-success" },
  plan: { icon: LuPackage, tone: "bg-info/10 text-info" },
  user: { icon: LuUserCog, tone: "bg-info/10 text-info" },
};

export default function MobilePlatformActivities({
  activities,
  isLoading,
}: {
  activities?: PlatformActivityDto[];
  isLoading: boolean;
}) {
  const subscriptions = useRolePermission("subscriptions");
  const plans = useRolePermission("plans");
  const users = useRolePermission("users");

  const visibleTypes = new Set<PlatformActivityDtoType>();

  if (subscriptions.canView) {
    visibleTypes.add("request");
    visibleTypes.add("approval");
  }
  if (plans.canView) visibleTypes.add("plan");
  if (users.canView) visibleTypes.add("user");

  if (visibleTypes.size === 0) return null;

  const rows = (activities ?? []).filter((activity) =>
    visibleTypes.has(activity.type),
  );

  return (
    <MobileSection title="Recent activity">
      {isLoading ? (
        <p className="text-xs text-gray">Loading activity…</p>
      ) : rows.length === 0 ? (
        <p className="text-xs text-gray">No recent platform activity.</p>
      ) : (
        <ul className="divide-y divide-border">
          {rows.map((activity) => {
            const meta = activityMeta[activity.type];
            const Icon = meta.icon;

            return (
              <li
                key={activity.id}
                className="flex items-start gap-3 py-3 first:pt-0 last:pb-0"
              >
                <span
                  aria-hidden="true"
                  className={`flex size-9 shrink-0 items-center justify-center rounded-sm ${meta.tone}`}
                >
                  <Icon size={16} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-dark">
                    {activity.title}
                  </p>
                  <p className="truncate text-[10px] text-gray">
                    {activity.description}
                  </p>
                </div>
                <time
                  dateTime={activity.date}
                  className="shrink-0 text-[10px] font-medium tabular-nums text-gray"
                >
                  {dayjs(activity.date).format("DD MMM")}
                </time>
              </li>
            );
          })}
        </ul>
      )}
    </MobileSection>
  );
}
