import type { TableAction } from "@/types/table-toolbar";

export const examStatusVariants = {
  Scheduled: "info",
  Ongoing: "warning",
  "Marks pending": "warning",
  Completed: "neutral",
  "Results published": "success",
} as const;

export const examTypeOptions = [
  { label: "Mid-term", value: "Mid-term" },
  { label: "Monthly test", value: "Monthly test" },
  { label: "Quiz", value: "Quiz" },
  { label: "Practical", value: "Practical" },
  { label: "Unit test", value: "Unit test" },
];

export const examStatusOptions = [
  { label: "Scheduled", value: "Scheduled" },
  { label: "Ongoing", value: "Ongoing" },
  { label: "Marks pending", value: "Marks pending" },
  { label: "Completed", value: "Completed" },
  { label: "Results published", value: "Results published" },
];

export const examToolbarActions: TableAction[] = [
  { label: "Results", variant: "secondary" },
  { label: "Export CSV", variant: "secondary" },
  { label: "Create exam" },
];
