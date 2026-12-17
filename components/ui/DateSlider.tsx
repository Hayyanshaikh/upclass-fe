"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import dayjs from "dayjs";
import type { Dayjs } from "dayjs";
import {
  LuCalendarDays,
  LuChevronLeft,
  LuChevronRight,
  LuX,
} from "react-icons/lu";

export type DateSliderProps = {
  value?: string | null;
  onChange?: (value: string | undefined) => void;
  minDate?: string | null;
  maxDate?: string | null;
  workingDays?: string[];
  disabled?: boolean;
  allowClear?: boolean;
  ariaLabel?: string;
  className?: string;
};

const DATE_FORMAT = "YYYY-MM-DD";

function clampDate(
  date: Dayjs,
  minDate?: string | null,
  maxDate?: string | null,
): Dayjs {
  let next = date;
  if (minDate && next.isBefore(dayjs(minDate), "day")) next = dayjs(minDate);
  if (maxDate && next.isAfter(dayjs(maxDate), "day")) next = dayjs(maxDate);
  return next;
}

function monthKey(date: Dayjs) {
  return date.startOf("month").format(DATE_FORMAT);
}

export default function DateSlider({
  value,
  onChange,
  minDate,
  maxDate,
  workingDays,
  disabled = false,
  allowClear = false,
  ariaLabel = "Date",
  className = "",
}: DateSliderProps) {
  const today = dayjs().format(DATE_FORMAT);
  const workingKey = (workingDays ?? [])
    .map((day) => day.trim().toUpperCase())
    .filter(Boolean)
    .join(",");
  const workingSet = useMemo(
    () => new Set(workingKey ? workingKey.split(",") : []),
    [workingKey],
  );
  const isFiltered = workingSet.size > 0;

  function isOutOfRange(date: Dayjs) {
    return Boolean(
      (minDate && date.isBefore(dayjs(minDate), "day")) ||
      (maxDate && date.isAfter(dayjs(maxDate), "day")),
    );
  }

  function isAllowedDay(date: Dayjs) {
    if (!isFiltered) return true;
    return workingSet.has(date.format("dddd").toUpperCase());
  }

  function clampAndSnap(date: Dayjs): Dayjs {
    const clamped = clampDate(date, minDate, maxDate);
    if (isAllowedDay(clamped)) return clamped;
    const forward = clamped;
    for (let step = 1; step <= 14; step += 1) {
      const candidate = forward.add(step, "day");
      if (!isOutOfRange(candidate) && isAllowedDay(candidate)) return candidate;
    }
    for (let step = 1; step <= 14; step += 1) {
      const candidate = clamped.subtract(step, "day");
      if (!isOutOfRange(candidate) && isAllowedDay(candidate)) return candidate;
    }
    return clamped;
  }

  const [month, setMonth] = useState<string>(() =>
    monthKey(
      clampAndSnap(value ? dayjs(value) : clampDate(dayjs(), minDate, maxDate)),
    ),
  );
  const stripRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (value) {
      setMonth(monthKey(dayjs(value)));
    }
  }, [value]);

  useEffect(() => {
    setMonth((previous) => {
      const first = dayjs(previous);
      if (minDate && first.endOf("month").isBefore(dayjs(minDate), "day")) {
        return monthKey(dayjs(minDate));
      }
      if (maxDate && first.isAfter(dayjs(maxDate), "day")) {
        return monthKey(dayjs(maxDate));
      }
      return previous;
    });
  }, [minDate, maxDate]);

  const days = useMemo(() => {
    const monthStart = dayjs(month).startOf("month");
    const total = monthStart.daysInMonth();
    const list: Dayjs[] = [];
    for (let index = 0; index < total; index += 1) {
      const day = monthStart.add(index, "day");
      if (!isFiltered || workingSet.has(day.format("dddd").toUpperCase())) {
        list.push(day);
      }
    }
    return list;
  }, [month, isFiltered, workingSet]);

  const selectedDate = value ? dayjs(value).format(DATE_FORMAT) : null;

  useEffect(() => {
    const strip = stripRef.current;
    if (!strip) return;
    const target = selectedDate
      ? strip.querySelector<HTMLElement>(`[data-date="${selectedDate}"]`)
      : null;
    if (!target) {
      strip.scrollTo({ left: 0, behavior: "smooth" });
      return;
    }
    const left =
      target.offsetLeft - (strip.clientWidth - target.offsetWidth) / 2;
    strip.scrollTo({ left: Math.max(0, left), behavior: "smooth" });
  }, [selectedDate, month]);

  function selectDate(date: Dayjs) {
    if (disabled || isOutOfRange(date) || !isAllowedDay(date)) return;
    const next = date.format(DATE_FORMAT);
    setMonth(monthKey(date));
    onChange?.(next);
  }

  function shiftMonth(direction: 1 | -1) {
    if (disabled) return;
    setMonth(
      monthKey(dayjs(month).add(direction, "month").startOf("month")),
    );
  }

  const monthStart = dayjs(month).startOf("month");
  const canGoBack =
    !minDate ||
    !monthStart.subtract(1, "month").endOf("month").isBefore(dayjs(minDate), "day");
  const canGoForward =
    !maxDate ||
    !monthStart.add(1, "month").startOf("month").isAfter(dayjs(maxDate), "day");
  const todayDisabled =
    isOutOfRange(dayjs(today)) || !isAllowedDay(dayjs(today));

  return (
    <div
      role="group"
      aria-label={`${ariaLabel} date slider`}
      className={`rounded-lg border border-border bg-background p-2.5 ${
        disabled ? "opacity-60" : ""
      } ${className}`}
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <p className="flex min-w-0 items-center gap-1.5 text-sm font-bold text-dark">
          <LuCalendarDays
            size={15}
            className="shrink-0 text-primary"
            aria-hidden="true"
          />
          <span className="truncate">
            {selectedDate
              ? dayjs(selectedDate).format("ddd, DD MMM YYYY")
              : dayjs(month).format("MMMM YYYY")}
          </span>
        </p>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            disabled={disabled || todayDisabled}
            onClick={() => selectDate(dayjs(today))}
            className="h-8 cursor-pointer rounded-md px-2 text-xs font-bold text-primary hover:bg-primary/10 focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-40"
          >
            Today
          </button>
          {allowClear && selectedDate && (
            <button
              type="button"
              aria-label="Clear date"
              disabled={disabled}
              onClick={() => onChange?.(undefined)}
              className="flex size-8 cursor-pointer items-center justify-center rounded-md text-gray hover:bg-foreground hover:text-dark focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-40"
            >
              <LuX size={16} aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            aria-label="Previous month"
            disabled={disabled || !canGoBack}
            onClick={() => shiftMonth(-1)}
            className="flex size-8 cursor-pointer items-center justify-center rounded-md border border-border text-dark hover:bg-foreground focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-40"
          >
            <LuChevronLeft size={16} aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Next month"
            disabled={disabled || !canGoForward}
            onClick={() => shiftMonth(1)}
            className="flex size-8 cursor-pointer items-center justify-center rounded-md border border-border text-dark hover:bg-foreground focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-40"
          >
            <LuChevronRight size={16} aria-hidden="true" />
          </button>
        </div>
      </div>

      <div
        ref={stripRef}
        className="relative flex gap-1.5 overflow-x-auto scroll-smooth pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {days.length === 0 ? (
          <p className="w-full py-2 text-center text-xs text-gray">
            No working days in this month.
          </p>
        ) : (
          days.map((day) => {
            const dateValue = day.format(DATE_FORMAT);
            const isSelected = selectedDate === dateValue;
            const isToday = today === dateValue;
            const unavailable = disabled || isOutOfRange(day);

            return (
              <button
                key={dateValue}
                type="button"
                data-date={dateValue}
                aria-pressed={isSelected}
                aria-label={`${day.format("dddd, DD MMMM YYYY")}${
                  isSelected ? ", selected" : ""
                }`}
                disabled={unavailable}
                onClick={() => selectDate(day)}
                className={`flex min-w-12 flex-1 cursor-pointer flex-col items-center rounded-md border py-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary disabled:cursor-not-allowed ${
                  isSelected
                    ? "border-primary bg-primary text-background"
                    : isToday
                      ? "border-primary bg-primary/5 text-primary"
                      : "border-transparent bg-foreground text-dark hover:border-border"
                } ${unavailable && !isSelected ? "opacity-40" : ""}`}
              >
                <span
                  className={`text-[10px] font-semibold uppercase ${
                    isSelected ? "text-background/80" : "text-gray"
                  }`}
                >
                  {day.format("ddd")}
                </span>
                <span className="text-sm leading-5 font-extrabold">
                  {day.format("D")}
                </span>
                <span
                  className={`text-[10px] font-medium ${
                    isSelected ? "text-background/80" : "text-gray"
                  }`}
                >
                  {day.format("MMM")}
                </span>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}
