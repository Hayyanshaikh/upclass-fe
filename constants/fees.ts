import type { SelectOption } from "@/types/select";
import type { FeeRowDtoStatus } from "@/app/api/schemas";

const MONTH_NAMES = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

export const feeStatusVariants: Record<
  FeeRowDtoStatus,
  "success" | "warning" | "neutral" | "danger"
> = {
  Paid: "success",
  Partial: "warning",
  Pending: "neutral",
  Overdue: "danger",
};

export const feeStatusOptions: SelectOption[] = [
  { label: "Paid", value: "Paid" },
  { label: "Partial", value: "Partial" },
  { label: "Pending", value: "Pending" },
  { label: "Overdue", value: "Overdue" },
];

export function feeOverallStatusLabel(status: FeeRowDtoStatus) {
  if (status === "Paid") return "All fees paid";
  if (status === "Partial") return "Partially paid";
  if (status === "Overdue") return "Fees overdue";
  return "Fees pending";
}

export const feeMethodOptions: SelectOption[] = [
  { label: "Cash", value: "Cash" },
  { label: "Bank transfer", value: "Bank transfer" },
  { label: "Card", value: "Card" },
  { label: "Cheque", value: "Cheque" },
  { label: "Online", value: "Online" },
];

export const formatRupees = (amount: number) =>
  `Rs. ${Number(amount).toLocaleString("en-PK")}`;

export function formatPeriod(period: string) {
  const [year, month] = period.split("-");
  const label = MONTH_NAMES[Number(month) - 1];
  return label ? `${label} ${year}` : period;
}

export function formatDate(value: string | Date) {
  return new Date(value).toLocaleDateString("en-GB");
}
