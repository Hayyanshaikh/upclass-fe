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
  placeholder?: string;
  className?: string;
  windowSize?: number;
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

export default function DateSlider({
  value,
  onChange,
  minDate,
  maxDate,
  workingDays,
  disabled = false,
  allowClear = false,
  ariaLabel = "Date",
  placeholder = "Pick a date",
  className = "",
  windowSize = 15,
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

  const [center, setCenter] = useState<string>(() =>
    clampAndSnap(
      value ? dayjs(value) : clampDate(dayjs(), minDate, maxDate),
    ).format(DATE_FORMAT),
  );
  const stripRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (value) {
      setCenter((previous) => {
        const next = clampAndSnap(dayjs(value)).format(DATE_FORMAT);
        return next === previous ? previous : next;
      });
    }
  }, [value, workingKey, minDate, maxDate]);

  useEffect(() => {
    setCenter((previous) => {
      const next = clampAndSnap(dayjs(previous)).format(DATE_FORMAT);
      return next === previous ? previous : next;
    });
  }, [minDate, maxDate, workingKey]);

  const half = Math.floor(windowSize / 2);
  const days = useMemo(() => {
    const centerDay = dayjs(center);
    if (!isFiltered) {
      return Array.from({ length: windowSize }, (_, index) =>
        centerDay.add(index - half, "day"),
      );
    }

    const past: Dayjs[] = [];
    let cursor = centerDay;
    for (let step = 0; step < 240 && past.length < half; step += 1) {
      cursor = cursor.subtract(1, "day");
      if (isAllowedDay(cursor)) past.push(cursor);
    }
    const future: Dayjs[] = [];
    cursor = centerDay;
    const futureCount = Math.max(0, windowSize - half - 1);
    for (let step = 0; step < 240 && future.length < futureCount; step += 1) {
      cursor = cursor.add(1, "day");
      if (isAllowedDay(cursor)) future.push(cursor);
    }

    return [
      ...past.reverse(),
      ...(isAllowedDay(centerDay) ? [centerDay] : []),
      ...future,
    ];
  }, [center, half, windowSize, isFiltered, workingSet]);
  const selectedDate = value ? dayjs(value).format(DATE_FORMAT) : null;

  useEffect(() => {
    const strip = stripRef.current;
    if (!strip) return;
    const targetDate =
      selectedDate && strip.querySelector(`[data-date="${selectedDate}"]`)
        ? selectedDate
        : center;
    const target = strip.querySelector<HTMLElement>(
      `[data-date="${targetDate}"]`,
    );
    if (!target) return;
    const left =
      target.offsetLeft - (strip.clientWidth - target.offsetWidth) / 2;
    strip.scrollTo({ left: Math.max(0, left), behavior: "smooth" });
  }, [selectedDate, center, windowSize, half]);

  function selectDate(date: Dayjs) {
    if (disabled || isOutOfRange(date) || !isAllowedDay(date)) return;
    const next = date.format(DATE_FORMAT);
    setCenter(next);
    onChange?.(next);
  }

  function moveCenter(from: string, direction: 1 | -1, steps: number): string {
    const start = dayjs(from);
    let cursor = start;
    let moved = 0;
    for (let guard = 0; guard < 240 && moved < steps; guard += 1) {
      const next = cursor.add(direction, "day");
      if (isOutOfRange(next)) break;
      cursor = next;
      if (isAllowedDay(next)) moved += 1;
    }
    let result = cursor;
    for (let guard = 0; guard < 15 && !isAllowedDay(result); guard += 1) {
      result = result.subtract(direction, "day");
    }
    return result.format(DATE_FORMAT);
  }

  function shiftDates(daysToMove: number) {
    if (disabled) return;
    const direction = daysToMove < 0 ? -1 : 1;
    const target = moveCenter(center, direction, Math.abs(daysToMove));
    if (target === center) return;
    setCenter(target);
  }

  const previousCenter = moveCenter(center, -1, Math.max(1, half));
  const nextCenter = moveCenter(center, 1, Math.max(1, half));
  const canGoBack = previousCenter !== center;
  const canGoForward = nextCenter !== center;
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
              : placeholder}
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
            aria-label="Previous dates"
            disabled={disabled || !canGoBack}
            onClick={() => shiftDates(-half)}
            className="flex size-8 cursor-pointer items-center justify-center rounded-md border border-border text-dark hover:bg-foreground focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-40"
          >
            <LuChevronLeft size={16} aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Next dates"
            disabled={disabled || !canGoForward}
            onClick={() => shiftDates(half)}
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
        {days.map((day) => {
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
        })}
      </div>
    </div>
  );
}
