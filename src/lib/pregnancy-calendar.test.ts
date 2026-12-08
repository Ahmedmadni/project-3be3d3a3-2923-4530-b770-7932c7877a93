import { describe, expect, it } from "vitest";
import { buildPregnancyCalendar } from "./pregnancy-calendar";
import type { PregnancyAppointmentDraft } from "@/types/medical";

const appointment: PregnancyAppointmentDraft = {
  id: "appointment-one",
  title: "سونار تفصيلي",
  kind: "test",
  appointmentAt: "2026-12-20T10:00:00.000Z",
  leadHours: 24,
  completed: false,
};
const options = { summary: "موعد متابعة الحمل", calendarName: "مواعيد الحمل", now: new Date("2026-12-08T08:00:00.000Z") };

describe("private pregnancy calendar export", () => {
  it("uses a generic title without exposing the appointment name", () => {
    const calendar = buildPregnancyCalendar([appointment], options);
    expect(calendar).toContain("SUMMARY:موعد متابعة الحمل");
    expect(calendar).not.toContain(appointment.title);
    expect(calendar).toContain("DTSTART:20261220T100000Z");
    expect(calendar).toContain("DTSTAMP:20261208T080000Z");
  });

  it("sets the calendar alarm exactly 24 hours before the appointment", () => {
    expect(buildPregnancyCalendar([appointment], options)).toContain("TRIGGER:-PT24H");
  });

  it("supports an alarm at the appointment time", () => {
    const calendar = buildPregnancyCalendar([{ ...appointment, leadHours: 0 }], options);
    expect(calendar).toContain("TRIGGER:PT0M");
    expect(calendar).not.toContain("TRIGGER:-PT24H");
  });

  it("exports multiple appointments with stable separate identifiers", () => {
    const second = { ...appointment, id: "appointment-two", appointmentAt: "2026-12-21T10:00:00.000Z" };
    const calendar = buildPregnancyCalendar([appointment, second], options);
    expect(calendar.match(/BEGIN:VEVENT/g)).toHaveLength(2);
    expect(calendar).toContain("UID:appointment-one@muashir-sahhi");
    expect(calendar).toContain("UID:appointment-two@muashir-sahhi");
    expect(calendar).toContain("\r\nEND:VCALENDAR\r\n");
  });
});
