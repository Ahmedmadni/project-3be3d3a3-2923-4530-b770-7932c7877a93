import { format, isValid, parseISO } from "date-fns";
import type { PregnancyAppointmentDraft } from "@/types/medical";

export function appointmentFromLocal(value: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return null;
  const date = parseISO(value);
  // Round-trip catches invalid dates and times skipped by daylight saving.
  if (!isValid(date) || format(date, "yyyy-MM-dd'T'HH:mm") !== value) return null;
  return date.toISOString();
}

export function reminderTime(appointmentAt: string, leadHours: 0 | 24): string {
  return new Date(new Date(appointmentAt).getTime() - leadHours * 3_600_000).toISOString();
}

export function validateAppointment(title: string, localValue: string, now: Date): boolean {
  const instant = appointmentFromLocal(localValue);
  return Boolean(title.trim() && title.trim().length <= 160 && instant && new Date(instant) > now);
}

export function appointmentStatus(row: PregnancyAppointmentDraft, now: Date): "complete" | "past" | "upcoming" {
  if (row.completed) return "complete";
  return new Date(row.appointmentAt) < now ? "past" : "upcoming";
}

export function duplicateAppointment(rows: PregnancyAppointmentDraft[], candidate: Pick<PregnancyAppointmentDraft, "title" | "kind" | "appointmentAt">, editingId?: string): boolean {
  return rows.some((row) => row.id !== editingId && row.kind === candidate.kind && row.title.trim().toLocaleLowerCase() === candidate.title.trim().toLocaleLowerCase() && row.appointmentAt === candidate.appointmentAt);
}