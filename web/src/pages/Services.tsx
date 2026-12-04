import { useEffect, useRef, useState, type FormEvent } from "react";
import { AlertCircle, BriefcaseMedical, Plus, X } from "lucide-react";
import { createService, getServices, type ClinicService } from "../services/services";

function formatDuration(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  if (!hours) return `${minutes} min`;
  if (!remainingMinutes) return `${hours} hr${hours === 1 ? "" : "s"}`;
  return `${hours} hr${hours === 1 ? "" : "s"} ${remainingMinutes} min`;
}

const Services = () => {
  const [services, setServices] = useState<ClinicService[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isActive, setIsActive] = useState(true);
  const [serviceName, setServiceName] = useState("");
  const [duration, setDuration] = useState("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (isAddOpen && !dialog.open) dialog.showModal();
    if (!isAddOpen && dialog.open) dialog.close();
  }, [isAddOpen]);

  useEffect(() => {
    let active = true;
    getServices()
      .then((result) => {
        if (active) setServices(result);
      })
      .catch((loadError: unknown) => {
        if (active) setError(loadError instanceof Error ? loadError.message : "Could not load services.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const submitService = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setFormError("");
    try {
      const created = await createService({
        service_name: serviceName.trim(),
        duration_minutes: Number(duration),
        is_active: isActive,
      });
      setServices((current) => [...current, created].sort((a, b) => a.service_name.localeCompare(b.service_name)));
      setServiceName("");
      setDuration("");
      setIsActive(true);
      setIsAddOpen(false);
    } catch (saveError) {
      setFormError(saveError instanceof Error ? saveError.message : "Could not create service.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm text-base-content/60">Clinic offerings</p>
          <h2 className="mt-1 text-2xl font-semibold">Services</h2>
        </div>
        <button type="button" className="btn btn-primary btn-sm" onClick={() => setIsAddOpen(true)}>
          <Plus size={17} aria-hidden="true" /> New service
        </button>
      </div>

      {error && (
        <div role="alert" className="alert alert-error">
          <AlertCircle size={18} aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <section className="overflow-hidden rounded-xl border border-base-300 bg-base-100 shadow-sm" aria-label="Services list">
        <div className="overflow-x-auto">
          <table className="table">
            <thead>
              <tr><th>Service</th><th>Duration</th><th>Status</th></tr>
            </thead>
            <tbody>
              {loading ? Array.from({ length: 4 }, (_, index) => (
                <tr key={index}><td colSpan={3}><div className="skeleton h-5 w-full" /></td></tr>
              )) : error ? (
                <tr><td colSpan={3} className="py-8 text-center text-sm text-base-content/60">Services could not be displayed.</td></tr>
              ) : services.length ? services.map((service) => (
                <tr key={service.id}>
                  <td className="font-medium">{service.service_name}</td>
                  <td className="tabular-nums">{formatDuration(service.duration_minutes)}</td>
                  <td><span className={`badge ${service.is_active ? "badge-success" : "badge-ghost"}`}>{service.is_active ? "Active" : "Inactive"}</span></td>
                </tr>
              )) : (
                <tr>
                  <td colSpan={3} className="py-12 text-center">
                    <BriefcaseMedical className="mx-auto text-base-content/35" size={28} aria-hidden="true" />
                    <p className="mt-2 font-medium">No services yet</p>
                    <p className="mt-1 text-sm text-base-content/60">Services added by the admin will appear here.</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <dialog
        ref={dialogRef}
        className="modal"
        aria-labelledby="new-service-title"
        onClose={() => setIsAddOpen(false)}
        onClick={(event) => {
          if (event.target === dialogRef.current) setIsAddOpen(false);
        }}
      >
        <form className="modal-box max-w-lg" onSubmit={(event) => void submitService(event)}>
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-sm text-base-content/60">Service details</p>
              <h3 id="new-service-title" className="mt-1 text-xl font-semibold">New service</h3>
            </div>
            <button type="button" className="btn btn-ghost btn-sm btn-square" aria-label="Close dialog" onClick={() => setIsAddOpen(false)}>
              <X size={18} aria-hidden="true" />
            </button>
          </div>

          <div className="mt-5 space-y-4">
            <label className="form-control w-full">
              <span className="label-text mb-2 font-medium">Service name</span>
              <input type="text" className="input input-bordered w-full" placeholder="e.g. Dental cleaning" value={serviceName} onChange={(event) => setServiceName(event.target.value)} maxLength={100} required />
            </label>
            <label className="form-control w-full">
              <span className="label-text mb-2 font-medium">Duration (minutes)</span>
              <input type="number" min="1" step="1" className="input input-bordered w-full" placeholder="e.g. 30" value={duration} onChange={(event) => setDuration(event.target.value)} required />
            </label>
            <label className="flex cursor-pointer items-center justify-between gap-4 rounded-lg border border-base-300 p-4">
              <span>
                <span className="block font-medium">Active service</span>
                <span className="mt-1 block text-sm text-base-content/60">Show this service as available.</span>
              </span>
              <input type="checkbox" className="toggle toggle-primary" checked={isActive} onChange={(event) => setIsActive(event.target.checked)} />
            </label>
          </div>

          {formError && <div role="alert" className="alert alert-error mt-4"><AlertCircle size={18} aria-hidden="true" /><span>{formError}</span></div>}

          <div className="modal-action">
            <button type="button" className="btn" disabled={saving} onClick={() => setIsAddOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving && <span className="loading loading-spinner loading-xs" aria-hidden="true" />}
              {saving ? "Saving..." : "Save service"}
            </button>
          </div>
        </form>
        <form method="dialog" className="modal-backdrop">
          <button aria-label="Close dialog">close</button>
        </form>
      </dialog>
    </div>
  );
};

export default Services;
