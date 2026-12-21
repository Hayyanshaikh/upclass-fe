"use client";

import Link from "next/link";
import dayjs from "dayjs";
import { LuClock, LuTriangleAlert, LuCrown } from "react-icons/lu";
import { DISPLAY_DATE } from "@/constants/date-formats";
import { ROUTE_NAMES } from "@/constants/routes";
import { useSchoolSubscription } from "@/hooks/useSchoolSubscription";
import { useRolePermission } from "@/hooks/useRolePermission";
import type { IconType } from "react-icons";
import type { SubscriptionSummaryDto } from "@/app/api/schemas";

type BannerContent = {
  tone: "info" | "warning" | "danger";
  icon: IconType;
  message: string;
  action: string;
};

const toneClasses = {
  info: "border-info/40 bg-info/10 text-info",
  warning: "border-warning/40 bg-secondary/20 text-warning",
  danger: "border-danger/40 bg-danger/10 text-danger",
};

function getBannerContent(
  subscription: SubscriptionSummaryDto,
): BannerContent | null {
  const endDate = dayjs(subscription.endDate).format(DISPLAY_DATE);

  switch (subscription.status) {
    case "TRIAL":
      return {
        tone: "info",
        icon: LuClock,
        message: `Trial plan — trial ends ${endDate}. Choose a plan to keep your modules after the trial.`,
        action: "Choose plan",
      };
    case "GRACE":
      return {
        tone: "warning",
        icon: LuClock,
        message: `Plan expired on ${endDate}. Grace period ends ${dayjs(subscription.graceEndsAt).format(DISPLAY_DATE)}. Renew now to avoid losing access.`,
        action: "Renew plan",
      };
    case "EXPIRED":
      return {
        tone: "danger",
        icon: LuTriangleAlert,
        message: `Plan expired on ${endDate}. Renew your plan to restore access to your modules.`,
        action: "Renew plan",
      };
    default:
      return null;
  }
}

export default function SubscriptionBanner() {
  const { subscription } = useSchoolSubscription();
  const { canView } = useRolePermission("subscriptions");

  if (!subscription) return null;

  const content = getBannerContent(subscription);
  if (!content) return null;

  const Icon = content.icon;

  return (
    <div
      role="status"
      className={`flex flex-wrap items-center gap-x-3 gap-y-1 border-b px-4 py-2 text-xs font-semibold sm:px-7 ${toneClasses[content.tone]}`}
    >
      <Icon size={16} aria-hidden="true" className="shrink-0" />
      <p className="min-w-0 flex-1">{content.message}</p>
      {canView && (
        <Link
          href={ROUTE_NAMES.myPlan}
          className="inline-flex items-center gap-1 underline underline-offset-2 hover:no-underline focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          <LuCrown size={14} aria-hidden="true" />
          {content.action}
        </Link>
      )}
    </div>
  );
}