"use client";

import {
  useClassesControllerFindAll,
  useClassesControllerLookup,
} from "@/app/api/endpoints";
import type { ClassesListResponse } from "@/types/class-management";
import { useMemo } from "react";

const withClassPrefix = (name: string) =>
  /^class\b/i.test(name.trim()) ? name.trim() : `Class ${name.trim()}`;

type ClassDropdownOption = {
  label: string;
  value: string;
  classId?: string;
};

export const useClassDropdown = (withSection = false) => {
  const lookupQuery = useClassesControllerLookup({
    query: { enabled: !withSection },
  });
  const findAllQuery = useClassesControllerFindAll<ClassesListResponse>(
    { limit: 1000 },
    { query: { enabled: withSection } },
  );

  const options = useMemo<ClassDropdownOption[]>(() => {
    if (withSection) {
      return (findAllQuery.data?.data ?? []).flatMap((item) =>
        item.sections.map((section) => ({
          label: `${withClassPrefix(item.name)}-${section.section.name}`,
          value: section.id,
          classId: item.id,
        })),
      );
    }
    return (lookupQuery.data?.data ?? []).map((item) => ({
      label: item.name,
      value: item.id,
    }));
  }, [withSection, findAllQuery.data, lookupQuery.data]);

  const activeQuery = withSection ? findAllQuery : lookupQuery;

  return {
    options,
    isLoading: activeQuery.isLoading,
    isError: activeQuery.isError,
  };
};
