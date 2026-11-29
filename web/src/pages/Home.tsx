import { useEffect, useState } from "react";
import {
  Activity,
  CalendarDays,
  CircleDollarSign,
  Clock3,
  UsersRound,
} from "lucide-react";
import { getDashboardData, type DashboardData } from "../services/dashboard";

const money = new Intl.NumberFormat("en-PH", {
  style: "currency",
  currency: "PHP",
  maximumFractionDigits: 0,
});

const Home = () => {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    const loadDashboard = async () => {
      const today = new Date();
      const date = [
        today.getFullYear(),
        String(today.getMonth() + 1).padStart(2, "0"),
        String(today.getDate()).padStart(2, "0"),
      ].join("-");
      const dashboard = await getDashboardData(date);
      if (!active) return;

      setData(dashboard);
      setLoading(false);
    };

    loadDashboard().catch((loadError: unknown) => {
      if (!active) return;
      setError(
        loadError instanceof Error
          ? loadError.message
          : "Could not load dashboard data.",
      );
      setLoading(false);
    });

    return () => {
      active = false;
    };
  }, []);

  const stats = [
    {
      label: "Total patients",
      value: data?.patientCount.toLocaleString() ?? "—",
      note: "Registered in the clinic",
      icon: UsersRound,
      tone: "text-primary",
    },
    {
      label: "Appointments today",
      value: data?.todayCount.toLocaleString() ?? "—",
      note: "Scheduled for today",
      icon: CalendarDays,
      tone: "text-info",
    },
    {
      label: "Pending payments",
      value: data?.pendingPayments.toLocaleString() ?? "—",
      note: "Awaiting payment",
      icon: Clock3,
      tone: "text-warning",
    },
    {
      label: "Payments collected",
      value: data ? money.format(data.collected) : "—",
      note: "All recorded paid payments",
      icon: CircleDollarSign,
      tone: "text-success",
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm text-base-content/60">
            Your clinic at a glance
          </p>
          <h2 className="mt-1 text-2xl font-semibold">Dashboard</h2>
        </div>
        <p className="text-sm text-base-content/60">
          {new Intl.DateTimeFormat("en-PH", {
            weekday: "long",
            month: "long",
            day: "numeric",
            year: "numeric",
          }).format(new Date())}
        </p>
      </div>

      {error && (
        <div role="alert" className="alert alert-error">
          <Activity size={18} />
          <span>Dashboard data could not be loaded: {error}</span>
        </div>
      )}

      <section
        aria-label="Clinic summary"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        {stats.map(({ label, value, note, icon: Icon, tone }) => (
          <article
            key={label}
            className="card border border-base-300 bg-base-100 shadow-sm"
          >
            <div className="card-body gap-4 p-5">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-base-content/65">
                  {label}
                </span>
                <span className={`rounded-lg bg-base-200 p-2 ${tone}`}>
                  <Icon size={20} aria-hidden="true" />
                </span>
              </div>
              <div>
                <p className="text-3xl font-semibold">
                  {loading ? (
                    <span
                      className="loading loading-dots loading-sm"
                      aria-label="Loading"
                    />
                  ) : (
                    value
                  )}
                </p>
                <p className="mt-1 text-xs text-base-content/55">{note}</p>
              </div>
            </div>
          </article>
        ))}
      </section>

      <section className="card border border-base-300 bg-base-100 shadow-sm">
        <div className="flex items-center justify-between border-b border-base-300 px-5 py-4">
          <div>
            <h3 className="font-semibold">Today’s appointments</h3>
            <p className="mt-1 text-sm text-base-content/60">
              Your upcoming schedule for the day
            </p>
          </div>
          <CalendarDays
            size={20}
            className="text-base-content/50"
            aria-hidden="true"
          />
        </div>
        {loading ? (
          <div className="space-y-3 p-5" aria-label="Loading appointments">
            <div className="skeleton h-12 w-full" />
            <div className="skeleton h-12 w-full" />
          </div>
        ) : data?.appointments.length ? (
          <ul className="divide-y divide-base-300">
            {data.appointments.map((appointment) => (
              <li
                key={appointment.id}
                className="flex flex-wrap items-center justify-between gap-3 px-5 py-4"
              >
                <div className="flex items-center gap-3">
                  <span className="rounded-lg bg-primary/10 p-2 text-primary">
                    <Clock3 size={18} aria-hidden="true" />
                  </span>
                  <div>
                    <p className="font-medium">
                      {appointment.patients
                        ? `${appointment.patients.first_name} ${appointment.patients.last_name}`
                        : "Patient"}
                    </p>
                    <p className="text-sm text-base-content/60">
                      {appointment.services?.service_name ?? "Appointment"}
                    </p>
                  </div>
                </div>
                <time className="text-sm font-medium text-base-content/75">
                  {new Intl.DateTimeFormat("en-PH", {
                    hour: "numeric",
                    minute: "2-digit",
                  }).format(new Date(`2000-01-01T${appointment.start_time}`))}
                </time>
              </li>
            ))}
          </ul>
        ) : (
          <div className="px-5 py-12 text-center">
            <CalendarDays
              size={28}
              className="mx-auto text-base-content/35"
              aria-hidden="true"
            />
            <p className="mt-3 font-medium">No appointments scheduled today</p>
            <p className="mt-1 text-sm text-base-content/60">
              When appointments are booked, they’ll appear here.
            </p>
          </div>
        )}
      </section>
    </div>
  );
};

export default Home;
