import type { TableAction } from "@/types/table-toolbar";

export const resultsResultOptions = [
  { label: "Any", value: "any" },
  { label: "Pass", value: "Pass" },
  { label: "Fail", value: "Fail" },
];

export const resultsSortOptions = [
  { label: "Rank", value: "rank" },
  { label: "Percentage", value: "percentage" },
  { label: "Student name", value: "name" },
];

export const resultsHeaderActions: TableAction[] = [
  { label: "Export CSV", variant: "secondary" },
  { label: "Print all cards", variant: "secondary" },
  { label: "Publish results" },
];
