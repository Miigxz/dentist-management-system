import { useEffect, useMemo, useState } from "react";
import { AlertCircle, CalendarDays, ChevronLeft, ChevronRight, Clock3, UserRound } from "lucide-react";
import { getAppointments, type ScheduledAppointment } from "../services/appointments";

const monthFormatter = new Intl.DateTimeFormat("en-PH", { month: "long", year: "numeric" });
const longDateFormatter = new Intl.DateTimeFormat("en-PH", { weekday: "long", month: "long", day: "numeric", year: "numeric" });
const timeFormatter = new Intl.DateTimeFormat("en-PH", { hour: "numeric", minute: "2-digit" });
const weekdayLabels = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function toDateKey(date: Date) {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");
}

function dateFromKey(key: string) {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function timeLabel(value: string) {
  const [hour, minute] = value.split(":").map(Number);
  const date = new Date(2000, 0, 1, hour, minute);
  return timeFormatter.format(date);
}

function statusClass(status: string) {
  switch (status.toLowerCase()) {
    case "confirmed": return "badge-info";
    case "in_progress": return "badge-primary";
    case "completed": return "badge-success";
    case "cancelled": return "badge-error";
    case "no_show": return "badge-neutral";
    case "rescheduled": return "badge-secondary";
    default: return "badge-warning";
  }
}

const Appointments = () => {
  const todayKey = toDateKey(new Date());
  const [selectedDate, setSelectedDate] = useState(todayKey);
  const [displayedMonth, setDisplayedMonth] = useState(() => {
    const today = new Date();
    return new Date(today.getFullYear(), today.getMonth(), 1);
  });
  const [appointments, setAppointments] = useState<ScheduledAppointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const calendarStart = useMemo(() => {
    const first = new Date(displayedMonth.getFullYear(), displayedMonth.getMonth(), 1);
    first.setDate(first.getDate() - first.getDay());
    return first;
  }, [displayedMonth]);

  const calendarDays = useMemo(() => Array.from({ length: 42 }, (_, index) => {
    const date = new Date(calendarStart);
    date.setDate(calendarStart.getDate() + index);
    return date;
  }), [calendarStart]);

  const rangeStart = toDateKey(calendarDays[0]);
  const rangeEnd = toDateKey(calendarDays[41]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    getAppointments(rangeStart, rangeEnd)
      .then((result) => {
        if (active) setAppointments(result);
      })
      .catch((loadError: unknown) => {
        if (active) setError(loadError instanceof Error ? loadError.message : "Could not load appointments.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [rangeStart, rangeEnd]);

  const appointmentsByDate = useMemo(() => {
    const grouped = new Map<string, ScheduledAppointment[]>();
    for (const appointment of appointments) {
      const day = grouped.get(appointment.appointment_date) ?? [];
      day.push(appointment);
      grouped.set(appointment.appointment_date, day);
    }
    return grouped;
  }, [appointments]);

  const selectedAppointments = appointmentsByDate.get(selectedDate) ?? [];
  const goToMonth = (offset: number) => {
    const nextMonth = new Date(displayedMonth.getFullYear(), displayedMonth.getMonth() + offset, 1);
    setDisplayedMonth(nextMonth);
    setSelectedDate(toDateKey(nextMonth));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><p className="text-sm text-base-content/60">Clinic schedule</p><h2 className="mt-1 text-2xl font-semibold">Appointments</h2></div>
        <button type="button" className="btn btn-outline btn-sm" onClick={() => { const today = new Date(); setDisplayedMonth(new Date(today.getFullYear(), today.getMonth(), 1)); setSelectedDate(todayKey); }}>Today</button>
      </div>

      {error && <div role="alert" className="alert alert-error"><AlertCircle size={18} /><span>{error}</span></div>}

      <section className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(340px,0.9fr)]">
        <div className="overflow-hidden rounded-xl border border-base-300 bg-base-100 shadow-sm">
          <div className="flex items-center justify-between border-b border-base-300 px-4 py-4">
            <h3 className="text-lg font-semibold">{monthFormatter.format(displayedMonth)}</h3>
            <div className="join">
              <button type="button" className="btn btn-sm join-item" aria-label="Previous month" onClick={() => goToMonth(-1)}><ChevronLeft size={18} /></button>
              <button type="button" className="btn btn-sm join-item" aria-label="Next month" onClick={() => goToMonth(1)}><ChevronRight size={18} /></button>
            </div>
          </div>
          <div className="grid grid-cols-7 border-b border-base-300 bg-base-200/50">
            {weekdayLabels.map((day) => <div key={day} className="py-2 text-center text-xs font-semibold uppercase text-base-content/55">{day}</div>)}
          </div>
          <div className="grid grid-cols-7">
            {calendarDays.map((date) => {
              const key = toDateKey(date);
              const dayAppointments = appointmentsByDate.get(key) ?? [];
              const isSelected = key === selectedDate;
              const isCurrentMonth = date.getMonth() === displayedMonth.getMonth();
              return <button key={key} type="button" onClick={() => setSelectedDate(key)} aria-pressed={isSelected} aria-label={`${longDateFormatter.format(date)}, ${dayAppointments.length} appointments`} className={`flex min-h-16 flex-col items-center justify-start gap-1 border-b border-r border-base-200 p-1.5 text-sm transition-colors sm:min-h-20 sm:p-2 ${isSelected ? "bg-primary/10 ring-2 ring-inset ring-primary" : "hover:bg-base-200/70"} ${isCurrentMonth ? "" : "text-base-content/35"}`}>
                <span className={`grid size-7 place-items-center rounded-full ${key === todayKey ? "bg-primary text-primary-content" : ""}`}>{date.getDate()}</span>
                {dayAppointments.length > 0 && <span className="badge badge-primary badge-xs sm:badge-sm">{dayAppointments.length}<span className="hidden sm:inline"> appt{dayAppointments.length === 1 ? "" : "s"}</span></span>}
              </button>;
            })}
          </div>
          <div className="flex items-center gap-2 px-4 py-3 text-xs text-base-content/55"><span className="size-2 rounded-full bg-primary" />Days with scheduled appointments show a count.</div>
        </div>

        <section className="overflow-hidden rounded-xl border border-base-300 bg-base-100 shadow-sm" aria-label="Selected day appointments">
          <div className="border-b border-base-300 px-5 py-4">
            <div className="flex items-center gap-2 text-primary"><CalendarDays size={18} /><span className="text-sm font-medium">Selected day</span></div>
            <h3 className="mt-1 font-semibold">{longDateFormatter.format(dateFromKey(selectedDate))}</h3>
            <p className="mt-1 text-sm text-base-content/60">{selectedAppointments.length} appointment{selectedAppointments.length === 1 ? "" : "s"}</p>
          </div>
          {loading ? <div className="space-y-3 p-5" aria-label="Loading appointments"><div className="skeleton h-24 w-full" /><div className="skeleton h-24 w-full" /></div>
            : selectedAppointments.length ? <ul className="divide-y divide-base-200">{selectedAppointments.map((appointment) => {
              const status = appointment.appointment_statuses?.status_name ?? "pending";
              return <li key={appointment.id} className="space-y-3 p-5">
                <div className="flex flex-wrap items-start justify-between gap-2"><div><p className="font-semibold">{appointment.patients ? `${appointment.patients.first_name} ${appointment.patients.last_name}` : "Patient"}</p><p className="text-sm text-base-content/60">{appointment.services?.service_name ?? "Appointment"}</p></div><span className={`badge ${statusClass(status)} capitalize`}>{status.replaceAll("_", " ")}</span></div>
                <div className="grid gap-2 text-sm text-base-content/70 sm:grid-cols-2"><p className="flex items-center gap-2"><Clock3 size={15} aria-hidden="true" />{timeLabel(appointment.start_time)} – {timeLabel(appointment.end_time)}</p><p className="flex items-center gap-2"><UserRound size={15} aria-hidden="true" />{appointment.dentists ? `Dr. ${appointment.dentists.first_name} ${appointment.dentists.last_name}` : "Dentist not listed"}</p></div>
                {appointment.patients?.phone && <p className="text-xs text-base-content/55">{appointment.patients.phone}</p>}
                {appointment.notes && <p className="rounded-lg bg-base-200/60 p-3 text-sm text-base-content/75">{appointment.notes}</p>}
              </li>;
            })}</ul> : <div className="px-5 py-12 text-center"><CalendarDays size={28} className="mx-auto text-base-content/35" /><p className="mt-3 font-medium">No appointments for this day</p><p className="mt-1 text-sm text-base-content/60">Choose another day on the calendar to see its schedule.</p></div>}
        </section>
      </section>
    </div>
  );
};

export default Appointments;
