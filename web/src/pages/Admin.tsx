import {
  Activity,
  ArrowRight,
  Banknote,
  BriefcaseMedical,
  CalendarDays,
  ClipboardList,
  FileText,
  Settings2,
  ShieldCheck,
  Stethoscope,
  UsersRound,
} from "lucide-react";
import { Link } from "react-router";
import { useEffect, useState } from "react";
import { getDashboardData, type DashboardData } from "../services/dashboard";

const areas = [
  {
    title: "Patient records",
    description: "Maintain patient contact details, demographics, and clinic records.",
    tasks: ["Register new patients", "Review and update patient details", "Find a patient record"],
    icon: UsersRound,
    tone: "text-primary",
    href: "/patients",
    action: "Open patients",
  },
  {
    title: "Appointments & schedule",
    description: "Coordinate the daily schedule and keep appointment statuses current.",
    tasks: ["Book and reschedule visits", "Confirm or cancel appointments", "Review attendance and no-shows"],
    icon: CalendarDays,
    tone: "text-info",
  },
  {
    title: "Dentists & team",
    description: "Keep dentist and staff access details organized for the clinic.",
    tasks: ["Maintain dentist profiles", "Review active providers", "Assign team roles"],
    icon: Stethoscope,
    tone: "text-secondary",
  },
  {
    title: "Services & pricing",
    description: "Manage the treatments offered and the prices shown to the team.",
    tasks: ["Add or update services", "Set treatment duration and price", "Mark services active or inactive"],
    icon: BriefcaseMedical,
    tone: "text-accent",
  },
  {
    title: "Treatments & clinical notes",
    description: "Review treatment records connected to completed appointments.",
    tasks: ["Record diagnoses and treatment", "Review remarks", "Keep treatment history complete"],
    icon: ClipboardList,
    tone: "text-success",
  },
  {
    title: "Payments & billing",
    description: "Track payment status and keep transaction references available.",
    tasks: ["Review pending balances", "Record payment method and reference", "Reconcile collected payments"],
    icon: Banknote,
    tone: "text-warning",
  },
  {
    title: "Reports",
    description: "Use clinic activity to monitor workload and financial performance.",
    tasks: ["Review daily appointment volume", "Monitor patient growth", "Summarize payment activity"],
    icon: FileText,
    tone: "text-info",
  },
  {
    title: "Clinic settings & access",
    description: "Oversee staff roles and the clinic's operating preferences.",
    tasks: ["Review admin, dentist, and receptionist roles", "Manage account access", "Maintain clinic preferences"],
    icon: Settings2,
    tone: "text-error",
  },
];

const Admin = () => {
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const today = new Date();
    const date = [today.getFullYear(), String(today.getMonth() + 1).padStart(2, "0"), String(today.getDate()).padStart(2, "0")].join("-");

    getDashboardData(date)
      .then((result) => {
        if (active) setData(result);
      })
      .catch((loadError: unknown) => {
        if (active) setError(loadError instanceof Error ? loadError.message : "Could not load clinic overview.");
      });

    return () => {
      active = false;
    };
  }, []);

  const metrics = [
    { label: "Patients", value: data?.patientCount, icon: UsersRound, detail: "registered records" },
    { label: "Appointments today", value: data?.todayCount, icon: CalendarDays, detail: "on today's schedule" },
    { label: "Pending payments", value: data?.pendingPayments, icon: Banknote, detail: "awaiting payment" },
  ];

  return (
    <div className="space-y-8">
      <section className="overflow-hidden rounded-2xl bg-primary text-primary-content shadow-sm">
        <div className="flex flex-col gap-6 p-6 sm:p-8 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-primary-content/15 px-3 py-1 text-sm">
              <ShieldCheck size={16} aria-hidden="true" /> Clinic administration
            </div>
            <h2 className="text-3xl font-semibold tracking-tight">Admin workspace</h2>
            <p className="mt-2 text-sm leading-6 text-primary-content/80 sm:text-base">
              Keep the clinic running smoothly. Review today's activity and find the tools for every part of your practice.
            </p>
          </div>
          <Link to="/" className="btn border-0 bg-base-100 text-base-content hover:bg-base-200">
            View dashboard <ArrowRight size={17} aria-hidden="true" />
          </Link>
        </div>
      </section>

      {error && (
        <div role="alert" className="alert alert-warning">
          <Activity size={18} aria-hidden="true" />
          <span>Live clinic totals are unavailable: {error}</span>
        </div>
      )}

      <section aria-label="Clinic overview" className="grid gap-4 sm:grid-cols-3">
        {metrics.map(({ label, value, icon: Icon, detail }) => (
          <article key={label} className="card border border-base-300 bg-base-100 shadow-sm">
            <div className="card-body flex-row items-center gap-4 p-5">
              <span className="rounded-xl bg-primary/10 p-3 text-primary"><Icon size={22} aria-hidden="true" /></span>
              <div className="min-w-0">
                <p className="text-sm text-base-content/60">{label}</p>
                <p className="mt-1 text-2xl font-semibold">
                  {value === undefined ? <span className="loading loading-dots loading-sm" aria-label="Loading" /> : value.toLocaleString()}
                </p>
                <p className="text-xs text-base-content/55">{detail}</p>
              </div>
            </div>
          </article>
        ))}
      </section>

      <section>
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h3 className="text-xl font-semibold">Administration areas</h3>
            <p className="mt-1 text-sm text-base-content/60">Common responsibilities for managing a dental practice.</p>
          </div>
          <span className="badge badge-outline gap-1"><Activity size={13} aria-hidden="true" /> 8 areas</span>
        </div>
        <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
          {areas.map(({ title, description, tasks, icon: Icon, tone, href, action }) => (
            <article key={title} className="card border border-base-300 bg-base-100 shadow-sm">
              <div className="card-body gap-4 p-5">
                <div className="flex items-start gap-3">
                  <span className={`rounded-xl bg-base-200 p-2.5 ${tone}`}><Icon size={21} aria-hidden="true" /></span>
                  <div>
                    <h4 className="font-semibold">{title}</h4>
                    <p className="mt-1 text-sm leading-5 text-base-content/60">{description}</p>
                  </div>
                </div>
                <ul className="space-y-2 border-t border-base-200 pt-4">
                  {tasks.map((task) => <li key={task} className="flex gap-2 text-sm text-base-content/75"><span className="mt-2 size-1.5 shrink-0 rounded-full bg-primary/60" />{task}</li>)}
                </ul>
                {href && <Link className="btn btn-ghost btn-sm mt-auto justify-between" to={href}>{action}<ArrowRight size={16} aria-hidden="true" /></Link>}
              </div>
            </article>
          ))}
        </div>
      </section>

      <p className="text-xs leading-5 text-base-content/50">
        Management actions depend on the signed-in account's database permissions. Only patient records and the clinic dashboard are currently connected in this app.
      </p>
    </div>
  );
};

export default Admin;
