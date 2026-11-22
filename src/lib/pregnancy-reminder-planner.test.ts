import { describe, expect, it } from "vitest";
import { appointmentFromLocal, appointmentStatus, duplicateAppointment, reminderTime, validateAppointment } from "./pregnancy-reminder-planner";
import type { PregnancyAppointmentDraft } from "@/types/medical";

const appointment: PregnancyAppointmentDraft = { id: "first", title: "سونار", kind: "test", appointmentAt: "2026-11-25T10:00:00.000Z", leadHours: 24, completed: false };
describe("temporary pregnancy appointment planning", () => {
  it("proposes a reminder exactly 24 hours before an appointment", () => {
    expect(reminderTime(appointment.appointmentAt, 24)).toBe("2026-11-24T10:00:00.000Z");
  });
  it("supports a reminder at the appointment itself", () => {
    expect(reminderTime(appointment.appointmentAt, 0)).toBe("2026-11-25T10:00:00.000Z");
  });
  it("rejects impossible dates and past appointments", () => {
    expect(appointmentFromLocal("2026-02-30T10:00")).toBeNull();
    expect(validateAppointment("سونار", "2026-11-20T10:00", new Date("2026-11-22T10:00:00Z"))).toBe(false);
    expect(validateAppointment("سونار", "2026-11-25T10:00", new Date("2026-11-22T10:00:00Z"))).toBe(true);
  });
  it("does not classify an unrecorded past appointment as missed", () => {
    expect(appointmentStatus(appointment, new Date("2026-11-26T10:00:00Z"))).toBe("past");
    expect(appointmentStatus({ ...appointment, completed: true }, new Date("2026-11-26T10:00:00Z"))).toBe("complete");
  });
  it("blocks duplicate appointments while allowing editing the same row", () => {
    expect(duplicateAppointment([appointment], { ...appointment, title: " سونار " })).toBe(true);
    expect(duplicateAppointment([appointment], appointment, appointment.id)).toBe(false);
    expect(duplicateAppointment([appointment], { ...appointment, appointmentAt: "2026-11-26T10:00:00Z" })).toBe(false);
  });
});