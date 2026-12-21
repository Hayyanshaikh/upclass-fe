"use client";

import { usePathname } from "next/navigation";
import { LuLock, LuLockKeyhole } from "react-icons/lu";
import ErrorScreen from "@/components/shared/ErrorScreen";
import SectionCard from "@/components/ui/SectionCard";
import { menuItems } from "@/constants/menu";
import { ROUTE_NAMES } from "@/constants/routes";
import { useSchoolSubscription } from "@/hooks/useSchoolSubscription";
import { useRolePermission } from "@/hooks/useRolePermission";
import type { ReactNode } from "react";

const moduleRoutes: { prefix: string; moduleKey: string }[] = [
  { prefix: "/attendance/students", moduleKey: "student_attendance" },
  { prefix: "/attendance/teachers", moduleKey: "teacher_attendance" },
  { prefix: "/mark-attendance", moduleKey: "mark_attendance" },
  { prefix: "/timetable", moduleKey: "timetable" },
  { prefix: "/exams", moduleKey: "exams_results" },
  { prefix: "/fees", moduleKey: "fees" },
  { prefix: "/fee-structure", moduleKey: "fee_structure" },
  { prefix: "/notices", moduleKey: "notices" },
  { prefix: "/leave-requests", moduleKey: "leave_requests" },
  { prefix: "/teacher-leaves", moduleKey: "teacher_leaves" },
];

function matchedModuleKey(pathname: string) {
  return moduleRoutes.find(
    (route) =>
      pathname === route.prefix || pathname.startsWith(`${route.prefix}/`),
  )?.moduleKey;
}

export default function ModuleGuard({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { user, school, modules } = useSchoolSubscription();
  const { canView } = useRolePermission("subscriptions");

  if (!school?.id) return <>{children}</>;

  const moduleKey = matchedModuleKey(pathname);
  if (!moduleKey) return <>{children}</>;

  const item = menuItems.find((entry) => entry.moduleKey === moduleKey);
  const label = item?.label ?? "This module";

  const hasModule = modules?.includes(moduleKey) ?? false;

  if (!hasModule) {
    return (
      <ErrorScreen
        code={403}
        title="Not included in your plan"
        description={`${label} is not part of your current subscription. Contact your administrator or upgrade the plan to unlock it.`}
        icon={<LuLockKeyhole size={42} />}
        actionLabel={canView ? "View my plan" : "Go back"}
        actionHref={canView ? ROUTE_NAMES.myPlan : undefined}
      />
    );
  }

  const permissionKeys =
    user?.role?.permissions?.map((permission) => permission.key) ?? [];
  const hasPermission = item ? permissionKeys.includes(item.permission) : true;

  if (hasPermission) return <>{children}</>;

  return (
    <div className="flex min-h-full items-center justify-center">
      <SectionCard autoHeight className="max-w-md text-center">
        <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-secondary/20 text-warning">
          <LuLock size={22} aria-hidden="true" />
        </span>
        <h2 className="mt-4 text-lg font-extrabold text-dark">
          No access for your role
        </h2>
        <p className="mt-1 text-sm text-gray">
          Your role does not have permission to open {label}. Ask your school
          administrator to grant access.
        </p>
      </SectionCard>
    </div>
  );
}