import { useEffect, useState } from "react";
import { format } from "date-fns";
import { BellOff, CalendarDays, CalendarPlus, Check, Clock, Pencil, Plus, ShieldCheck, Trash2, Undo2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { pregnancyAppointmentKinds, pregnancyAppointmentTemplates, pregnancyReminderCopy } from "@/data/pregnancy-reminder-copy";
import { appointmentFromLocal, appointmentStatus, duplicateAppointment, reminderTime, validateAppointment } from "@/lib/pregnancy-reminder-planner";
import { downloadPregnancyCalendar } from "@/lib/pregnancy-calendar";
import type { PregnancyAppointmentDraft, PregnancyAppointmentKind } from "@/types/medical";
import { useI18n } from "@/i18n";

// Deliberately in-memory only. No subscription, storage, timer notification or Cloud write.
export function PregnancyReminderPlanner({ identity }: { identity?: string }) {
  const { lang } = useI18n();
  const c = pregnancyReminderCopy[lang];
  const [rows, setRows] = useState<PregnancyAppointmentDraft[]>([]);
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string>();
  const [kind, setKind] = useState<PregnancyAppointmentKind>("test");
  const [title, setTitle] = useState("");
  const [template, setTemplate] = useState("custom");
  const [date, setDate] = useState("");
  const [lead, setLead] = useState<0 | 24>(24);
  const [error, setError] = useState<"invalid" | "duplicate" | null>(null);
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    const refresh = () => setNow(new Date());
    refresh();
    const timer = window.setInterval(refresh, 60_000);
    window.addEventListener("focus", refresh);
    return () => { window.clearInterval(timer); window.removeEventListener("focus", refresh); };
  }, []);
  useEffect(() => { setRows([]); setOpen(false); }, [identity]);
  const displayDate = (value: string) => new Intl.DateTimeFormat(lang === "ar" ? "ar-SA-u-ca-gregory" : "en-GB", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" }).format(new Date(value));
  const sorted = [...rows].sort((a, b) => a.appointmentAt.localeCompare(b.appointmentAt));
  const next = now ? sorted.find((row) => appointmentStatus(row, now) === "upcoming") : null;
  const upcoming = now ? sorted.filter((row) => appointmentStatus(row, now) === "upcoming") : [];
  const exportCalendar = (items: PregnancyAppointmentDraft[]) => downloadPregnancyCalendar(items, { summary: c.calendarEvent, calendarName: c.calendarName });
  const instant = appointmentFromLocal(date);
  const startEdit = (row?: PregnancyAppointmentDraft) => {
    setEditingId(row?.id); setTitle(row?.title || ""); setKind(row?.kind || "test"); setTemplate("custom");
    setDate(row ? format(new Date(row.appointmentAt), "yyyy-MM-dd'T'HH:mm") : ""); setLead(row?.leadHours ?? 24); setError(null); setOpen(true);
  };

  return <section className="min-w-0 space-y-5 border-y border-border py-6" aria-label={c.title}>
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><p className="mb-2 text-xs font-semibold text-accent">{c.draft}</p><h2 className="flex items-center gap-2 text-lg font-extrabold sm:text-xl"><CalendarDays className="size-5 shrink-0 text-primary" />{c.title}</h2></div>
      <Button disabled={!now} onClick={() => startEdit()}><Plus className="size-4" />{c.add}</Button>
    </div>
    <p className="flex items-start gap-2 border-s-2 border-accent ps-3 text-sm leading-7 text-muted-foreground"><ShieldCheck className="mt-1 size-4 shrink-0 text-accent" />{c.notice}</p>
    <div className="space-y-2">
      <Button variant="outline" disabled={!upcoming.length} onClick={() => exportCalendar(upcoming)}><CalendarPlus className="size-4" />{c.calendarAll}</Button>
      <p className="max-w-3xl text-xs leading-6 text-muted-foreground">{c.calendarHelp}</p>
    </div>
    {next && <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm"><p className="font-semibold text-primary">{c.next}</p><p className="break-words font-bold">{next.title}</p><time dateTime={next.appointmentAt} className="text-muted-foreground">{displayDate(next.appointmentAt)}</time></div>}
    {!rows.length ? <p className="py-5 text-center text-sm text-muted-foreground">{c.empty}</p> : <Table className="min-w-[650px] table-fixed" aria-label={c.title}>
      <TableHeader><TableRow><TableHead className="w-[25%] text-start">{c.appointment}</TableHead><TableHead className="w-[25%] text-start">{c.date}</TableHead><TableHead className="w-[24%] text-start">{c.preview}</TableHead><TableHead className="text-start">{c.status}</TableHead><TableHead className="w-40 text-start">{c.actions}</TableHead></TableRow></TableHeader>
      <TableBody>{sorted.map((row) => <TableRow key={row.id}>
        <TableCell className="break-words py-4"><p className="font-bold">{row.title}</p><p className="mt-1 text-xs text-muted-foreground">{c.kinds[row.kind]}</p></TableCell>
        <TableCell><time dateTime={row.appointmentAt}>{displayDate(row.appointmentAt)}</time></TableCell>
        <TableCell><p>{displayDate(reminderTime(row.appointmentAt, row.leadHours))}</p><p className="mt-1 text-xs text-muted-foreground">{c.inactive}</p></TableCell>
        <TableCell className={row.completed ? "text-success" : "text-muted-foreground"}>{now ? c[appointmentStatus(row, now)] : c.upcoming}</TableCell>
        <TableCell><div className="flex items-center gap-1">
          <Button size="icon" variant="ghost" title={c.calendar} aria-label={`${c.calendar}: ${row.title}`} disabled={!now || appointmentStatus(row, now) !== "upcoming"} onClick={() => exportCalendar([row])}><CalendarPlus className="size-4" /></Button>
          <Button size="icon" variant="ghost" title={c.edit} aria-label={`${c.edit}: ${row.title}`} onClick={() => startEdit(row)}><Pencil className="size-4" /></Button>
          <Button size="icon" variant="ghost" title={row.completed ? c.undo : c.done} aria-label={`${row.completed ? c.undo : c.done}: ${row.title}`} onClick={() => setRows((items) => items.map((item) => item.id === row.id ? { ...item, completed: !item.completed } : item))}>{row.completed ? <Undo2 className="size-4" /> : <Check className="size-4" />}</Button>
          <Button size="icon" variant="ghost" title={c.remove} aria-label={`${c.remove}: ${row.title}`} onClick={() => { if (window.confirm(c.confirmRemove)) setRows((items) => items.filter((item) => item.id !== row.id)); }}><Trash2 className="size-4" /></Button>
        </div></TableCell>
      </TableRow>)}</TableBody>
    </Table>}
    <div className="flex flex-wrap items-center gap-3"><Button variant="outline" disabled><BellOff className="size-4" />{c.enable}</Button><p className="max-w-2xl text-xs leading-6 text-muted-foreground">{c.careNote}</p></div>
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent dir={lang === "ar" ? "rtl" : "ltr"} className="max-h-[90dvh] w-[calc(100%-2rem)] max-w-xl overflow-y-auto rounded-lg">
        <DialogTitle className="pe-5 text-start">{editingId ? c.edit : c.add}</DialogTitle>
        <DialogDescription className="text-start leading-6">{c.notice}</DialogDescription>
        <form className="space-y-4" onSubmit={(event) => {
          event.preventDefault();
          const appointmentAt = appointmentFromLocal(date);
          if (!appointmentAt || !validateAppointment(title, date, new Date())) { setError("invalid"); return; }
          const candidate = { title: title.trim(), kind, appointmentAt };
          if (duplicateAppointment(rows, candidate, editingId)) { setError("duplicate"); return; }
          if (editingId) setRows((items) => items.map((item) => item.id === editingId ? { ...item, ...candidate, leadHours: lead } : item));
          else setRows((items) => [...items, { ...candidate, id: crypto.randomUUID(), leadHours: lead, completed: false }]);
          setOpen(false);
        }}>
          <div><label htmlFor="pregnancy-reminder-kind" className="mb-2 block text-sm font-medium">{c.kind}</label><Select value={kind} onValueChange={(value) => { const chosen = pregnancyAppointmentKinds.find((item) => item === value); if (!chosen) return; setKind(chosen); setTemplate("custom"); setTitle(""); }}><SelectTrigger id="pregnancy-reminder-kind"><SelectValue /></SelectTrigger><SelectContent>{pregnancyAppointmentKinds.map((item) => <SelectItem key={item} value={item}>{c.kinds[item]}</SelectItem>)}</SelectContent></Select></div>
          {kind !== "vaccine" && <div><label htmlFor="pregnancy-reminder-template" className="mb-2 block text-sm font-medium">{c.template}</label><Select value={template} onValueChange={(value) => { setTemplate(value); setTitle(pregnancyAppointmentTemplates.find((item) => item.id === value)?.title[lang] || ""); }}><SelectTrigger id="pregnancy-reminder-template"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="custom">{c.custom}</SelectItem>{pregnancyAppointmentTemplates.filter((item) => item.kind === kind).map((item) => <SelectItem key={item.id} value={item.id}>{item.title[lang]}</SelectItem>)}</SelectContent></Select></div>}
          <label htmlFor="pregnancy-reminder-name" className="block space-y-2 text-sm font-medium"><span>{c.name}</span><Input id="pregnancy-reminder-name" required maxLength={160} value={title} onChange={(event) => { setTitle(event.target.value); setTemplate("custom"); setError(null); }} /></label>
          <label htmlFor="pregnancy-reminder-date" className="block min-w-0 space-y-2 text-sm font-medium"><span>{c.date}</span><Input className="min-w-0 max-w-full" id="pregnancy-reminder-date" type="datetime-local" required value={date} onChange={(event) => { setDate(event.target.value); setError(null); }} /><span className="block text-xs font-normal text-muted-foreground">{c.timing}</span></label>
          <fieldset><legend className="mb-2 text-sm font-medium">{c.lead}</legend><div className="flex flex-wrap gap-4 text-sm"><label className="flex items-center gap-2"><input type="radio" name="pregnancy-reminder-lead" checked={lead === 24} onChange={() => setLead(24)} />{c.dayBefore}</label><label className="flex items-center gap-2"><input type="radio" name="pregnancy-reminder-lead" checked={lead === 0} onChange={() => setLead(0)} />{c.atTime}</label></div></fieldset>
          {instant && <p className="flex items-start gap-2 border-y border-border py-3 text-sm leading-6 text-primary"><Clock className="mt-1 size-4 shrink-0" /><span>{c.preview}: {displayDate(reminderTime(instant, lead))}<span className="ms-2 text-muted-foreground">({c.inactive})</span></span></p>}
          {kind === "vaccine" && <p className="border-s-2 border-accent ps-3 text-xs leading-6 text-muted-foreground">{c.vaccineNote}</p>}
          {error && <p role="alert" className="text-sm text-destructive">{c[error]}</p>}
          <div className="flex flex-wrap gap-2"><Button type="submit"><Check className="size-4" />{editingId ? c.update : c.save}</Button><Button type="button" variant="outline" onClick={() => setOpen(false)}>{c.cancel}</Button></div>
        </form>
      </DialogContent>
    </Dialog>
  </section>;
}