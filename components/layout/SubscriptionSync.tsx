"use client";

import { useEffect } from "react";
import { useSubscriptionsControllerMyPlan } from "@/app/api/endpoints";
import { useRolePermission } from "@/hooks/useRolePermission";
import { useStorageStore } from "@/stores/storage";
import type { LoginResponseUserDto } from "@/app/api/schemas";

export default function SubscriptionSync() {
  const user = useStorageStore((state) => state.values.user) as
    | LoginResponseUserDto
    | undefined;
  const setValue = useStorageStore((state) => state.setValue);
  const { canView } = useRolePermission("subscriptions");

  const schoolId = user?.school?.id;

  const { data } = useSubscriptionsControllerMyPlan({
    query: {
      enabled: Boolean(schoolId && canView),
      refetchOnMount: "always",
      staleTime: 0,
    },
  });

  const subscription = data?.data.subscription ?? null;

  useEffect(() => {
    if (!data || !schoolId) return;

    const current = user?.school?.subscription ?? null;

    if (JSON.stringify(current) === JSON.stringify(subscription)) return;

    setValue("user", { ...user, school: { ...user?.school, subscription } });
  }, [data, schoolId, subscription, setValue, user]);

  return null;
}