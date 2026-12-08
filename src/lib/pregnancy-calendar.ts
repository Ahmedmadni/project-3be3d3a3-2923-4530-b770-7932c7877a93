import type { PregnancyAppointmentDraft } from "@/types/medical";

interface CalendarOptions {
  summary: string;
  calendarName: string;
  now?: Date;
}

function calendarInstant(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) throw new Error("Invalid appointment date");
  return date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
}

function calendarText(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/\r?\n/g, "\\n").replace(/([,;])/g, "\\$1");
}

/** Creates a user-downloaded calendar file; it does not save or send health data. */
export function buildPregnancyCalendar(rows: PregnancyAppointmentDraft[], options: CalendarOptions): string {
  const stamp = calendarInstant((options.now ?? new Date()).toISOString());
  const summary = calendarText(options.summary);
  const events = rows.flatMap((row) => [
    "BEGIN:VEVENT",
    `UID:${calendarText(row.id)}@muashir-sahhi`,
    `DTSTAMP:${stamp}`,
    `DTSTART:${calendarInstant(row.appointmentAt)}`,
    `SUMMARY:${summary}`,
    "STATUS:CONFIRMED",
    "BEGIN:VALARM",
    `TRIGGER:${row.leadHours === 24 ? "-PT24H" : "PT0M"}`,
    "ACTION:DISPLAY",
    `DESCRIPTION:${summary}`,
    "END:VALARM",
    "END:VEVENT",
  ]);
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Muashir Sahhi//Pregnancy Appointments//AR",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${calendarText(options.calendarName)}`,
    ...events,
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}

export function downloadPregnancyCalendar(rows: PregnancyAppointmentDraft[], options: CalendarOptions): void {
  if (!rows.length) return;
  const blob = new Blob([buildPregnancyCalendar(rows, options)], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = "pregnancy-appointments.ics";
  anchor.style.display = "none";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
}
