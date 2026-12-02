/**
 * SAMPLE booking days and times, so the form can be tried out.
 * Real availability will come from the calendar once that is connected.
 */

export const SAMPLE_TIMES = ["9:00 am", "11:00 am", "2:00 pm"] as const;

export type BookingDay = {
  /** YYYY-MM-DD */
  date: string;
  /** For example "Thu 3 Dec" */
  label: string;
};

const dayLabel = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});

/**
 * The next working days (Monday to Friday) after `today`.
 *
 * @param today the current UK date as YYYY-MM-DD
 */
export function sampleDays(today: string, count = 5): BookingDay[] {
  const days: BookingDay[] = [];
  const cursor = new Date(`${today}T00:00:00Z`);

  while (days.length < count) {
    cursor.setUTCDate(cursor.getUTCDate() + 1);
    const weekday = cursor.getUTCDay();
    if (weekday === 0 || weekday === 6) continue;
    days.push({
      date: cursor.toISOString().slice(0, 10),
      // "Thu, 3 Dec" reads better on a button without the comma.
      label: dayLabel.format(cursor).replace(",", ""),
    });
  }
  return days;
}
