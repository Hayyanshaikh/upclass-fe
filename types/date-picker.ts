import type { Dayjs } from "dayjs";

export type DatePickerRule = {
  required?: boolean;
  message?: string;
  validator?: (
    rule: unknown,
    value: Dayjs | null | undefined,
  ) => Promise<void>;
};

export type DatePickerProps = {
  name: string | (string | number)[];
  label?: string;
  rules?: DatePickerRule[];
  isRequird?: boolean;
  pastOnly?: boolean;
  minDate?: Dayjs;
  maxDate?: Dayjs;
  disabledDate?: (date: Dayjs) => boolean;
  onChange?: (value: Dayjs | null) => void;
};
