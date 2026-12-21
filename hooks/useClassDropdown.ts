"use client";

import {
  useClassesControllerLookup,
  useTimetableControllerFindClassSections,
} from "@/app/api/endpoints";
import { useMemo } from "react";

type ClassDropdownOption = {
  label: string;
  value: string;
  classId?: string;
};

export const useClassDropdown = (withSection = false) => {
  const lookupQuery = useClassesControllerLookup({
    query: { enabled: !withSection },
  });
  const classSectionsQuery = useTimetableControllerFindClassSections({
    query: { enabled: withSection },
  });

  const options = useMemo<ClassDropdownOption[]>(() => {
    if (withSection) {
      return (classSectionsQuery.data?.data ?? []).map((item) => ({
        label: item.name,
        value: item.id,
        classId: item.classId,
      }));
    }
    return (lookupQuery.data?.data ?? []).map((item) => ({
      label: item.name,
      value: item.id,
    }));
  }, [withSection, classSectionsQuery.data, lookupQuery.data]);

  const activeQuery = withSection ? classSectionsQuery : lookupQuery;

  return {
    options,
    isLoading: activeQuery.isLoading,
    isError: activeQuery.isError,
  };
};
