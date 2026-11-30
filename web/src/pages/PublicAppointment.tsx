import { useMemo, useState } from "react";
import {
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock3,
  HeartPulse,
} from "lucide-react";

const weekdayLabels = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const monthFormatter = new Intl.DateTimeFormat("en-PH", {
  month: "long",
  year: "numeric",
});
const dateFormatter = new Intl.DateTimeFormat("en-PH", {
  weekday: "long",
  month: "long",
  day: "numeric",
  year: "numeric",
});
const timeFormatter = new Intl.DateTimeFormat("en-PH", {
  hour: "numeric",
  minute: "2-digit",
});
const appointmentHours = Array.from({ length: 10 }, (_, index) => index + 8);
const services = [
  { name: "Cleaning", description: "Routine cleaning and preventive care." },
  {
    name: "Tooth extraction",
    description: "Care for a tooth that needs removal.",
  },
  {
    name: "Consultation",
    description: "Discuss your dental concerns with the clinic.",
  },
] as const;

function toDateKey(date: Date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

function timeLabel(hour: number) {
  return timeFormatter.format(new Date(2000, 0, 1, hour));
}

const PublicAppointment = () => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayKey = toDateKey(today);
  const [selectedDate, setSelectedDate] = useState(todayKey);
  const [selectedHour, setSelectedHour] = useState<number | null>(null);
  const [selectedService, setSelectedService] = useState<
    (typeof services)[number]["name"] | null
  >(null);
  const [displayedMonth, setDisplayedMonth] = useState(
    () => new Date(today.getFullYear(), today.getMonth(), 1),
  );

  const calendarDays = useMemo(() => {
    const firstDay = new Date(
      displayedMonth.getFullYear(),
      displayedMonth.getMonth(),
      1,
    );
    firstDay.setDate(firstDay.getDate() - firstDay.getDay());
    return Array.from({ length: 42 }, (_, index) => {
      const date = new Date(firstDay);
      date.setDate(firstDay.getDate() + index);
      return date;
    });
  }, [displayedMonth]);

  const goToMonth = (offset: number) => {
    const nextMonth = new Date(
      displayedMonth.getFullYear(),
      displayedMonth.getMonth() + offset,
      1,
    );
    const firstSelectableDay =
      nextMonth.getFullYear() === today.getFullYear() &&
      nextMonth.getMonth() === today.getMonth()
        ? today
        : nextMonth;
    setDisplayedMonth(nextMonth);
    setSelectedDate(toDateKey(firstSelectableDay));
    setSelectedHour(null);
  };

  return (
    <main className="min-h-screen bg-gradient-to-br from-base-200 via-base-100 to-primary/5 px-4 py-6 sm:px-6 sm:py-8">
      <div className="mx-auto max-w-6xl">
        <header className="mb-8 flex flex-wrap items-center gap-4 rounded-2xl border border-base-300 bg-base-100/90 px-4 py-3 shadow-sm sm:px-5">
          <div className="flex items-center gap-3">
            <span className="grid size-11 place-items-center rounded-2xl bg-primary text-primary-content">
              <HeartPulse size={23} aria-hidden="true" />
            </span>
            <div>
              <p className="font-semibold">Happy Doctor</p>
              <p className="text-xs text-base-content/60">Dental Clinic</p>
            </div>
          </div>
        </header>

        <section className="mb-7 flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold tracking-wide text-primary">
              <CalendarDays size={14} aria-hidden="true" /> APPOINTMENT REQUEST
            </p>
            <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
              Plan your visit
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-base-content/65">
              Choose a service, date, and preferred one-hour time slot.
            </p>
          </div>
          <div className="hidden items-center gap-2 rounded-xl border border-base-300 bg-base-100 px-4 py-3 text-sm text-base-content/65 sm:flex">
            <Clock3 size={17} className="text-primary" aria-hidden="true" />
            <span>Clinic hours</span>
            <span className="font-semibold text-base-content">
              8:00 AM – 6:00 PM
            </span>
          </div>
        </section>

        <section
          className="mb-6 rounded-2xl border border-base-300 bg-base-100 p-5 shadow-sm sm:p-6"
          aria-labelledby="service-heading"
        >
          <div className="mb-4 flex items-start gap-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary/10 text-sm font-bold text-primary">
              1
            </span>
            <div>
              <h2 id="service-heading" className="font-semibold">
                Choose a service
              </h2>
              <p className="mt-1 text-sm text-base-content/60">
                Select the type of visit you’re looking for.
              </p>
            </div>
          </div>
          <div
            className="grid gap-3 sm:grid-cols-3"
            role="group"
            aria-label="Appointment service"
          >
            {services.map((service) => {
              const isSelected = selectedService === service.name;
              return (
                <button
                  key={service.name}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setSelectedService(service.name)}
                  className={`group flex min-h-24 items-start justify-between gap-3 rounded-xl border p-4 text-left transition-all ${isSelected ? "border-primary bg-primary/5 ring-2 ring-primary/30" : "border-base-300 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-sm"}`}
                >
                  <span>
                    <span
                      className={`block font-semibold ${isSelected ? "text-primary" : "text-base-content"}`}
                    >
                      {service.name}
                    </span>
                    <span className="block text-xs leading-5 text-base-content/60">
                      {service.description}
                    </span>
                  </span>
                  <span
                    className={`grid size-6 shrink-0 place-items-center rounded-full border ${isSelected ? "border-primary bg-primary text-primary-content" : "border-base-300 text-transparent"}`}
                  >
                    <Check size={14} aria-hidden="true" />
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(280px,0.8fr)]">
          <section
            className="overflow-hidden rounded-2xl border border-base-300 bg-base-100 shadow-sm"
            aria-label="Choose appointment date"
          >
            <div className="flex items-center justify-between border-b border-base-300 px-5 py-5 sm:px-6 sm:py-6">
              <div className="flex items-center gap-3">
                <span className="grid size-9 place-items-center rounded-xl bg-primary/10 text-sm font-bold text-primary">
                  2
                </span>
                <div>
                  <h2 className="font-semibold">Choose a date</h2>
                  <p className="text-xs text-base-content/55">
                    {monthFormatter.format(displayedMonth)}
                  </p>
                </div>
              </div>
              <div className="join">
                <button
                  type="button"
                  className="btn btn-sm join-item"
                  aria-label="Previous month"
                  disabled={
                    displayedMonth.getFullYear() === today.getFullYear() &&
                    displayedMonth.getMonth() === today.getMonth()
                  }
                  onClick={() => goToMonth(-1)}
                >
                  <ChevronLeft size={18} />
                </button>
                <button
                  type="button"
                  className="btn btn-sm join-item"
                  aria-label="Next month"
                  onClick={() => goToMonth(1)}
                >
                  <ChevronRight size={18} />
                </button>
              </div>
            </div>
            <div className="grid grid-cols-7 border-b border-base-300 bg-base-200/50">
              {weekdayLabels.map((day) => (
                <div
                  key={day}
                  className="py-3 text-center text-xs font-semibold uppercase tracking-wide text-base-content/55 sm:py-4"
                >
                  {day}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-7 bg-base-100">
              {calendarDays.map((date) => {
                const key = toDateKey(date);
                const isCurrentMonth =
                  date.getMonth() === displayedMonth.getMonth();
                const isSelected = key === selectedDate;
                const isPast = key < todayKey;
                return (
                  <button
                    key={key}
                    type="button"
                    disabled={isPast}
                    onClick={() => {
                      setSelectedDate(key);
                      setSelectedHour(null);
                      if (!isCurrentMonth)
                        setDisplayedMonth(
                          new Date(date.getFullYear(), date.getMonth(), 1),
                        );
                    }}
                    aria-pressed={isSelected}
                    aria-label={dateFormatter.format(date)}
                    className={`grid min-h-16 place-items-center border-b border-r border-base-200 text-base transition-colors sm:min-h-20 lg:min-h-24 ${isSelected ? "bg-primary/10 font-semibold text-primary ring-2 ring-inset ring-primary" : "hover:bg-base-200/70"} ${isCurrentMonth ? "" : "text-base-content/35"} ${isPast ? "cursor-not-allowed opacity-35" : ""}`}
                  >
                    <span
                      className={`grid size-9 place-items-center rounded-full ${key === todayKey ? "bg-primary text-primary-content" : ""}`}
                    >
                      {date.getDate()}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          <section
            className="rounded-2xl border border-base-300 bg-base-100 p-5 shadow-sm sm:p-6"
            aria-label="Choose appointment time"
          >
            <div className="flex items-start gap-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary/10 text-sm font-bold text-primary">
                3
              </span>
              <div>
                <div className="flex items-center gap-2 text-primary">
                  <Clock3 size={17} aria-hidden="true" />
                  <span className="text-sm font-medium">Choose a time</span>
                </div>
                <p className="mt-1 text-sm font-semibold text-base-content">
                  {dateFormatter.format(new Date(`${selectedDate}T00:00:00`))}
                </p>
              </div>
            </div>
            <p className="mt-5 text-xs text-base-content/55">
              Available one-hour slots
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-1 xl:grid-cols-2">
              {appointmentHours.map((hour) => {
                const isSelected = selectedHour === hour;
                return (
                  <button
                    key={hour}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => setSelectedHour(hour)}
                    className={`btn btn-sm min-h-11 ${isSelected ? "btn-primary shadow-sm" : "btn-outline"}`}
                  >
                    {timeLabel(hour)} – {timeLabel(hour + 1)}
                  </button>
                );
              })}
            </div>
            <div className="mt-5 rounded-xl border border-base-300 bg-base-200/50 p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-base-content/50">
                Your selection
              </p>
              <p className="mt-2 font-semibold">
                {selectedService ?? "Choose a service"}
              </p>
              <p className="mt-1 text-sm text-base-content/65">
                {dateFormatter.format(new Date(`${selectedDate}T00:00:00`))}
              </p>
              <p className="mt-1 text-sm text-base-content/65">
                {selectedHour === null
                  ? "Choose a time slot"
                  : `${timeLabel(selectedHour)} – ${timeLabel(selectedHour + 1)}`}
              </p>
              <p className="mt-3 border-t border-base-300 pt-3 text-xs leading-5 text-base-content/55">
                Selections are not submitted or reserved on this page yet.
              </p>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
};

export default PublicAppointment;
