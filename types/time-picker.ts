import type { TimePickerProps as AntTimePickerProps } from "antd";

export type TimePickerDisabledTime = NonNullable<AntTimePickerProps["disabledTime"]>;

export type TimePickerProps = {
  name: string | (string | number)[];
  label: string;
  isRequird?: boolean;
  disabledTime?: TimePickerDisabledTime;
};
