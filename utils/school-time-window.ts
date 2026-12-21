import type { TimePickerDisabledTime } from "@/types/time-picker";

export function toSchoolMinutes(time: string): number {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

/**
 * Build an antd `disabledTime` that disables every slot outside the school's
 * operating window. Times before the opening time and after the closing time
 * are disabled. Returns undefined when neither bound is configured so the
 * picker stays unrestricted (matching today's behavior).
 *
 * The picker value only carries a time-of-day (the date is a fixed placeholder),
 * so only hours/minutes matter.
 */
export function disabledTimesOutsideSchoolHours(
  openingTime?: string | null,
  closingTime?: string | null,
): TimePickerDisabledTime | undefined {
  if (!openingTime && !closingTime) return undefined;

  const open = openingTime ? toSchoolMinutes(openingTime) : 0;
  const close = closingTime ? toSchoolMinutes(closingTime) : 24 * 60 - 1;

  return () => ({
    disabledHours: () => {
      const hours: number[] = [];
      for (let hour = 0; hour <= 23; hour++) {
        const slotStart = hour * 60;
        if (slotStart < open || slotStart > close) hours.push(hour);
      }
      return hours;
    },
    disabledMinutes: (hour: number) => {
      const minutes: number[] = [];
      for (let minute = 0; minute <= 59; minute++) {
        const slot = hour * 60 + minute;
        if (slot < open || slot > close) minutes.push(minute);
      }
      return minutes;
    },
  });
}
