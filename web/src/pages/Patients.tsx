import { useEffect, useRef, useState, type FormEvent } from "react";
import { toast } from "react-hot-toast";
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Eye,
  FileText,
  Plus,
  Trash2,
  Upload,
  UsersRound,
  X,
} from "lucide-react";
import {
  createPatient,
  deletePatientFile,
  getPatient,
  getPatientFiles,
  getPatients,
  uploadPatientFile,
  type NewPatient,
  type Patient,
  type PatientDetails,
  type PatientFile,
} from "../services/patients";

const pageSize = 10;
const patientFilesPageSize = 5;
const currency = new Intl.NumberFormat("en-PH", {
  style: "currency",
  currency: "PHP",
});
const dateFormat = new Intl.DateTimeFormat("en-PH", { dateStyle: "medium" });

function calculateAge(dateOfBirth: string | null) {
  if (!dateOfBirth) return "—";
  const birth = new Date(`${dateOfBirth}T00:00:00`);
  if (Number.isNaN(birth.getTime())) return "—";
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  if (
    today.getMonth() < birth.getMonth() ||
    (today.getMonth() === birth.getMonth() && today.getDate() < birth.getDate())
  )
    age -= 1;
  return age >= 0 ? String(age) : "—";
}

function displayDate(value: string | null) {
  if (!value) return "Never";
  const date = new Date(`${value.slice(0, 10)}T00:00:00`);
  return Number.isNaN(date.getTime()) ? "—" : dateFormat.format(date);
}

