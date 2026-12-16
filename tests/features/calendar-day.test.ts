import { expect, onTestFinished, test, vi } from "vitest";
import { buildPickableDateRange, isCalendarDayAfter } from "@/features/calendar-day";

test("offers days from 2006 through today", () => {
  vi.useFakeTimers();
  onTestFinished(() => {
    vi.useRealTimers();
  });
  vi.setSystemTime(new Date(2026, 11, 8, 23, 30));

  const range = buildPickableDateRange();

  expect(range.min).toEqual(new Date(2006, 0, 1));
  expect(range.max).toEqual(new Date(2026, 11, 8));
});

test.each([
  { name: "a later day", day: new Date(2026, 1, 2), otherDay: new Date(2026, 0, 2), isExpectedAfter: true },
  { name: "an earlier day", day: new Date(2026, 0, 1), otherDay: new Date(2026, 0, 2), isExpectedAfter: false },
  {
    name: "a later time on the same day",
    day: new Date(2026, 0, 2, 23, 59),
    otherDay: new Date(2026, 0, 2, 0, 1),
    isExpectedAfter: false,
  },
  {
    name: "the next day just after midnight",
    day: new Date(2026, 0, 3, 0, 1),
    otherDay: new Date(2026, 0, 2, 23, 59),
    isExpectedAfter: true,
  },
])("$name is after the other calendar day: $isExpectedAfter", ({ day, otherDay, isExpectedAfter }) => {
  const isAfter = isCalendarDayAfter(day, otherDay);

  expect(isAfter).toBe(isExpectedAfter);
});
