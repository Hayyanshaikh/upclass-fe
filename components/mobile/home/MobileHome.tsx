"use client";

import MobilePlatformDashboard from "@/components/mobile/dashboard/MobilePlatformDashboard";
import MobileSchoolDashboard from "@/components/mobile/dashboard/MobileSchoolDashboard";
import { useStorageStore } from "@/stores/storage";
import type { LoginResponseUserDto } from "@/app/api/schemas";

export default function MobileHome() {
  const user = useStorageStore((state) => state.values.user) as
    | LoginResponseUserDto
    | undefined;

  const isPlatformUser = !user?.school?.id;

  return (
    <div className="flex flex-col gap-4">
      <h1 className="sr-only">Dashboard</h1>
      {isPlatformUser ? <MobilePlatformDashboard /> : <MobileSchoolDashboard />}
    </div>
  );
}
