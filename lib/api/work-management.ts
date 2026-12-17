import { isAxiosError } from "axios";
import dayjs from "dayjs";
import type { UploadFile } from "antd/es/upload/interface";
import { DISPLAY_DATE } from "@/constants/date-formats";

export type WorkEntryTypeValue = "CLASS_WORK" | "HOMEWORK" | "DAILY_DIARY";
export type WorkTabKey = "class-work" | "homework" | "daily-diary";
export type WorkEntryStatusValue = "DRAFT" | "PUBLISHED";

export type WorkSubjectDetails = {
  id: string;
  name: string;
  code: string;
  type: "THEORY" | "PRACTICAL" | "LAB" | "MIXED";
  status: "ACTIVE" | "INACTIVE";
  hasPractical: boolean;
  defaultTotalMarks: number;
  defaultPassingMarks: number;
};

export const GENERAL_SUBJECT_KEY = "__general__";

export type WorkEntrySubjectFormValues = {
  title?: string;
  chapter?: string;
  description?: string;
  bookPage?: string;
  exercise?: string;
  attachment?: UploadFile[];
};

export type WorkEntryFormValues = {
  date?: string;
  classSectionId?: string;
  subjectIds?: string[];
  details?: Record<string, WorkEntrySubjectFormValues>;
};

export const workTypeTabs: {
  key: WorkTabKey;
  type: WorkEntryTypeValue;
  label: string;
  description: string;
}[] = [
  {
    key: "class-work",
    type: "CLASS_WORK",
    label: "Class Work",
    description: "Work completed in class for each subject.",
  },
  {
    key: "homework",
    type: "HOMEWORK",
    label: "Homework",
    description: "Homework assigned to students for each subject.",
  },
  {
    key: "daily-diary",
    type: "DAILY_DIARY",
    label: "Daily Diary",
    description: "Daily diary notes for the class.",
  },
];

export const workEntryTypeLabels: Record<WorkEntryTypeValue, string> = {
  CLASS_WORK: "Class work",
  HOMEWORK: "Homework",
  DAILY_DIARY: "Daily diary",
};

export const workEntryTypeVariants = {
  CLASS_WORK: "info",
  HOMEWORK: "warning",
  DAILY_DIARY: "success",
} as const;

export const workEntryStatusLabels: Record<WorkEntryStatusValue, string> = {
  DRAFT: "Draft",
  PUBLISHED: "Published",
};

export const workEntryStatusVariants = {
  DRAFT: "warning",
  PUBLISHED: "success",
} as const;

export const workEntryStatusOptions: {
  label: string;
  value: WorkEntryStatusValue;
}[] = [
  { label: workEntryStatusLabels.PUBLISHED, value: "PUBLISHED" },
  { label: workEntryStatusLabels.DRAFT, value: "DRAFT" },
];

export function getWorkTab(key: string | null | undefined) {
  return workTypeTabs.find((tab) => tab.key === key) ?? workTypeTabs[0];
}

export function getWorkTabByType(type: WorkEntryTypeValue) {
  return workTypeTabs.find((tab) => tab.type === type) ?? workTypeTabs[0];
}

export function getWorkTypeFromParam(
  value: string | null | undefined,
): WorkEntryTypeValue {
  const byType = workTypeTabs.find((tab) => tab.type === value);
  if (byType) return byType.type;
  const byKey = workTypeTabs.find((tab) => tab.key === value);
  return byKey?.type ?? workTypeTabs[0].type;
}

export function toDateOnly(value?: string | null) {
  if (!value) return undefined;
  const datePart = value.slice(0, 10);
  if (/^\d{4}-\d{2}-\d{2}$/.test(datePart)) return datePart;
  const parsed = dayjs(value);
  return parsed.isValid() ? parsed.format("YYYY-MM-DD") : undefined;
}

export function formatWorkDate(value?: string | null) {
  const dateOnly = toDateOnly(value);
  return dateOnly ? dayjs(dateOnly).format(DISPLAY_DATE) : "—";
}

export function formatWorkTeacherName(
  teacher?: { firstName: string; lastName?: string | null } | null,
) {
  if (!teacher) return "—";
  return `${teacher.firstName} ${teacher.lastName ?? ""}`.trim();
}

export function getWorkSubjectRowKey(subjectId: string | null | undefined) {
  return subjectId ?? GENERAL_SUBJECT_KEY;
}

export function isWorkSubjectRowComplete(details?: {
  title?: string;
  description?: string;
} | null) {
  return Boolean(details?.title?.trim() && details?.description?.trim());
}

export function formatWorkSubjectName(
  name?: string | null,
  code?: string | null,
) {
  if (!name) return "General";
  return code ? `${name} (${code})` : name;
}

export function getWorkEntryTitle(
  subjects?: { title?: string | null }[] | null,
) {
  const title = subjects?.find((subject) => subject.title?.trim())?.title;
  return title?.trim() || "Untitled";
}

export function countWorkEntryAttachments(
  subjects?: { attachments?: { id?: string }[] }[] | null,
) {
  return (subjects ?? []).reduce(
    (count, subject) => count + (subject.attachments?.length ?? 0),
    0,
  );
}

export function formatWorkSubjects(
  subjects?: { subjectName?: string | null }[] | null,
) {
  const names = (subjects ?? [])
    .map((subject) => subject.subjectName)
    .filter((name): name is string => Boolean(name));
  return names.length ? names.join(", ") : "General";
}

export function isWorkingDayValue(
  date: string | null | undefined,
  workingDays: string[],
) {
  if (!date || !workingDays.length) return true;
  const allowed = new Set(workingDays.map((day) => day.toUpperCase()));
  return allowed.has(dayjs(date).format("dddd").toUpperCase());
}

export function nextWorkingDate(
  from: string | dayjs.Dayjs,
  workingDays: string[],
) {
  const start = typeof from === "string" ? dayjs(from) : from;
  if (!workingDays.length) return start.format("YYYY-MM-DD");
  const allowed = new Set(workingDays.map((day) => day.toUpperCase()));
  let cursor = start;
  for (let step = 0; step < 14; step += 1) {
    if (allowed.has(cursor.format("dddd").toUpperCase())) {
      return cursor.format("YYYY-MM-DD");
    }
    cursor = cursor.add(1, "day");
  }
  return start.format("YYYY-MM-DD");
}

export function getWorkEntryErrorMessage(error: unknown, fallback: string) {
  if (isAxiosError(error)) {
    const body = error.response?.data as
      | { message?: string | string[]; data?: { errors?: string[] } }
      | undefined;
    const message = body?.data?.errors?.[0] ?? body?.message;

    if (Array.isArray(message)) return message[0] ?? fallback;
    return message ?? fallback;
  }

  return error instanceof Error ? error.message : fallback;
}
