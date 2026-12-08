"use client";

import { useUserControllerGetProfileDetails } from "@/app/api/endpoints";
import type { LoginResponseUserDto } from "@/app/api/schemas";
import { useStorageStore } from "@/stores/storage";

export function useProfileImage() {
  const user = useStorageStore((state) => state.values.user) as
    | LoginResponseUserDto
    | undefined;
  const isTeacher = user?.role?.slug === "teacher";

  const { data: details } = useUserControllerGetProfileDetails({
    query: { enabled: isTeacher },
  });
  const teacherImage = isTeacher ? (details?.data?.imageUrl ?? null) : null;

  return teacherImage ?? user?.imageUrl ?? null;
}
