"use client";

import PlatformDashboard from "@/components/dashboard/PlatformDashboard";
import SchoolDashboard from "@/components/dashboard/SchoolDashboard";
import { useStorageStore } from "@/stores/storage";
import type { LoginResponseUserDto } from "@/app/api/schemas";

export default function DashboardHome() {
  const user = useStorageStore((state) => state.values.user) as
    | LoginResponseUserDto
    | undefined;

  const isPlatformUser = !user?.school?.id;

  return isPlatformUser ? <PlatformDashboard /> : <SchoolDashboard />;
}
