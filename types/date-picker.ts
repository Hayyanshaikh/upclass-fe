import type { Dayjs } from "dayjs";

export type DatePickerProps = {
  name: string | (string | number)[];
  label?: string;
  isRequird?: boolean;
  pastOnly?: boolean;
  minDate?: Dayjs;
  maxDate?: Dayjs;
  disabledDate?: (date: Dayjs) => boolean;
  onChange?: (value: Dayjs | null) => void;
};
