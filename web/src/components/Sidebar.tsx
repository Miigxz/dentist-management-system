import { useState } from "react";
import { BriefcaseMedical, CalendarDays, LayoutDashboard, Menu, ShieldCheck, Users, X } from "lucide-react";
import { NavLink } from "react-router";

const links = [
  { label: "Dashboard", to: "/", icon: LayoutDashboard, end: true },
  { label: "Patients", to: "/patients", icon: Users, end: false },
  { label: "Services", to: "/services", icon: BriefcaseMedical, end: false },
  { label: "Appointments", to: "/appointments", icon: CalendarDays, end: false },
  { label: "Admin", to: "/admin", icon: ShieldCheck, end: false },
];

const Sidebar = () => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="lg:contents">
      <div className="flex items-center justify-between border-b border-base-300 px-4 py-3 lg:hidden">
        <span className="font-semibold">Navigation</span>
        <button
          type="button"
          className="btn btn-ghost btn-square"
          aria-label={isOpen ? "Close navigation" : "Open navigation"}
          aria-expanded={isOpen}
          onClick={() => setIsOpen((open) => !open)}
        >
          {isOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {isOpen && (
        <button
          type="button"
          aria-label="Close navigation"
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex h-dvh w-64 flex-col border-r border-base-300 bg-base-100 p-4 transition-transform lg:static lg:z-auto lg:h-screen lg:translate-x-0 ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="mb-8 flex items-center justify-between px-2 py-2">
          <span className="text-lg font-bold">Dental Clinic</span>
          <button
            type="button"
            className="btn btn-ghost btn-square lg:hidden"
            aria-label="Close navigation"
            onClick={() => setIsOpen(false)}
          >
            <X size={20} />
          </button>
        </div>

        <nav aria-label="Main navigation" className="flex flex-col gap-1">
          {links.map(({ label, to, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={() => setIsOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-primary text-primary-content"
                    : "text-base-content/75 hover:bg-base-200 hover:text-base-content"
                }`
              }
            >
              <Icon size={20} aria-hidden="true" />
              {label}
            </NavLink>
          ))}
        </nav>
      </aside>
    </div>
  );
};

export default Sidebar;
