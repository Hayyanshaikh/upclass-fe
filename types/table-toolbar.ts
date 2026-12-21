import type { SelectOption } from "@/types/select";
import type { Dayjs } from "dayjs";
import type { ReactNode } from "react";

export type TableSearch = {
  label?: string;
  placeholder?: string;
  onChange?: (value: string) => void;
};

export type SelectFilterField = {
  type?: "select";
  name: string;
  label: string;
  placeholder?: string;
  options: SelectOption[];
  value?: string;
  allowClear?: boolean;
  onChange?: (value: string | undefined) => void;
};

export type DateFilterField = {
  type: "date";
  name: string;
  label: string;
  value?: Dayjs | null;
  pastOnly?: boolean;
  onChange?: (value: Dayjs | null) => void;
};

export type MonthFilterField = {
  type: "month";
  name: string;
  label: string;
  value?: Dayjs | null;
  onChange?: (value: Dayjs | null) => void;
};

export type FilterField =
  | SelectFilterField
  | DateFilterField
  | MonthFilterField;

export type TableAction = {
  label: string;
  icon?: ReactNode;
  variant?: "primary" | "secondary" | "link";
  onClick?: () => void;
  disabled?: boolean;
  loading?: boolean;
  showButton?: boolean;
};

export type TableToolbarProps = {
  search?: TableSearch;
  searchValue?: string;
  showSearch?: boolean;
  filterFields?: FilterField[];
  filterValues?: Record<string, unknown>;
  defaultFiltersOpen?: boolean;
  onValuesChange?: (changedValues: Record<string, unknown>) => void;
  actions?: TableAction[];
};
