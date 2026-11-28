"use client";

import { useStorageStore } from "@/stores/storage";
import type {
  LoginResponseUserDto,
  SubscriptionSummaryDto,
} from "@/app/api/schemas";

type SchoolWithSubscription = NonNullable<LoginResponseUserDto["school"]> & {
  subscription?: SubscriptionSummaryDto | null;
};

export function useSchoolSubscription() {
  const user = useStorageStore((state) => state.values.user) as
    | LoginResponseUserDto
    | undefined;

  const school = user?.school as SchoolWithSubscription | undefined;
  const subscription = school?.subscription ?? null;

  return {
    user,
    school,
    subscription,
    modules: subscription?.modules ?? null,
  };
}