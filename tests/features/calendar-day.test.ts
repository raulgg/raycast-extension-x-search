import { expect, onTestFinished, test, vi } from "vitest";
import { buildPickableDateRange } from "@/features/calendar-day";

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
