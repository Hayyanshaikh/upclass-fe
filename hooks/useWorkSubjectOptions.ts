"use client";

import { useMemo } from "react";
import { useWorkManagementControllerSubjectOptions } from "@/app/api/endpoints";

export const useWorkSubjectOptions = () => {
  const { data, isLoading, isError } =
    useWorkManagementControllerSubjectOptions();

  const subjects = useMemo(() => data?.data ?? [], [data]);

  const options = useMemo(
    () =>
      subjects.map((subject) => ({
        label: `${subject.name} (${subject.code})`,
        value: subject.id,
      })),
    [subjects],
  );

  return {
    subjects,
    options,
    isLoading,
    isError,
  };
};