const Patients = () => {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedPatient, setSelectedPatient] = useState<PatientDetails | null>(
    null,
  );
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState("");
  const [patientTab, setPatientTab] = useState<"record" | "files">("record");
  const [patientFilesList, setPatientFilesList] = useState<PatientFile[]>([]);
  const [patientFilesPage, setPatientFilesPage] = useState(1);
  const [filesLoading, setFilesLoading] = useState(false);
  const [filesError, setFilesError] = useState("");
  const [filesRefreshKey, setFilesRefreshKey] = useState(0);
  const [uploadingFiles, setUploadingFiles] = useState(false);
  const [deletingFileId, setDeletingFileId] = useState<string | null>(null);
  const filePickerRef = useRef<HTMLInputElement>(null);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [savingPatient, setSavingPatient] = useState(false);
  const [addError, setAddError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [newPatient, setNewPatient] = useState<NewPatient>({
    first_name: "",
    last_name: "",
  });
  const [patientFiles, setPatientFiles] = useState<File[]>([]);
  const [savedPatientId, setSavedPatientId] = useState<string | null>(null);
  const patientFilesPageCount = Math.max(
    1,
    Math.ceil(patientFilesList.length / patientFilesPageSize),
  );
  const currentPatientFilesPage = Math.min(
    patientFilesPage,
    patientFilesPageCount,
  );
  const visiblePatientFiles = patientFilesList.slice(
    (currentPatientFilesPage - 1) * patientFilesPageSize,
    currentPatientFilesPage * patientFilesPageSize,
  );

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    getPatients(page, pageSize)
      .then((result) => {
        if (!active) return;
        setPatients(result.patients);
        setTotal(result.total);
      })
      .catch((loadError: unknown) => {
        if (active)
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Could not load patients.",
          );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [page, refreshKey]);

  const submitNewPatient = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSavingPatient(true);
    setAddError("");
    try {
      const isRetry = Boolean(savedPatientId);
      let patientId = savedPatientId;
      if (!patientId) {
        patientId = (await createPatient(newPatient)).id;
        setSavedPatientId(patientId);
        setPage(1);
        setRefreshKey((current) => current + 1);
      }
      for (const file of patientFiles) {
        await uploadPatientFile(patientId, file);
        setPatientFiles((current) =>
          current.filter((_, currentIndex) => currentIndex !== 0),
        );
      }
      setNewPatient({ first_name: "", last_name: "" });
      setPatientFiles([]);
      setSavedPatientId(null);
      setIsAddOpen(false);
      toast.success(
        isRetry
          ? "Patient files uploaded successfully."
          : "Patient added successfully.",
      );
    } catch (saveError) {
      setAddError(
        saveError instanceof Error
          ? saveError.message
          : "Could not add patient.",
      );
    } finally {
      setSavingPatient(false);
    }
  };

  const openPatient = async (patient: Patient) => {
    setSelectedPatient(null);
    setPatientTab("record");
    setPatientFilesList([]);
    setPatientFilesPage(1);
    setFilesError("");
    setDetailsLoading(true);
    setDetailsError("");
    try {
      setSelectedPatient(await getPatient(patient.id));
    } catch (loadError) {
      setDetailsError(
        loadError instanceof Error
          ? loadError.message
          : "Could not load patient details.",
      );
    } finally {
      setDetailsLoading(false);
    }
  };

  useEffect(() => {
    if (!selectedPatient || patientTab !== "files") return;
    let active = true;
    setFilesLoading(true);
    setFilesError("");
    getPatientFiles(selectedPatient.id)
      .then((files) => {
        if (active) setPatientFilesList(files);
      })
      .catch((loadError: unknown) => {
        if (active) setFilesError(loadError instanceof Error ? loadError.message : "Could not load patient files.");
      })
      .finally(() => {
        if (active) setFilesLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedPatient, patientTab, filesRefreshKey]);

  const addFilesToPatient = async (files: FileList | null) => {
    if (!selectedPatient || !files?.length) return;
    setUploadingFiles(true);
    setFilesError("");
    try {
      for (const file of Array.from(files)) {
        await uploadPatientFile(selectedPatient.id, file);
      }
      toast.success("Files uploaded successfully.");
      setPatientFilesPage(1);
      setFilesRefreshKey((current) => current + 1);
    } catch (uploadError) {
      setFilesError(uploadError instanceof Error ? uploadError.message : "Could not upload patient files.");
      setFilesRefreshKey((current) => current + 1);
    } finally {
      setUploadingFiles(false);
      if (filePickerRef.current) filePickerRef.current.value = "";
    }
  };

  const removePatientFile = async (file: PatientFile) => {
    if (!window.confirm(`Delete ${file.file_name}? This cannot be undone.`)) return;
    setDeletingFileId(file.id);
    setFilesError("");
    try {
      await deletePatientFile(file.id);
      setPatientFilesList((current) => current.filter((item) => item.id !== file.id));
      toast.success("File deleted.");
    } catch (deleteError) {
      setFilesError(deleteError instanceof Error ? deleteError.message : "Could not delete this file.");
    } finally {
      setDeletingFileId(null);
    }
  };

  const pageCount = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm text-base-content/60">Patient directory</p>
          <h2 className="mt-1 text-2xl font-semibold">Patients</h2>
        </div>
        <div className="flex items-center gap-3">
          <p className="text-sm text-base-content/60">
            {total.toLocaleString()} patient{total === 1 ? "" : "s"}
          </p>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => {
              setAddError("");
              if (!savedPatientId) {
                setPatientFiles([]);
                setNewPatient({ first_name: "", last_name: "" });
              }
              setIsAddOpen(true);
            }}
          >
            <Plus size={17} aria-hidden="true" />
            {savedPatientId ? "Resume patient files" : "Add patient"}
          </button>
        </div>
      </div>

      {error && (
        <div role="alert" className="alert alert-error">
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      <section
        className="overflow-hidden rounded-xl border border-base-300 bg-base-100 shadow-sm"
        aria-label="Patients list"
      >
        <div className="overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Age</th>
                <th>Sex</th>
                <th>Contact number</th>
                <th>Last visit</th>
                <th className="text-right">Balance</th>
                <th>
                  <span className="sr-only">Patient actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {loading
                ? Array.from({ length: 5 }, (_, index) => (
                    <tr key={index}>
                      <td colSpan={7}>
                        <div className="skeleton h-5 w-full" />
                      </td>
                    </tr>
                  ))
                : patients.length
                  ? patients.map((patient) => (
                      <tr key={patient.id}>
                        <td className="font-medium">
                          {patient.first_name} {patient.last_name}
                        </td>
                        <td>{calculateAge(patient.date_of_birth)}</td>
                        <td className="capitalize">{patient.gender || "—"}</td>
                        <td>{patient.phone || "—"}</td>
                        <td>{displayDate(patient.last_visit)}</td>
                        <td className="text-right tabular-nums">
                          {currency.format(patient.balance)}
                        </td>
                        <td className="text-right">
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            onClick={() => void openPatient(patient)}
                            aria-label={`View all information for ${patient.first_name} ${patient.last_name}`}
                          >
                            <Eye size={16} aria-hidden="true" />
                            <span className="hidden sm:inline">View</span>
                          </button>
                        </td>
                      </tr>
                    ))
                  : !error && (
                      <tr>
                        <td colSpan={7} className="py-14 text-center">
                          <UsersRound
                            size={28}
                            className="mx-auto text-base-content/35"
                          />
                          <p className="mt-3 font-medium">No patients found</p>
                          <p className="mt-1 text-sm text-base-content/60">
                            Patient records will appear here.
                          </p>
                        </td>
                      </tr>
                    )}
            </tbody>
          </table>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-base-300 px-4 py-3">
          <p className="text-sm text-base-content/60">
            {total
              ? `Showing ${(page - 1) * pageSize + 1}–${Math.min(page * pageSize, total)} of ${total}`
              : "Showing 0 patients"}
          </p>
          <div className="join">
            <button
              type="button"
              className="btn btn-sm join-item"
              aria-label="Previous page"
              disabled={loading || page <= 1}
              onClick={() => setPage((current) => Math.max(1, current - 1))}
            >
              <ChevronLeft size={17} /> Previous
            </button>
            <span className="btn btn-sm join-item pointer-events-none">
              Page {page} of {pageCount}
            </span>
            <button
              type="button"
              className="btn btn-sm join-item"
              aria-label="Next page"
              disabled={loading || page >= pageCount}
              onClick={() =>
                setPage((current) => Math.min(pageCount, current + 1))
              }
            >
              Next <ChevronRight size={17} />
            </button>
          </div>
        </div>
      </section>

      {isAddOpen && (
        <dialog
          open
          className="modal modal-bottom sm:modal-middle"
          aria-labelledby="add-patient-title"
        >
          <div className="modal-box max-w-xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm text-base-content/55">
                  Patient directory
                </p>
                <h3
                  id="add-patient-title"
                  className="mt-1 text-xl font-semibold"
                >
                  Add patient
                </h3>
              </div>
              <button
                type="button"
                className="btn btn-ghost btn-sm btn-square"
                aria-label="Close add patient form"
                onClick={() => setIsAddOpen(false)}
              >
                <X size={18} />
              </button>
            </div>
            <form
              className="mt-5 space-y-4"
              onSubmit={(event) => void submitNewPatient(event)}
            >
              {addError && (
                <div role="alert" className="alert alert-error">
                  <AlertCircle size={18} />
                  <span>{addError}</span>
                </div>
              )}
              {savedPatientId && (
                <div role="status" className="alert alert-info">
                  <span>
                    Patient record created. Upload the remaining files to
                    finish.
                  </span>
                </div>
              )}
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="form-control">
                  <span className="label-text mb-1">
                    First name <span className="text-error">*</span>
                  </span>
                  <input
                    className="input input-bordered w-full"
                    autoComplete="given-name"
                    maxLength={100}
                    required
                    disabled={Boolean(savedPatientId)}
                    value={newPatient.first_name}
                    onChange={(event) =>
                      setNewPatient((current) => ({
                        ...current,
                        first_name: event.target.value,
                      }))
                    }
                  />
                </label>
                <label className="form-control">
                  <span className="label-text mb-1">
                    Last name <span className="text-error">*</span>
                  </span>
                  <input
                    className="input input-bordered w-full"
                    autoComplete="family-name"
                    maxLength={100}
                    required
                    disabled={Boolean(savedPatientId)}
                    value={newPatient.last_name}
                    onChange={(event) =>
                      setNewPatient((current) => ({
                        ...current,
                        last_name: event.target.value,
                      }))
                    }
                  />
                </label>
                <label className="form-control">
                  <span className="label-text mb-1">Date of birth</span>
                  <input
                    className="input input-bordered w-full"
                    type="date"
                    max={new Date().toISOString().slice(0, 10)}
                    disabled={Boolean(savedPatientId)}
                    value={newPatient.date_of_birth ?? ""}
                    onChange={(event) =>
                      setNewPatient((current) => ({
                        ...current,
                        date_of_birth: event.target.value,
                      }))
                    }
                  />
                </label>
                <label className="form-control">
                  <span className="label-text mb-1">Sex</span>
                  <select
                    className="select select-bordered w-full"
                    disabled={Boolean(savedPatientId)}
                    value={newPatient.gender ?? ""}
                    onChange={(event) =>
                      setNewPatient((current) => ({
                        ...current,
                        gender: event.target.value,
                      }))
                    }
                  >
                    <option value="">Select</option>
                    <option value="Female">Female</option>
                    <option value="Male">Male</option>
                    <option value="Other">Other</option>
                    <option value="Prefer not to say">Prefer not to say</option>
                  </select>
                </label>
                <label className="form-control">
                  <span className="label-text mb-1">Contact number</span>
                  <input
                    className="input input-bordered w-full"
                    type="tel"
                    autoComplete="tel"
                    maxLength={20}
                    disabled={Boolean(savedPatientId)}
                    value={newPatient.phone ?? ""}
                    onChange={(event) =>
                      setNewPatient((current) => ({
                        ...current,
                        phone: event.target.value,
                      }))
                    }
                  />
                </label>
                <label className="form-control">
                  <span className="label-text mb-1">Email</span>
                  <input
                    className="input input-bordered w-full"
                    type="email"
                    autoComplete="email"
                    maxLength={100}
                    disabled={Boolean(savedPatientId)}
                    value={newPatient.email ?? ""}
                    onChange={(event) =>
                      setNewPatient((current) => ({
                        ...current,
                        email: event.target.value,
                      }))
                    }
                  />
                </label>
                <label className="form-control sm:col-span-2">
                  <span className="label-text mb-1">Address</span>
                  <textarea
                    className="textarea textarea-bordered w-full"
                    autoComplete="street-address"
                    rows={3}
                    disabled={Boolean(savedPatientId)}
                    value={newPatient.address ?? ""}
                    onChange={(event) =>
                      setNewPatient((current) => ({
                        ...current,
                        address: event.target.value,
                      }))
                    }
                  />
                </label>
                <label className="form-control sm:col-span-2">
                  <span className="label-text mb-1">
                    Documents{" "}
                    <span className="text-base-content/50">
                      (PDF or image, up to 10 MB each)
                    </span>
                  </span>
                  <input
                    className="file-input file-input-bordered w-full"
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png, application/pdf,image/jpeg,image/png"
                    multiple
                    disabled={savingPatient}
                    onChange={(event) => {
                      const additions = Array.from(event.target.files ?? []);
                      setPatientFiles((current) =>
                        [...current, ...additions].filter(
                          (file, index, files) =>
                            files.findIndex(
                              (candidate) =>
                                candidate.name === file.name &&
                                candidate.size === file.size &&
                                candidate.lastModified === file.lastModified,
                            ) === index,
                        ),
                      );
                      event.currentTarget.value = "";
                    }}
                  />
                </label>
                {patientFiles.length > 0 && (
                  <ul className="space-y-2 sm:col-span-2">
                    {patientFiles.map((file, index) => (
                      <li
                        key={`${file.name}-${file.lastModified}-${index}`}
                        className="flex items-center justify-between gap-3 rounded-lg bg-base-200/60 px-3 py-2 text-sm"
                      >
                        <span className="min-w-0 truncate">
                          {file.name}{" "}
                          <span className="text-base-content/50">
                            ({(file.size / (1024 * 1024)).toFixed(1)} MB)
                          </span>
                        </span>
                        <button
                          type="button"
                          className="btn btn-ghost btn-xs btn-square"
                          aria-label={`Remove ${file.name}`}
                          disabled={savingPatient}
                          onClick={() =>
                            setPatientFiles((current) =>
                              current.filter(
                                (_, fileIndex) => fileIndex !== index,
                              ),
                            )
                          }
                        >
                          <X size={15} />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div className="modal-action">
                <button
                  type="button"
                  className="btn btn-ghost"
                  disabled={savingPatient}
                  onClick={() => setIsAddOpen(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={
                    savingPatient ||
                    (Boolean(savedPatientId) && patientFiles.length === 0)
                  }
                >
                  {savingPatient && (
                    <span className="loading loading-spinner loading-sm" />
                  )}
                  {savedPatientId ? "Retry file uploads" : "Add patient"}
                </button>
              </div>
            </form>
          </div>
          <form method="dialog" className="modal-backdrop">
            <button
              type="button"
              aria-label="Close add patient form"
              onClick={() => setIsAddOpen(false)}
            >
              close
            </button>
          </form>
        </dialog>
      )}

      {(selectedPatient || detailsLoading || detailsError) && (
        <dialog
          open
          className="modal modal-bottom sm:modal-middle"
          aria-labelledby="patient-details-title"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedPatient(null);
              setDetailsError("");
            }
          }}
        >
          <div className="modal-box max-h-[90vh] max-w-3xl overflow-y-auto">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm text-base-content/55">Patient record</p>
                <h3
                  id="patient-details-title"
                  className="mt-1 text-xl font-semibold"
                >
                  {selectedPatient
                    ? `${selectedPatient.first_name} ${selectedPatient.last_name}`
                    : "Patient details"}
                </h3>
              </div>
              <button
                type="button"
                className="btn btn-ghost btn-sm btn-square"
                aria-label="Close patient details"
                onClick={() => {
                  setSelectedPatient(null);
                  setDetailsError("");
                }}
              >
                <X size={18} />
              </button>
            </div>
            {detailsLoading && (
              <div className="space-y-3 py-8">
                <div className="skeleton h-5 w-1/2" />
                <div className="skeleton h-20 w-full" />
                <div className="skeleton h-32 w-full" />
              </div>
            )}
            {detailsError && (
              <div role="alert" className="alert alert-error mt-5">
                <AlertCircle size={18} />
                <span>{detailsError}</span>
              </div>
            )}
            {selectedPatient && (
              <>
                <div role="tablist" aria-label="Patient details" className="tabs tabs-bordered mt-5">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={patientTab === "record"}
                    className={`tab ${patientTab === "record" ? "tab-active" : ""}`}
                    onClick={() => setPatientTab("record")}
                  >
                    Record
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={patientTab === "files"}
                    className={`tab ${patientTab === "files" ? "tab-active" : ""}`}
                    onClick={() => setPatientTab("files")}
                  >
                    Files
                  </button>
                </div>
                {patientTab === "record" ? (
              <div className="mt-5 space-y-6">
                <section>
                  <h4 className="mb-3 font-semibold">Personal information</h4>
                  <dl className="grid gap-3 rounded-lg bg-base-200/60 p-4 sm:grid-cols-2">
                    <Detail
                      label="Full name"
                      value={`${selectedPatient.first_name} ${selectedPatient.last_name}`}
                    />
                    <Detail
                      label="Date of birth / age"
                      value={`${selectedPatient.date_of_birth ? displayDate(selectedPatient.date_of_birth) : "Not provided"} · ${calculateAge(selectedPatient.date_of_birth)}${selectedPatient.date_of_birth ? " years" : ""}`}
                    />
                    <Detail
                      label="Sex"
                      value={selectedPatient.gender || "Not provided"}
                    />
                    <Detail
                      label="Contact number"
                      value={selectedPatient.phone || "Not provided"}
                    />
                    <Detail
                      label="Email"
                      value={selectedPatient.email || "Not provided"}
                    />
                    <Detail
                      label="Registered"
                      value={displayDate(selectedPatient.created_at)}
                    />
                    <div className="sm:col-span-2">
                      <Detail
                        label="Address"
                        value={selectedPatient.address || "Not provided"}
                      />
                    </div>
                  </dl>
                </section>
                <section>
                  <h4 className="mb-3 font-semibold">
                    Appointments & treatments
                  </h4>
                  {selectedPatient.appointments.length ? (
                    <div className="space-y-3">
                      {selectedPatient.appointments
                        .slice()
                        .sort((a, b) =>
                          b.appointment_date.localeCompare(a.appointment_date),
                        )
                        .map((appointment) => (
                          <article
                            key={appointment.id}
                            className="rounded-lg border border-base-300 p-4"
                          >
                            <div className="flex flex-wrap justify-between gap-2">
                              <div>
                                <p className="font-medium">
                                  {appointment.services?.service_name ??
                                    "Appointment"}
                                </p>
                                <p className="text-sm text-base-content/60">
                                  {displayDate(appointment.appointment_date)} ·{" "}
                                  {appointment.dentists
                                    ? `Dr. ${appointment.dentists.first_name} ${appointment.dentists.last_name}`
                                    : "Dentist not listed"}
                                </p>
                              </div>
                              <span className="badge badge-outline capitalize">
                                {appointment.appointment_statuses
                                  ?.status_name ?? "Unknown"}
                              </span>
                            </div>
                            {appointment.notes && (
                              <p className="mt-3 text-sm">
                                <span className="font-medium">Notes:</span>{" "}
                                {appointment.notes}
                              </p>
                            )}
                            {appointment.cancellation_reason && (
                              <p className="mt-2 text-sm">
                                <span className="font-medium">
                                  Cancellation reason:
                                </span>{" "}
                                {appointment.cancellation_reason}
                              </p>
                            )}
                            {appointment.treatments?.map((treatment, index) => (
                              <div
                                key={`${appointment.id}-treatment-${index}`}
                                className="mt-3 border-t border-base-200 pt-3 text-sm"
                              >
                                <p className="font-medium">
                                  Treatment{" "}
                                  {treatment.treatment_date
                                    ? `· ${displayDate(treatment.treatment_date)}`
                                    : ""}
                                </p>
                                {treatment.diagnosis && (
                                  <p>Diagnosis: {treatment.diagnosis}</p>
                                )}
                                {treatment.treatment_description && (
                                  <p>{treatment.treatment_description}</p>
                                )}
                                {treatment.remarks && (
                                  <p className="text-base-content/65">
                                    {treatment.remarks}
                                  </p>
                                )}
                              </div>
                            ))}
                          </article>
                        ))}
                    </div>
                  ) : (
                    <p className="rounded-lg bg-base-200/60 p-4 text-sm text-base-content/60">
                      No appointments on record.
                    </p>
                  )}
                </section>
                <section>
                  <h4 className="mb-3 font-semibold">Payments</h4>
                  {selectedPatient.appointments.some(
                    (appointment) => appointment.payments?.length,
                  ) ? (
                    <div className="overflow-x-auto rounded-lg border border-base-300">
                      <table className="table table-sm">
                        <thead>
                          <tr>
                            <th>Date</th>
                            <th>Method / reference</th>
                            <th>Status</th>
                            <th className="text-right">Amount</th>
                          </tr>
                        </thead>
                        <tbody>
                          {selectedPatient.appointments.flatMap((appointment) =>
                            appointment.payments.map((payment, index) => (
                              <tr key={`${appointment.id}-payment-${index}`}>
                                <td>{displayDate(payment.payment_date)}</td>
                                <td>
                                  {[
                                    payment.payment_method,
                                    payment.reference_number,
                                  ]
                                    .filter(Boolean)
                                    .join(" · ") || "—"}
                                </td>
                                <td className="capitalize">
                                  {payment.payment_status ?? "—"}
                                </td>
                                <td className="text-right">
                                  {currency.format(Number(payment.amount))}
                                </td>
                              </tr>
                            )),
                          )}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <p className="rounded-lg bg-base-200/60 p-4 text-sm text-base-content/60">
                      No payments on record.
                    </p>
                  )}
                </section>
              </div>
                ) : (
                  <section role="tabpanel" className="mt-5 space-y-3">
                    <div className="flex justify-end">
                      <input
                        ref={filePickerRef}
                        type="file"
                        multiple
                        accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                        className="hidden"
                        aria-label="Choose patient files"
                        onChange={(event) => void addFilesToPatient(event.target.files)}
                      />
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        disabled={uploadingFiles}
                        onClick={() => filePickerRef.current?.click()}
                      >
                        {uploadingFiles ? (
                          <span className="loading loading-spinner loading-xs" aria-hidden="true" />
                        ) : (
                          <Upload size={16} aria-hidden="true" />
                        )}
                        {uploadingFiles ? "Uploading…" : "Add files"}
                      </button>
                    </div>
                    {filesLoading && (
                      <div className="space-y-3 py-4" aria-label="Loading files">
                        <div className="skeleton h-16 w-full" />
                        <div className="skeleton h-16 w-full" />
                      </div>
                    )}
                    {filesError && (
                      <div role="alert" className="alert alert-error">
                        <AlertCircle size={18} />
                        <span>{filesError}</span>
                      </div>
                    )}
                    {!filesLoading && !filesError && patientFilesList.length === 0 && (
                      <p className="rounded-lg bg-base-200/60 p-4 text-sm text-base-content/60">
                        No files uploaded for this patient.
                      </p>
                    )}
                    {visiblePatientFiles.map((file) => (
                      <article
                        key={file.id}
                        className="flex items-center gap-3 rounded-lg border border-base-300 p-4"
                      >
                        <FileText size={20} className="shrink-0 text-base-content/55" aria-hidden="true" />
                        <div className="min-w-0 flex-1">
                          <a
                            href={file.url}
                            target="_blank"
                            rel="noreferrer"
                            className="block truncate font-medium text-blue-600 underline hover:text-blue-800"
                          >
                            {file.file_name}
                          </a>
                          <p className="mt-1 text-xs text-base-content/60">
                            Uploaded {displayDate(file.created_at)}
                          </p>
                        </div>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm btn-square text-error"
                          aria-label={`Delete ${file.file_name}`}
                          title="Delete file"
                          disabled={deletingFileId !== null || uploadingFiles}
                          onClick={() => void removePatientFile(file)}
                        >
                          {deletingFileId === file.id ? (
                            <span className="loading loading-spinner loading-xs" aria-hidden="true" />
                          ) : (
                            <Trash2 size={17} aria-hidden="true" />
                          )}
                        </button>
                      </article>
                    ))}
                    {!filesLoading &&
                      !filesError &&
                      patientFilesList.length > patientFilesPageSize && (
                        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-base-300 pt-3">
                          <p className="text-sm text-base-content/60">
                            Showing {(currentPatientFilesPage - 1) * patientFilesPageSize + 1}
                            –{Math.min(currentPatientFilesPage * patientFilesPageSize, patientFilesList.length)}
                            {" "}of {patientFilesList.length} files
                          </p>
                          <div className="join">
                            <button
                              type="button"
                              className="btn btn-sm join-item"
                              aria-label="Previous files page"
                              disabled={currentPatientFilesPage <= 1}
                              onClick={() =>
                                setPatientFilesPage((current) =>
                                  Math.max(1, Math.min(current, patientFilesPageCount) - 1),
                                )
                              }
                            >
                              <ChevronLeft size={17} /> Previous
                            </button>
                            <span className="btn btn-sm join-item pointer-events-none">
                              Page {currentPatientFilesPage} of {patientFilesPageCount}
                            </span>
                            <button
                              type="button"
                              className="btn btn-sm join-item"
                              aria-label="Next files page"
                              disabled={currentPatientFilesPage >= patientFilesPageCount}
                              onClick={() =>
                                setPatientFilesPage((current) =>
                                  Math.min(patientFilesPageCount, Math.min(current, patientFilesPageCount) + 1),
                                )
                              }
                            >
                              Next <ChevronRight size={17} />
                            </button>
                          </div>
                        </div>
                      )}
                  </section>
                )}
              </>
            )}
          </div>
          <form method="dialog" className="modal-backdrop">
            <button
              aria-label="Close dialog"
              onClick={() => {
                setSelectedPatient(null);
                setDetailsError("");
              }}
            >
              close
            </button>
          </form>
        </dialog>
      )}
    </div>
  );
};

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-medium uppercase tracking-wide text-base-content/55">
        {label}
      </dt>
      <dd className="mt-1 break-words text-sm">{value}</dd>
    </div>
  );
}

export default Patients;
