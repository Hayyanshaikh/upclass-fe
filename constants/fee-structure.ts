import type { SelectOption } from "@/types/select";
import type { FeeHeadInputDto } from "@/app/api/schemas";

export const defaultFeeHeads: FeeHeadInputDto[] = [
  { name: "Tuition fee", amount: 0, billingType: "Monthly" },
  { name: "Exam fee", amount: 0, billingType: "Monthly" },
  { name: "Lab fee", amount: 0, billingType: "Monthly" },
  { name: "Sports fee", amount: 0, billingType: "Monthly" },
];

export const feeHeadBillingTypeOptions: SelectOption[] = [
  { label: "Monthly", value: "Monthly" },
  { label: "Yearly", value: "Yearly" },
  { label: "One-time", value: "One-time" },
];

export const FEE_MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

export const feeHeadMonthOptions: SelectOption[] = FEE_MONTH_NAMES.map(
  (label, index) => ({ label, value: String(index + 1) }),
);

export function feeMonthName(month: number | null | undefined) {
  return month ? (FEE_MONTH_NAMES[month - 1] ?? null) : null;
}

export function feeHeadTypeLabel(heads: { billingType: string }[]) {
  const types = Array.from(new Set(heads.map((head) => head.billingType)));
  return types.length ? types.join(" + ") : "No fee heads";
}

export const feeStructureStatusOptions: SelectOption[] = [
  { label: "Active", value: "Active" },
  { label: "Inactive", value: "Inactive" },
];

export const feeGraceOptions: SelectOption[] = [
  { label: "None", value: "0" },
  { label: "3 days", value: "3" },
  { label: "5 days", value: "5" },
  { label: "7 days", value: "7" },
];
