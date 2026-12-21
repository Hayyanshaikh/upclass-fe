import { useSchoolsControllerFindOne } from "@/app/api/endpoints";

export function useSchoolHours(schoolId: string) {
  const { data, isLoading } = useSchoolsControllerFindOne(schoolId, {
    query: {
      enabled: !!schoolId,
      staleTime: 0,
    },
  });

  const school = data?.data;

  return {
    openingTime: school?.openingTime ?? null,
    closingTime: school?.closingTime ?? null,
    isLoading,
  };
}
