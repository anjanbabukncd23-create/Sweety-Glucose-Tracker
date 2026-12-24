export const slots = [
  "Morning (fasting)",
  "After breakfast",
  "After lunch",
  "After dinner",
];
export function today() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: process.env.APP_TIME_ZONE || "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}
export function fail(message, status = 400) {
  throw Object.assign(new Error(message), { status });
}
export function checkDate(date, lastDay) {
  if (typeof date !== "string" || !/^[1-9]\d{3}-\d{2}-\d{2}$/.test(date))
    fail("Choose a valid date.");
  const instant = new Date(date + "T12:00:00Z");
  if (Number.isNaN(+instant) || instant.toISOString().slice(0, 10) !== date)
    fail("Choose a valid date.");
  if (date > lastDay) fail("Date cannot be in the future.");
}
export function readingInput(body, lastDay) {
  const { date, slot, value } = body;
  checkDate(date, lastDay);
  if (!Number.isInteger(slot) || !slots[slot]) fail("Choose a time slot.");
  if (value === "" || value == null) fail("Please enter a glucose value.");
  if (!Number.isInteger(value) || value < 40 || value > 600)
    fail("Enter a whole number between 40 and 600 mg/dl.");
  return [date, slot, value];
}
export function period(type, date) {
  const first = date.slice(0, 8) + "01";
  if (type === "daily") return [date, date];
  if (type === "mtd") return [first, date];
  if (type !== "monthly") fail("Choose a valid report.");
  const previous = new Date(first + "T12:00:00Z");
  previous.setUTCDate(0);
  const end = previous.toISOString().slice(0, 10);
  return [end.slice(0, 8) + "01", end];
}
