import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

import {
  deletePatient,
  dischargePatient,
  getOptions,
  getPatients,
} from "../api.js";
import DeleteModal from "../components/DeleteModal.jsx";

function isAbortError(error) {
  return error?.name === "AbortError";
}

function PatientListPage() {
  const [options, setOptions] = useState(null);
  const [optionsError, setOptionsError] = useState("");
  const [optionsRetry, setOptionsRetry] = useState(0);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [ward, setWard] = useState("");
  const [department, setDepartment] = useState("");
  const [doctor, setDoctor] = useState("");
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [patientsError, setPatientsError] = useState("");
  const [actionError, setActionError] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteError, setDeleteError] = useState("");
  const [retry, setRetry] = useState(0);
  const [pendingId, setPendingId] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    setOptionsError("");

    getOptions(controller.signal)
      .then(setOptions)
      .catch((error) => {
        if (!isAbortError(error)) setOptionsError(error.message);
      });

    return () => controller.abort();
  }, [optionsRetry]);

  useEffect(() => {
    const timeout = window.setTimeout(() => setDebouncedSearch(search), 300);
    return () => window.clearTimeout(timeout);
  }, [search]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setPatientsError("");

    getPatients(
      { search: debouncedSearch, ward, department, doctor },
      controller.signal,
    )
      .then(setPatients)
      .catch((error) => {
        if (!isAbortError(error)) setPatientsError(error.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [debouncedSearch, ward, department, doctor, retry]);

  const doctors = useMemo(() => {
    if (!options) return [];
    if (department) return options.departments[department] || [];
    return [...new Set(Object.values(options.departments).flat())].sort();
  }, [department, options]);

  const hasFilters = Boolean(search.trim() || ward || department || doctor);
  const error = optionsError || patientsError;

  function handleDepartmentChange(value) {
    setDepartment(value);
    const nextDoctors = value
      ? options?.departments[value] || []
      : Object.values(options?.departments || {}).flat();
    setDoctor((currentDoctor) =>
      nextDoctors.includes(currentDoctor) ? currentDoctor : "",
    );
  }

  function clearFilters() {
    setSearch("");
    setWard("");
    setDepartment("");
    setDoctor("");
  }

  function retryLoading() {
    if (optionsError) setOptionsRetry((current) => current + 1);
    if (patientsError) setRetry((current) => current + 1);
  }

  async function handleDischarge(patient) {
    setPendingId(patient.id);
    setActionError("");
    setPatients((current) =>
      current.map((item) =>
        item.id === patient.id ? { ...item, status: "Discharged" } : item,
      ),
    );
    try {
      const updatedPatient = await dischargePatient(patient.id);
      setPatients((current) =>
        current.map((item) => (item.id === patient.id ? updatedPatient : item)),
      );
    } catch (error) {
      if (error.status === 409) {
        setPatients((current) =>
          current.map((item) =>
            item.id === patient.id ? { ...item, status: "Discharged" } : item,
          ),
        );
      } else {
        setPatients((current) =>
          current.map((item) =>
            item.id === patient.id ? { ...item, status: patient.status } : item,
          ),
        );
        setActionError(error.message);
      }
    } finally {
      setPendingId("");
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    const patientToDelete = deleteTarget;
    setPendingId(patientToDelete.id);
    setDeleteError("");
    try {
      await deletePatient(patientToDelete.id);
      setPatients((current) =>
        current.filter((item) => item.id !== patientToDelete.id),
      );
      setDeleteTarget(null);
    } catch (error) {
      setDeleteError(error.message);
    } finally {
      setPendingId("");
    }
  }

  return (
    <div className="space-y-7">
      <section className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <p className="mb-2 text-sm font-semibold uppercase tracking-[0.14em] text-brand">
            Patient records
          </p>
          <h1 className="text-3xl font-bold tracking-tight text-ink sm:text-4xl">
            Admissions
          </h1>
          <p className="mt-2 text-muted">
            Search and manage current and past patient admissions.
          </p>
        </div>
        <Link to="/patients/new" className="button-primary shrink-0">
          <span aria-hidden="true" className="text-lg leading-none">+</span>
          Add Patient
        </Link>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card sm:p-6">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr_auto] lg:items-end">
          <label className="field-label" htmlFor="patient-search">
            Search patients
            <span className="relative mt-2 block">
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400"
              >
                <circle cx="10.8" cy="10.8" r="6.8" stroke="currentColor" strokeWidth="1.8" />
                <path d="m16 16 4 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
              <input
                id="patient-search"
                className="field-control pl-10"
                type="search"
                placeholder="Search by patient name"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </span>
          </label>

          <label className="field-label" htmlFor="ward-filter">
            Ward
            <select
              id="ward-filter"
              className="field-control mt-2"
              value={ward}
              onChange={(event) => setWard(event.target.value)}
            >
              <option value="">All wards</option>
              {(options?.wards || []).map((item) => (
                <option key={item} value={item}>{item}</option>
              ))}
            </select>
          </label>

          <label className="field-label" htmlFor="department-filter">
            Department
            <select
              id="department-filter"
              className="field-control mt-2"
              value={department}
              onChange={(event) => handleDepartmentChange(event.target.value)}
            >
              <option value="">All departments</option>
              {Object.keys(options?.departments || {}).map((item) => (
                <option key={item} value={item}>{item}</option>
              ))}
            </select>
          </label>

          <label className="field-label" htmlFor="doctor-filter">
            Doctor
            <select
              id="doctor-filter"
              className="field-control mt-2"
              value={doctor}
              onChange={(event) => setDoctor(event.target.value)}
            >
              <option value="">All doctors</option>
              {doctors.map((item) => (
                <option key={item} value={item}>{item}</option>
              ))}
            </select>
          </label>

          <button
            type="button"
            className="button-secondary h-11 whitespace-nowrap"
            onClick={clearFilters}
            disabled={!hasFilters}
          >
            Clear filters
          </button>
        </div>
      </section>

      <section>
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-ink">Patient list</h2>
          <p className="text-sm text-muted" aria-live="polite">
            {loading ? "Updating results…" : `${patients.length} matching ${patients.length === 1 ? "patient" : "patients"}`}
          </p>
        </div>

        {error && (
          <div className="mb-4 flex flex-col gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 sm:flex-row sm:items-center sm:justify-between">
            <p>{error}</p>
            <button type="button" className="button-danger-outline" onClick={retryLoading}>
              Retry
            </button>
          </div>
        )}

        {actionError && (
          <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800" role="alert">
            {actionError}
          </div>
        )}

        {loading ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-muted shadow-card">
            Loading patients…
          </div>
        ) : patientsError ? null : patients.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
            <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-teal-50 text-brand">
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-6 w-6">
                <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </div>
            <h3 className="mt-4 text-lg font-semibold text-ink">
              {hasFilters ? "No matching patients" : "No patients yet"}
            </h3>
            <p className="mt-1 text-sm text-muted">
              {hasFilters
                ? "Try adjusting or clearing your filters."
                : "Add a patient admission to get started."}
            </p>
            {!hasFilters && (
              <Link to="/patients/new" className="button-primary mt-5">
                Add first patient
              </Link>
            )}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:hidden">
              {patients.map((patient) => {
                const isPending = Boolean(pendingId);
                const isDischarged = patient.status === "Discharged";
                return (
                  <article
                    key={patient.id}
                    className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-card sm:p-5"
                  >
                    <div className="flex min-w-0 flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="break-words text-lg font-semibold text-ink">{patient.name}</h3>
                        <p className="mt-1 break-words text-sm text-muted">
                          {patient.age} years · {patient.gender}
                        </p>
                      </div>
                      <span className={isDischarged ? "badge-discharged" : "badge-admitted"}>
                        {patient.status}
                      </span>
                    </div>
                    <dl className="mt-4 grid min-w-0 grid-cols-2 gap-x-3 gap-y-3 border-t border-slate-100 pt-4 text-sm">
                      <div className="min-w-0">
                        <dt className="text-xs text-muted">Ward</dt>
                        <dd className="break-words font-medium text-ink">{patient.ward}</dd>
                      </div>
                      <div className="min-w-0">
                        <dt className="text-xs text-muted">Admitted</dt>
                        <dd className="break-words font-medium text-ink">{patient.admissionDate}</dd>
                      </div>
                      <div className="min-w-0">
                        <dt className="text-xs text-muted">Department</dt>
                        <dd className="break-words font-medium text-ink">{patient.department}</dd>
                      </div>
                      <div className="min-w-0">
                        <dt className="text-xs text-muted">Doctor</dt>
                        <dd className="break-words font-medium text-ink">{patient.doctor}</dd>
                      </div>
                    </dl>
                    <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
                      <Link
                        to={`/patients/${encodeURIComponent(patient.id)}/edit`}
                        className="button-secondary"
                        aria-label={`Edit ${patient.name}`}
                      >
                        Edit
                      </Link>
                      <button
                        type="button"
                        className="button-secondary"
                        onClick={() => handleDischarge(patient)}
                        disabled={isPending || isDischarged}
                        aria-label={`Discharge ${patient.name}`}
                      >
                        Discharge
                      </button>
                      <button
                        type="button"
                        className="button-danger-outline"
                        onClick={() => {
                          setDeleteError("");
                          setDeleteTarget(patient);
                        }}
                        disabled={isPending}
                        aria-label={`Delete ${patient.name}`}
                      >
                        Delete
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>

            <div className="hidden overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card lg:block">
              <table className="w-full table-fixed text-left">
                <colgroup>
                  <col className="w-[19%]" />
                  <col className="w-[10%]" />
                  <col className="w-[10%]" />
                  <col className="w-[19%]" />
                  <col className="w-[14%]" />
                  <col className="w-[11%]" />
                  <col className="w-[17%]" />
                </colgroup>
                <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <tr>
                    <th scope="col" className="px-3 py-3">Patient</th>
                    <th scope="col" className="px-3 py-3">Age / gender</th>
                    <th scope="col" className="px-3 py-3">Ward</th>
                    <th scope="col" className="px-3 py-3">Department / doctor</th>
                    <th scope="col" className="px-3 py-3">Admission date</th>
                    <th scope="col" className="px-3 py-3">Status</th>
                    <th scope="col" className="px-3 py-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {patients.map((patient) => {
                    const isPending = Boolean(pendingId);
                    const isDischarged = patient.status === "Discharged";
                    return (
                      <tr key={patient.id} className="align-top">
                        <td className="break-words px-3 py-4 font-semibold text-ink">
                          {patient.name}
                        </td>
                        <td className="break-words px-3 py-4 text-slate-700">
                          {patient.age} / {patient.gender}
                        </td>
                        <td className="break-words px-3 py-4 text-slate-700">{patient.ward}</td>
                        <td className="break-words px-3 py-4">
                          <span className="block font-medium text-ink">{patient.department}</span>
                          <span className="mt-1 block text-xs text-muted">{patient.doctor}</span>
                        </td>
                        <td className="break-words px-3 py-4 text-slate-700">{patient.admissionDate}</td>
                        <td className="px-3 py-4">
                          <span className={isDischarged ? "badge-discharged" : "badge-admitted"}>
                            {patient.status}
                          </span>
                        </td>
                        <td className="px-3 py-4">
                          <div className="flex flex-wrap gap-1">
                            <Link
                              to={`/patients/${encodeURIComponent(patient.id)}/edit`}
                              className="button-secondary min-h-[40px] px-2 text-xs"
                              aria-label={`Edit ${patient.name}`}
                            >
                              Edit
                            </Link>
                            <button
                              type="button"
                              className="button-secondary min-h-[40px] px-2 text-xs"
                              onClick={() => handleDischarge(patient)}
                              disabled={isPending || isDischarged}
                              aria-label={`Discharge ${patient.name}`}
                            >
                              Discharge
                            </button>
                            <button
                              type="button"
                              className="button-danger-outline min-h-[40px] px-2 text-xs"
                              onClick={() => {
                                setDeleteError("");
                                setDeleteTarget(patient);
                              }}
                              disabled={isPending}
                              aria-label={`Delete ${patient.name}`}
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>

      <DeleteModal
        patient={deleteTarget}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        isDeleting={Boolean(deleteTarget && pendingId === deleteTarget.id)}
        error={deleteError}
      />
    </div>
  );
}

export default PatientListPage;
