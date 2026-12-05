"use client";

import {
  LuCircleCheck,
  LuInbox,
  LuLayoutGrid,
  LuSchool,
  LuUserRound,
  LuUsers,
} from "react-icons/lu";
import MetricTile from "@/components/mobile/ui/MetricTile";
import {
  useClassesControllerLookup,
  useSchoolsControllerFindAll,
  useStudentsControllerFindAll,
  useSubscriptionsControllerListRequests,
  useTeachersControllerLookup,
} from "@/app/api/endpoints";
import { useStorageStore } from "@/stores/storage";
import type { LoginResponseUserDto } from "@/app/api/schemas";
import type { MobileMetric } from "@/types/mobile-dashboard";

function formatCount(total: number | undefined) {
  return total === undefined ? "—" : total.toLocaleString("en-US");
}

export default function HomeStats() {
  const user = useStorageStore((state) => state.values.user) as
    | LoginResponseUserDto
    | undefined;

  const isPlatformUser = !user?.school?.id;
  const permissionKeys =
    user?.role?.permissions?.map((permission) => permission.key) ?? [];

  const canSeeStudents = permissionKeys.includes("students.view");
  const canSeeTeachers = permissionKeys.includes("teachers.lookup");
  const canSeeClasses = permissionKeys.includes("classes.lookup");

  const { data: schools } = useSchoolsControllerFindAll(
    { limit: 1 },
    { query: { enabled: isPlatformUser } },
  );
  const { data: activeSchools } = useSchoolsControllerFindAll(
    { limit: 1, status: "active" },
    { query: { enabled: isPlatformUser } },
  );
  const { data: pendingRequests } = useSubscriptionsControllerListRequests(
    { limit: 1, status: "PENDING" },
    { query: { enabled: isPlatformUser } },
  );

  const { data: students } = useStudentsControllerFindAll(
    { limit: 1 },
    { query: { enabled: !isPlatformUser && canSeeStudents } },
  );
  const { data: teachers } = useTeachersControllerLookup({
    query: { enabled: !isPlatformUser && canSeeTeachers },
  });
  const { data: classes } = useClassesControllerLookup({
    query: { enabled: !isPlatformUser && canSeeClasses },
  });

  const platformMetrics: MobileMetric[] = [
    {
      label: "Schools",
      value: formatCount(schools?.total),
      icon: LuSchool,
      tone: "primary",
    },
    {
      label: "Active schools",
      value: formatCount(activeSchools?.total),
      icon: LuCircleCheck,
      tone: "success",
    },
    {
      label: "Pending req.",
      value: formatCount(pendingRequests?.total),
      icon: LuInbox,
      tone: "warning",
    },
  ];

  const schoolMetrics: MobileMetric[] = [];
  if (canSeeStudents) {
    schoolMetrics.push({
      label: "Students",
      value: formatCount(students?.total),
      icon: LuUsers,
      tone: "primary",
    });
  }
  if (canSeeTeachers) {
    schoolMetrics.push({
      label: "Teachers",
      value: formatCount(teachers?.total),
      icon: LuUserRound,
      tone: "info",
    });
  }
  if (canSeeClasses) {
    schoolMetrics.push({
      label: "Classes",
      value: formatCount(classes?.total),
      icon: LuLayoutGrid,
      tone: "success",
    });
  }

  const metrics = isPlatformUser ? platformMetrics : schoolMetrics;

  return (
    <section
      aria-label={isPlatformUser ? "Platform overview" : "School overview"}
      className="grid grid-cols-3 gap-2"
    >
      {metrics.map((metric) => (
        <MetricTile key={metric.label} {...metric} />
      ))}
    </section>
  );
}
